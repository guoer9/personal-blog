# 博客演进第一批验收

2026-12-06 · 本地工作区、临时 PostgreSQL 16 与 SQLite、Chromium。

## 已实现

- `markdown-it` 升至 14.3.3。公开文章与后台编辑器共用一个锁定版本，各自保留原有 Markdown 配置。
- 根路径提供 RSS 2.0 与 sitemap。RSS 输出最近 20 篇，sitemap 输出所有可解析的公开 canonical。普通 Post 和两版 Notion 同步使用同一 PostgreSQL 事务锁分配新 slug。已有冲突保留原记录，XML 跳过被另一条记录遮蔽的地址。
- 客户端文章详情管理 title、description、canonical 和 Open Graph。目录与进度复用文章正文和现有滚动监听，正文与目录挂载后再定位标题及讨论区。
- 本地 Markdown 工具提供预览、dry-run 与草稿导入。它使用现有管理 API 查重、匹配已有标签并创建未发布的 Post。

## 实测

| 检查 | 退出码 | 结果 |
| --- | --- | --- |
| `npm --prefix frontend test` | 0 | 518 项通过 |
| `npm --prefix frontend run build` | 0 | 类型检查及 Vite 构建通过，仍有单块超 500 kB 的 Vite 提示 |
| `npm --prefix frontend run check:bundle` | 0 | 首页入口 JS 63,333 B、全局 CSS 2,243 B，均为 gzip 大小 |
| `LIBRARY_TEST_POSTGRES_URL=… backend/venv/bin/python -m pytest -q` | 0 | 323 项通过，1 项按 fixture 条件跳过 |
| `docker compose --env-file deploy/.env.production.example -f deploy/compose.production.yml config --quiet` | 0 | 使用本地占位环境变量校验 Compose |
| `./verify_explore.sh` 和 `git diff --check` | 0 | 七份报告验收和差异检查通过 |

- Chromium 使用延迟响应的本地接口，验证旧 slug、首访、刷新、键盘跳转、历史返回、评论深链接、320 px 宽度、两种动态效果偏好和 404 元数据清理。后台真实编辑器预览验证了 HTML、软换行、裸 URL 及代码围栏。
- Markdown 普通与超长引用输入在独立 Node 子进程内检查，父进程墙钟预算为两秒，退出码为 `0`。
- PostgreSQL 验证三个写入组合确实等待同一事务锁，并在变更会话时区后保持 Feed 排序。
- 通过本地 FastAPI HTTP 请求执行 `preview`、dry-run 和导入。导入项只出现在管理列表，公开详情返回 404，公开列表和两个 XML 均未收录。

## 待上线验证

生产 Nginx、Search Console 和历史数据的 slug 冲突待部署环境核对。详情元数据由客户端生成。首批选用已具备内容和验证条件的三项产品改动，关联作品 Demo 与商品样包留待作者选定素材。
