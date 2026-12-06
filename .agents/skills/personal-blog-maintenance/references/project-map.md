# 项目地图

## 当前入口

以[文档入口](../../../../docs/README.md)的功能索引为准，它将用户可见功能映射到路由和源码目录。[开发上下文](../../../../docs/development-context.md)记录系统边界和持久化不变量。[根 README](../../../../README.md)包含环境配置和常用命令。

| 功能 | 主要源码 | 测试入口 |
| --- | --- | --- |
| 公开文章、归档、搜索、标签与评论 | `frontend/src/views/blog/`、`frontend/src/api/`、`frontend/src/router/`、`backend/app/api/v1/posts.py`、`documents.py`、`backend/app/crud/article.py`、`post.py`、`backend/app/services/article_search.py` | `backend/tests/test_public_articles.py`、`test_documents_api.py`、`test_posts.py`、`test_search.py`、`test_comment_targets.py`；前端对应页面、API、路由及组件的 `*.test.ts` |
| Notion 工作区与公开文档 | `frontend/src/views/admin/NotionSync.vue`、`frontend/src/views/blog/Documents.vue`、`frontend/src/components/notion/`、`backend/app/services/notion_sync.py`、`notion_content.py`、`backend/app/api/v1/documents.py` | `backend/tests/test_notion_sync.py`、`test_notion_library.py`、`test_public_articles.py`；前端 `Notion*`、`Documents.test.ts`、`DocumentDetail.test.ts` |
| 公开订阅与站点地图 | `backend/app/api/v1/public_feeds.py`、`backend/app/crud/article.py`、`deploy/frontend-nginx.conf` | `backend/tests/test_public_articles.py`、`test_notion_sync.py` |
| 本地 Markdown 草稿导入 | `tools/content_inbox/cli.py`、`tools/content_inbox/schema.py` | `backend/tests/test_content_inbox.py` |
| 作品与媒体发布 | `frontend/src/views/admin/WorkEdit.vue`、`frontend/src/views/blog/Works.vue`、`backend/app/services/works.py`、`work_assets.py` | `backend/tests/test_works.py`、`test_uploads.py`；前端 `WorkEdit.test.ts`、`Works.test.ts` 和播放器测试 |
| 私有文件库与上传 | `frontend/src/views/admin/Library.vue`、`backend/app/services/library.py`、`library_storage.py`、`backend/app/api/v1/library.py` | `backend/tests/test_library.py`、`test_uploads.py`；前端 `Library.test.ts` 和文件库 API 测试 |
| 登录用户临时传输 | `frontend/src/views/blog/Transfer.vue`、`backend/app/api/v1/transfers.py`、`backend/app/services/transfers.py` | `backend/tests/test_transfers.py`；前端 `Transfer.test.ts`、`frontend/src/api/transfers.test.ts` |
| 沉浸式场景与动效 | `frontend/src/components/immersive/`、`frontend/src/graphics/` | 对应场景、运行时、组件或图形模块旁的测试；多页面浏览器检查使用 `npm --prefix frontend run test:immersive` |
| 数据持久化与运维 | `backend/app/models/`、`backend/alembic/versions/`、`scripts/local/`、`deploy/` | 对应模型/API 测试、迁移检查及文档指定的本地或发布验证 |

入口移动后先用 `rg --files` 检查当前目录。测试通常与前端功能相邻，后端测试按领域命名。

## 需要保留的数据不变量

- 公开列表和 API 只返回符合条件的已发布内容。草稿和私有文件只从相应的受限入口访问。
- 手写文章和 Notion 文章共用公开发现入口，但保留来源身份、规范详情路由、评论和阅读量。索引键使用 `post:{id}` 和 `notion:{id}`。旧 slug 映射到当前来源文章，不复制正文。完整约定见[公开文章索引验收记录](../../../../docs/research/36-public-article-index-acceptance.md)，当前回归见 `backend/tests/test_public_articles.py`。
- 作品草稿、已发布快照、私有原件和公开媒体分开保存。保存草稿不覆盖已发布内容。
- Notion 访问和同步由管理员显式触发。保留凭据边界，不要把在线工作区重新导入或同步当作普通测试步骤。
- 页面正文由 DOM 提供。WebGL 不可用、减少动态效果或场景暂停时，页面仍须可读、可操作。
- 数据库迁移保持唯一 head。SQLite 单测不能证明 PostgreSQL 迁移或生产恢复有效。

## 文档维护

- 当前工作流以 `docs/README.md`、`docs/development-context.md`、`docs/release-readiness.md`、`scripts/local/README.md` 和 `deploy/README.md` 为准。
- `docs/research/` 是带日期的证据。只读与当前任务相关的记录，并在当前检出中复核命令和行为。
- 跨模块功能按文档流程在 `docs/superpowers/` 写简短计划。完成的重要验收在 `docs/research/` 留记录，包含日期、环境、命令、限制和未决项。完成的计划按现行流程归档到 `docs/archive/superpowers/`。
- 主要功能入口、测试位置或运维流程移动时，同步更新本地图和文档入口。新记录链接历史证据，避免复制整段背景。
