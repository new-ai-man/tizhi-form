#!/usr/bin/env python3
"""把 knowledge/ 下的上游文案打包成 assets/knowledge.js（页面直接引用）。"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "knowledge")
OUT = os.path.join(ROOT, "assets", "knowledge.js")


def read(name):
    with open(os.path.join(SRC, name), encoding="utf-8") as f:
        return f.read()


def main():
    data = {"skill": read("SKILL.upstream.md"), "playbook": read("playbook.md")}
    body = "// 自动生成，不要手改：python3 scripts/build_knowledge.py\nwindow.TIZHI_KNOWLEDGE = " + json.dumps(data, ensure_ascii=False, indent=1) + ";\n"
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(body)
    print("wrote", os.path.relpath(OUT, ROOT), len(body), "bytes")


if __name__ == "__main__":
    main()
