---
name: tizhi-form
description: 体制内处境单。体制内新人遇到具体职场处境（领导交办/加派、同事甩活抢功、汇报请示、被批评、留痕自保、进退晋升、心态失衡）时，用本地网页表单把情况填清楚，页面内直接出判断、潜台词、成句话术和避坑提醒；也可只生成处境单复制给对话里的 AI。当用户提到体制内、单位、领导、科长、同事、编制、汇报、加班、背锅、提拔等具体处境，或想打开处境单页面时使用。
---

# 体制内处境单（tizhi-form）

一个「表单 + 页面内直接回答」的本地工具，内置上游 `tizhi-skill`（onlyLT，MIT）的行动指南与 playbook。不改动原 `tizhi-skill`。

## 给 AI 的用法

1. 用户在对话里问具体的体制内处境时：若装了 `tizhi-skill`，按其方法回答；也可以直接读本仓库 `knowledge/SKILL.upstream.md` + `knowledge/playbook.md` 回答。
2. 用户想自己填表：让他在本仓库目录运行 `python3 -m http.server 8080`（或双击 `启动处境单.command`），打开页面。
3. 用户在页面里已经填好：页面可以「复制给 AI」得到一张结构化处境单（基本情况 / 归类 / 事情经过 + 四段回答要求）。拿到这张单子就按上游方法直接回答，不要再问表单里已有的信息。
4. 用户想在页面内直接出回答：在页面右上角「设置」里填 OpenAI 兼容接口（接口地址到 `/v1`、模型、API Key），配置只存本机浏览器 localStorage，不写进仓库。

## 回答要求

- 默认四段：一句判断 → 潜台词/风险点破 → 具体怎么说怎么做（成句话术 + 动作）→ 一条避坑提醒
- 像比新人早几年进体制的人私下交底，不灌鸡汤，少讲正确的废话
- 信息不足且影响判断时，先给当下能用的建议，最后只补问最关键的一个问题
- 守住红线：不教违纪违法、弄虚作假、打压他人、算计同事

## 修改后维护

- 上游内容更新：替换 `knowledge/` 里的副本，再跑 `python3 scripts/build_knowledge.py` 重新生成 `assets/knowledge.js`
- 页面文件：`index.html`、`assets/style.css`、`assets/app.js`；颜色只用 `assets/tokens.css` 变量
- 交付前跑 `bash ~/.config/opencode/checks/run.sh .` 并在浏览器实测
