#!/usr/bin/env python3
"""Ensure every site HTML page includes /assets/js/analytics.js before </head>."""

from __future__ import annotations

import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {".git", "out", "node_modules", "dist", "__pycache__"}
SCRIPT_TAG = '  <script defer src="/assets/js/analytics.js"></script>'
MARKER = "/assets/js/analytics.js"
HEAD_CLOSE_RE = re.compile(r"</head>", re.IGNORECASE)


def should_skip_file(filename: str) -> bool:
    if not filename.endswith(".html"):
        return True
    # Google Search Console 等站点验证文件只有一行验证码，不注入脚本
    if re.match(r"^google[0-9a-f]+\.html$", filename, re.IGNORECASE):
        return True
    return False


def main() -> int:
    check_only = "--check" in sys.argv[1:]
    updated: list[str] = []
    skipped_no_head: list[str] = []
    total = 0

    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = sorted(d for d in dirnames if d not in SKIP_DIRS)
        for fn in sorted(filenames):
            if should_skip_file(fn):
                continue
            path = os.path.join(dirpath, fn)
            rel = os.path.relpath(path, ROOT)
            total += 1

            with open(path, "r", encoding="utf-8") as f:
                content = f.read()

            if MARKER in content:
                continue

            match = HEAD_CLOSE_RE.search(content)
            if not match:
                skipped_no_head.append(rel)
                continue

            if check_only:
                updated.append(rel)
                continue

            newline = "\r\n" if "\r\n" in content else "\n"
            idx = match.start()
            prefix = "" if (idx == 0 or content[idx - 1] == "\n") else newline
            new_content = content[:idx] + prefix + SCRIPT_TAG + newline + content[idx:]

            with open(path, "w", encoding="utf-8", newline="") as f:
                f.write(new_content)
            updated.append(rel)

    if check_only:
        if updated:
            print(f"❌ 发现 {len(updated)}/{total} 个页面缺少统计脚本:")
            for rel in updated:
                print(f"  - {rel}")
            return 1
        print(f"✅ 全部 {total} 个页面已包含统计脚本。")
        return 0

    print(f"✅ 扫描 {total} 个 HTML 页面，本次注入 {len(updated)} 个页面。")
    if skipped_no_head:
        print(f"⚠️  跳过 {len(skipped_no_head)} 个无 </head> 标签的文件: {skipped_no_head}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
