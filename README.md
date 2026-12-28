# tizhi-form

纯静态页，无构建、无依赖。

```bash
python3 -m http.server 8080     # 本地预览
```

## 文件

```
index.html          页面结构与文案
assets/tokens.css   设计 token（颜色、字号、间距），改这里
assets/style.css    页面骨架样式（版式），一般不动
AGENTS.md           给 AI 的项目说明
```

## 规矩

- 加颜色先加到 `tokens.css`，再引用变量；页面里不写 `#hex`。
- 只加页面，不加框架。哪天真的需要路由/构建，再换 Astro。
- 部署目标：Cloudflare Pages（纯静态，直接上传目录即可）。
