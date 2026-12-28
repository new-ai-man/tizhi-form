# tizhi-form

## 这是什么

体制内处境单：给体制内新人用的本地单页工具，填表生成处境单并在页面内直接拿到判断、话术和避坑提醒。参考 FrameGo 帧动（skill + 本地 HTML 页面）的交付形态，上游内容来自 `tizhi-skill`（MIT），原技能目录不动。

## 技术栈

纯静态 HTML/CSS/原生 JS，零依赖、无构建；运行时版本锁在 `mise.toml`。

## 怎么跑

```bash
python3 -m http.server 8080     # 打开 http://127.0.0.1:8080/
open 启动处境单.command           # macOS 双击等价物
python3 scripts/build_knowledge.py   # 更新 knowledge/ 后重新生成 assets/knowledge.js
```

## 改的时候注意

- 设计 token 在 `assets/tokens.css`，颜色/字号只改变量，不在页面里写死色值。
- 不引入：紫色渐变、emoji 当图标、三列圆角图标卡片、组件库、构建工具。
- 格式化钩子不加（pre-commit / lint-staged），按需手动跑。
- 新依赖先问，不要顺手加。
- API Key 只存浏览器 localStorage，绝不写进仓库或示例。

## 本项目

- 场景：开发者工具 / 单页工具
- 设计基座：new-project static 模板 + `assets/tokens.css`（暖纸底 + 公文红）
- 部署：Cloudflare Pages（纯静态，直接上传目录即可）
- 首发渠道：待定
- 文案语气：像比新人早几年进体制的人私下交底，直接、给动作、点坑

## 交接

项目暂无 `.handoff/`；收工跑 `bash ~/.config/opencode/checks/run.sh .`，非 0 退出等于没做完。
