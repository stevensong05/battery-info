# 电池产品二维码管理系统

产品经理登录后，只需填写产品名称并上传 `.docx` 文档。系统会自动：

1. 从 Word 中提取产品型号；
2. 把 Word 内容转换成扫码页可显示的文字、列表、表格和图片；
3. 保存原始 Word 文件；
4. 发布产品并生成当前生产批次的二维码。

扫码页不包含复杂的产品卡片或营销设计，只显示产品名称、型号、生产批次和 Word 文档原文。

## 当前已导入

`products/` 中的 7 份 Word 已生成到网站：

| 产品型号 | 产品名称 |
| --- | --- |
| ET-D0726 | ET-D0726 水面款泳池机器人 C-DC2604 电池组 |
| ET-D0727 | ET-D0727 手持泳池清洗机 C-DC2605 电池组 |
| ET-D0728 | ET-D0728 手持泳池清洗机 C-DC2607 电池组 |
| ET-D1813 | ET-D1813 手持泳池清洗机 C-DC2606 电池组 |
| ET-D2405 | ET-D2405 爬壁款泳池机器人 C-DC2502 电池组 |
| ET2310 | ET2310 泳池机器人 ET2310 和 C-DC2504 电池组 |
| RY-BP-4.0AH | RY-BP-4.0AH MZK 5C 4.0AH 电池包 |

原始 Word 已复制到 `public/products/`，扫码页可以直接下载。

## 月批次号规则

默认批次前缀为 `B`，格式为：

```text
B + 年份 + 月份
```

例如 2026 年 11 月为 `B202611`，2026 年 12 月会自动变为 `B202612`。日期按北京时间计算，无需人工修改数据库。

二维码链接包含月份批次：

```text
https://qr.example.com/#/p/et-d0726/B202611
```

每个月进入“批次二维码”页面时，系统会自动显示新批次和新链接。旧批次链接仍可打开对应产品文档，便于已打印标签继续使用。

## 本地查看

```bash
npm install
npm run dev
```

打开 `http://localhost:5173`。

生产构建与测试：

```bash
npm test
npm run build
```

## 产品经理使用方式

1. 在页面顶部点击“连接 GitHub”。
2. 填写 GitHub 用户名、仓库名、分支和访问令牌。
3. 填写正式公开网址，例如 `https://qr.example.com`。
4. 点击“连接 GitHub”。
5. 在“添加新产品”中填写产品名称并选择 Word。
6. 点击“添加并发布”。
7. 进入“批次二维码”，打印本月标签。

GitHub 令牌建议使用 Fine-grained token，只授权目标仓库，权限选择 **Contents: Read and write**。令牌只保存在当前浏览器会话，不会写入代码或产品数据。

## 7 份 Word 的重新生成

把 Word 放到 `products/` 后执行：

```bash
npm run generate:products
```

命令会重新解析 `products/` 下的全部 `.docx`，生成 `public/data/products.json`，并把原始文件复制到 `public/products/`。

注意：这个命令会按 `products/` 中的文件重建初始产品清单。如果已经通过网页后台增加了新产品，请不要直接运行它覆盖线上数据，应先做好 GitHub 或 JSON 备份。

## 部署到 GitHub Pages

项目已包含 [deploy.yml](.github/workflows/deploy.yml)。

如果 macOS 访达看不到 `.github` 文件夹，请按 `Command + Shift + .`
显示隐藏文件。压缩包内还提供了可见副本
[github-workflows/deploy.yml](github-workflows/deploy.yml)，具体上传方法见
[GITHUB上传说明.md](GITHUB上传说明.md)。

```bash
git remote add origin https://github.com/你的用户名/battery-qr-portal.git
git push -u origin main
```

然后在 GitHub 仓库中：

1. 打开 `Settings → Pages`。
2. 把 Source 设为 **GitHub Actions**。
3. 等待部署完成。
4. 如需绑定 Cloudflare 域名，建议使用 `qr.example.com`。
5. Cloudflare 添加 CNAME 指向 `你的用户名.github.io`，首次验证时使用 DNS only。
6. GitHub Pages 填写自定义域名并启用 HTTPS。
7. 在 `public/CNAME` 写入正式域名后再次推送。

## 数据位置

- 产品数据：`public/data/products.json`
- 原始 Word：`public/products/`
- Word 源文件：`products/`
- GitHub 自动部署：`.github/workflows/deploy.yml`

## 使用边界

- 当前二维码是“产品型号 + 月份批次”级，不是每一个电池包唯一序列号。
- 同一产品更新 Word 后，旧二维码会显示最新文档，但保留打印时的批次号。
- 如果以后要求每个电池包唯一追溯，需要增加序列号和逐台数据，而不能只使用月度批次。
- Word 的复杂分页、文本框、浮动图片或特殊字体可能无法完全复刻到浏览器；正文、标题、项目符号、表格和常规图片会保留。
