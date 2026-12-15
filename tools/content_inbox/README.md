# Markdown 草稿导入

在仓库根目录使用已安装 `backend/requirements-dev.txt` 的虚拟环境运行。

```bash
backend/venv/bin/python -m tools.content_inbox.cli preview drafts/example.md
backend/venv/bin/python -m tools.content_inbox.cli import drafts/example.md --dry-run
backend/venv/bin/python -m tools.content_inbox.cli import drafts/example.md
```

```markdown
---
title: 一次录音笔记
summary: 记录人声处理的第一轮调整
tags: []
status: draft
---

这里写正文和相对路径图片。
```

`preview` 在本地校验 front matter 和顶层代码围栏，并列出行内相对图片及其缺失情况。图片由作者处理。

两个导入命令都需要 `BLOG_API_ORIGIN`（例如 `http://127.0.0.1:8001`）与现有管理员的 `BLOG_ADMIN_TOKEN`。命令按标签名匹配已有标签，并分页核对当前文章管理列表里的标题。已迁移的历史 Post 和并发分页变化超出该预检范围。dry-run 返回候选 slug，实际永久链接由服务端分配。

正式导入创建一条未发布草稿。若创建请求中断，请先在后台确认结果，再决定是否重试。
