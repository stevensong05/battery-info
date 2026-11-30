const allowedTags = new Set([
  "P",
  "DIV",
  "SPAN",
  "STRONG",
  "B",
  "EM",
  "I",
  "U",
  "UL",
  "OL",
  "LI",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "TABLE",
  "THEAD",
  "TBODY",
  "TR",
  "TH",
  "TD",
  "BR",
  "IMG",
  "A",
]);

export function sanitizeDocumentHtml(html: string): string {
  const parsed = new DOMParser().parseFromString(html, "text/html");
  parsed
    .querySelectorAll("script,style,iframe,object,embed,link,meta,form,input")
    .forEach((element) => element.remove());

  parsed.body.querySelectorAll("*").forEach((element) => {
    if (!allowedTags.has(element.tagName)) {
      element.replaceWith(...Array.from(element.childNodes));
      return;
    }

    for (const attribute of Array.from(element.attributes)) {
      const name = attribute.name.toLowerCase();
      const value = attribute.value.trim();
      const allowedAttribute =
        element.tagName === "IMG"
          ? name === "src" || name === "alt"
          : element.tagName === "A"
            ? name === "href"
            : false;
      if (!allowedAttribute) {
        element.removeAttribute(attribute.name);
      } else if (name === "src") {
        if (!/^data:image\/|^https?:\/\//i.test(value)) {
          element.removeAttribute(attribute.name);
        }
      } else if (name === "href") {
        if (!/^(https?:|mailto:|#)/i.test(value)) {
          element.removeAttribute(attribute.name);
        }
      }
    }
  });

  return parsed.body.innerHTML;
}

export async function convertWordDocument(file: File): Promise<{
  html: string;
  text: string;
}> {
  if (!file.name.toLowerCase().endsWith(".docx")) {
    throw new Error("请上传 .docx 格式的 Word 文档。");
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error("Word 文档不能超过 15 MB。");
  }

  const arrayBuffer = await file.arrayBuffer();
  const { default: mammoth } = await import("mammoth");
  const [converted, raw] = await Promise.all([
    mammoth.convertToHtml(
      { arrayBuffer },
      {
        convertImage: mammoth.images.imgElement(async (image) => ({
          src: `data:${image.contentType};base64,${await image.read("base64")}`,
        })),
      },
    ),
    mammoth.extractRawText({ arrayBuffer }),
  ]);

  return {
    html: sanitizeDocumentHtml(converted.value),
    text: raw.value,
  };
}
