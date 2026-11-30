# 电池产品二维码管理系统

产品经理登录后上传 `.docx` 文件。系统自动提取产品型号，并将 Word 正文、列表、表格和普通图片转换成英文产品页。每个产品对应一个固定二维码，产品资料更新后不需要更换二维码。

## 当前功能

- 管理员可以查看和修改全部产品
- 产品经理可以添加、编辑、删除产品和下载二维码
- 其他 GitHub 登录账号只能查看
- 不再显示“GitHub 权限与公开地址”设置区域
- 不再使用月度生产批次号
- 扫码页全部为英文
- 产品名称自动使用 Word 文件名
- 当前 7 份 Word 已导入

## 权限设置

静态 GitHub Pages 无法安全保存普通密码，因此账号和权限由 GitHub 仓库权限决定：

| 仓库身份 | 网站权限 |
| --- | --- |
| 仓库所有者或 Admin | 管理员 |
| 仓库 Collaborator，权限为 Write | 产品经理 |
| 其他 GitHub 用户 | 只读 |

增加产品经理账号：

1. 进入 GitHub 仓库 `Settings → Collaborators`。
2. 点击 `Add people`。
3. 输入产品经理的 GitHub 用户名。
4. 授予 `Write` 权限。
5. 产品经理接受邀请后即可登录网站管理产品。

不要共享管理员自己的 Token。每位使用者应使用自己的 GitHub 账号和 Token。

## GitHub Token

管理员和产品经理的 Fine-grained Token 至少需要：

```text
Repository access：只选择 battery-info
Repository permissions → Contents：Read and write
```

只读用户可以创建无 Contents 写权限的 Token。网站会调用 GitHub 接口确认当前用户身份和仓库权限，不能只通过修改网页按钮越权。

Token 只保存在当前浏览器会话中，关闭浏览器会话后需要重新登录。

## 产品经理操作

1. 打开网站并登录。
2. 在“上传产品”中选择 `.docx`。
3. 系统读取 Word 文件名作为英文产品名称。
4. 系统从文档中读取 `Model` 作为产品型号。
5. 点击“添加并生成二维码”。
6. 进入“二维码中心”复制链接或下载 SVG。

更新产品时点击产品卡片内的“替换 Word”。产品网址和二维码保持不变。

## 二维码规则

每个产品的二维码固定为：

```text
https://你的网站地址/#/p/产品路径
```

例如：

```text
https://qr.example.com/#/p/et-d0726
```

产品资料更新后，二维码不变。删除产品后，该产品二维码会显示英文的
`Product not found`。

## 英文产品页

扫码页只显示：

- 英文产品名称
- 产品型号
- Word 文档英文内容

页面语言、标题、缺失产品提示和打印标签均为英文。

## 当前产品

- ET-D0726 EU Battery Compliance & Traceability Information
- ET-D0727 EU Battery Compliance & Traceability Information
- ET-D0728 EU Battery Compliance & Traceability Information
- ET-D1813 EU Battery Compliance & Traceability Information
- ET-D2405 EU Battery Compliance & Traceability Information
- ET2310 EU Battery Compliance & Traceability Information
- RY-BP-4.0AH EU Battery Compliance & Traceability Information

## 本地运行

```bash
npm install
npm run dev
```

测试和构建：

```bash
npm test
npm run build
```

重新读取 `products/` 中的全部 Word：

```bash
npm run generate:products
```

该命令会按 `products/` 重建初始产品数据和 `public/products/` 中的 Word
副本。如果网页后台已经新增产品，请先导出或备份 GitHub 数据，避免覆盖。

## GitHub Pages

自动部署文件：

```text
.github/workflows/deploy.yml
```

如果 macOS 访达不显示隐藏文件，按 `Command + Shift + .`。可见副本位于：

```text
github-workflows/deploy.yml
```

GitHub 仓库中的 `Settings → Pages → Source` 必须设为
`GitHub Actions`。

## 网站配置

在 GitHub Pages 地址下，网站会自动识别仓库所有者、仓库名和 `main` 分支。使用自定义域名时，默认仓库配置位于：

```text
src/lib/site.ts
```

如果实际 GitHub 用户名或仓库名不是 `stevensong05/battery-info`，需要在这里修改。
