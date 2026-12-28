# tizhi-form

## 这是什么

<一句话：给谁用、解决什么。写完再动手。>

## 技术栈

<静态 HTML/CSS · Astro Starlight · uni-app x …>，运行时版本锁在 `mise.toml`。

## 怎么跑

```bash
<安装命令>
<启动命令>
```

## 改的时候注意

- 设计 token 在 `assets/tokens.css`，颜色/字号只改变量，不在页面里写死色值。
- 不引入：紫色渐变、emoji 当图标、三列圆角图标卡片。
- 格式化钩子不加（pre-commit / lint-staged），按需手动跑。
- 新依赖先问，不要顺手加。

## 交接

接手先读 `.handoff/CURRENT.md`；收工更新它，完整交接写 `.handoff/<日期>-<主题>.md`（≤30 行，只写状态不写过程）。
收工跑 `bash ~/.config/opencode/checks/run.sh`，非 0 退出等于没做完。
