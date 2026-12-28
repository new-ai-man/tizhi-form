# tizhi-form · 体制内处境单

填一张表，直接拿到体制内处境的判断、潜台词、能抄的话术和避坑提醒。

纯静态页面，无构建、无依赖。上游内容来自 [tizhi-skill](https://github.com/onlyLT/tizhi-skill)（onlyLT，MIT），原技能目录未改动。

![宽屏界面](docs/screenshot.png)

## 怎么用

```bash
# 方式一：双击（macOS）
open 启动处境单.command

# 方式二：终端起服务
python3 -m http.server 8080    # 打开 http://127.0.0.1:8080/
```

也可以直接双击 `index.html`。手机/局域网访问时用 `python3 -m http.server 8080 --bind 0.0.0.0`。

## 页面里能做什么

- **填表**：单位性质、入职时长、六类处境、对方原话或经过、你的位置、最想拿到什么、紧急程度
- **处境单**：右栏实时生成结构化处境单与归类标签，可「复制给 AI」贴到装了 `tizhi-skill` 的对话里问
- **页面内直接出回答**：右上角「设置」填 OpenAI 兼容接口（地址到 `/v1`、模型、API Key），回答流式显示在右栏
- **历史**：结果自动存本机 localStorage（最近 20 条），可点开回填、删除、清空
- **未配置接口也能用**：给处境单 + 设置入口 + 复制提示词

## 文件

```
index.html               页面结构
assets/tokens.css        设计 token（颜色、字号、间距）
assets/style.css         版式（只用 token 变量）
assets/app.js            表单、流式接口调用、历史、设置
assets/knowledge.js      自动生成：上游指南 + playbook
knowledge/               上游副本（SKILL.upstream.md / playbook.md / LICENSE / UPSTREAM.md）
scripts/build_knowledge.py  生成 assets/knowledge.js
docs/ui-baseline.md      UI 基准与验收清单
SKILL.md                 作为 skill 安装时的入口说明
启动处境单.command        双击启动本机页面
```

## 上游更新与维护

```bash
python3 scripts/build_knowledge.py   # 改完 knowledge/ 后重新生成
bash ~/.config/opencode/checks/run.sh .
```

## 数据与隐私

- 表单、历史、接口设置都只存在当前浏览器的 localStorage
- 请求直接发给用户自己配置的模型接口，不经过任何中转
- 本仓库不包含任何密钥
