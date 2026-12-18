# armchannelga.com

李黎明的官方网站，记录 AI 时代的软硬件实践，目前提供 FPGA 基础教程、Linux 基础教程，以及 Web App、AI 编程等方向的项目博客。

网站使用 GitSite 生成静态页面，通过 GitHub Actions 部署到 GitHub Pages，正式域名为 <https://armchannelga.com>。

## 本地构建

环境要求：Node.js 20、npm。

```bash
npm ci
npm run build
```

构建结果位于 `dist/`。可以在本地预览：

```bash
npm run preview
```

然后访问 `http://localhost:3000`。

## 更新内容

FPGA 教程位于 `source/books/fpga-design-basics/`，Linux 教程位于 `source/books/linux/`，博客位于 `source/blogs/all/`，均使用 Markdown 编写。网站身份、导航和页脚配置位于 `source/site.yml`，首页位于 `source/README.md`。

更新内容后，将修改提交并推送到 `main` 分支，GitHub Actions 会自动构建和部署。

## 许可

本站原创内容的许可说明见 `source/pages/license/README.md`。默认主题作为第三方技术组件保留其 MIT 许可，详见 `themes/default/LICENSE`。
