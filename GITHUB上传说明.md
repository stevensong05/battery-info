# GitHub 上传说明

`.github` 是隐藏文件夹，macOS 访达默认不显示。

## 方法一：显示隐藏文件夹后整体上传

1. 打开解压后的文件夹。
2. 在访达中按 `Command + Shift + .`。
3. 此时会看到 `.github` 文件夹。
4. 进入 `.github/workflows/`，确认其中有 `deploy.yml`。
5. 把仓库根目录下的全部内容上传到 GitHub。
6. 上传完成后，再把访达隐藏文件恢复为不显示，可再次按 `Command + Shift + .`。

## 方法二：在 GitHub 网页中手动创建部署文件

如果网页上传时无法选择隐藏文件夹：

1. 打开压缩包中的 `github-workflows/deploy.yml`。
2. 在 GitHub 仓库点击 `Add file → Create new file`。
3. 文件名填写 `.github/workflows/deploy.yml`。
4. 把 `github-workflows/deploy.yml` 的全部内容粘贴进去。
5. 点击 `Commit changes`。

GitHub Actions 只识别 `.github/workflows/deploy.yml` 这个路径。根目录下的
`github-workflows/deploy.yml` 只是方便查看的副本，不会触发自动部署。

## 开启 GitHub Pages

进入仓库 `Settings → Pages`，将 `Build and deployment` 的 Source 设置为
`GitHub Actions`。随后在仓库 `Actions` 页面等待 `Deploy product information
portal` 完成。
