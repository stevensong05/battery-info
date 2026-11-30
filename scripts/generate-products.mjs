import fs from "node:fs";
import path from "node:path";
import mammoth from "mammoth";

const sourceDir = path.resolve("products");
const publicDir = path.resolve("public/products");
const outputPath = path.resolve("public/data/products.json");

let previousProducts = [];
try {
  previousProducts = JSON.parse(fs.readFileSync(outputPath, "utf8")).products ?? [];
} catch {
  // The first generation creates the data file.
}

const displayNames = {
  "ET-D0726": "ET-D0726 水面款泳池机器人C-DC2604电池组",
  "ET-D0727": "ET-D0727 手持泳池清洗机C-DC2605电池组",
  "ET-D0728": "ET-D0728 手持泳池清洗机C-DC2607电池组",
  "ET-D1813": "ET-D1813 手持泳池清洗机C-DC2606电池组",
  "ET-D2405": "ET-D2405 爬壁款泳池机器人C-DC2502电池组",
  ET2310: "ET2310 泳池机器人ET2310和C-DC2504电池组",
  "RY-BP-4.0AH": "RY-BP-4.0AH MZK 5C 4.0AH电池包",
};

fs.mkdirSync(publicDir, { recursive: true });
for (const existing of fs.readdirSync(publicDir)) {
  if (existing.toLowerCase().endsWith(".docx")) {
    fs.unlinkSync(path.join(publicDir, existing));
  }
}

const files = fs
  .readdirSync(sourceDir)
  .filter((file) => file.toLowerCase().endsWith(".docx"))
  .sort((left, right) => left.localeCompare(right));

function slugify(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function productNameFromFile(file) {
  return file
    .replace(/\.docx$/i, "")
    .replace(/\s+(?:EU\s+)?Battery\s+Compliance.*$/i, "")
    .replace(/\s*二维码标签信息.*$/i, "")
    .trim();
}

const products = [];
for (const [index, file] of files.entries()) {
  const sourcePath = path.join(sourceDir, file);
  const buffer = fs.readFileSync(sourcePath);
  const [raw, converted] = await Promise.all([
    mammoth.extractRawText({ buffer }),
    mammoth.convertToHtml(
      { buffer },
      {
        convertImage: mammoth.images.imgElement(async (image) => ({
          src: `data:${image.contentType};base64,${await image.read("base64")}`,
        })),
      },
    ),
  ]);

  const model =
    raw.value.match(/(?:Model|MODEL)\s*:\s*([^\r\n]+)/)?.[1]?.trim() ?? "";
  if (!model) {
    throw new Error(`Unable to find Model in ${file}`);
  }

  const slug = slugify(model);
  fs.copyFileSync(sourcePath, path.join(publicDir, file));
  const now = new Date(Date.UTC(2026, 10, 30, 4, index)).toISOString();
  const generatedName = productNameFromFile(file);
  const previous = previousProducts.find((product) => product.model === model);

  products.push({
    id: `doc_${slug}`,
    name:
      generatedName === model
        ? previous?.name && previous.name !== model
          ? previous.name
          : displayNames[model] ?? generatedName
        : generatedName,
    model,
    slug,
    documentName: file,
    documentUrl: `products/${file}`,
    documentHtml: converted.value,
    createdAt: previous?.createdAt ?? now,
    updatedAt: now,
  });
}

const data = {
  version: 2,
  settings: {
    brandName: "Product information",
    publicBaseUrl: "",
    batchPrefix: "B",
  },
  products,
};

fs.writeFileSync(outputPath, `${JSON.stringify(data, null, 2)}\n`);
console.log(`Generated ${products.length} products in ${outputPath}`);
