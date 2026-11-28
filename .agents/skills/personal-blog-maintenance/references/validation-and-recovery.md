# 验证与恢复

## 选择足够且不重复的测试

针对最终代码状态运行测试。同一代码和环境下，完整测试套件已经覆盖定向测试时，不再重复跑定向测试。测试后若改动代码、测试、依赖、fixture 或相关配置，只重跑受影响范围。

| 改动范围 | 先运行 | 按需增加 |
| --- | --- | --- |
| 单个后端行为 | 对应的 `backend/tests/test_*.py` | 涉及共享契约、跨领域回归或发布时运行 `backend/venv/bin/python -m pytest -q` |
| 单个前端行为 | `npm --prefix frontend test -- <测试文件路径>` | 多页面或跨组件改动时运行 `npm --prefix frontend test` |
| 前端类型、路由或生产资源 | `npm --prefix frontend run build` | 公共包或包体预算可能变化时运行 `npm --prefix frontend run check:bundle` |
| 后端导入或广泛集成 | `backend/venv/bin/python -m compileall -q backend/app` | 共享行为、fixture 或发布回归时运行完整后端 pytest |
| 全仓基线 | `./scripts/check-repository-baseline.sh` | 需要时另加前端 Vitest 和包体检查。基线脚本会检查部署标记、构建前端、编译后端并运行完整后端测试，但不运行前端 Vitest。 |
| Schema 或数据库行为 | 对应模型/API 测试和迁移链检查 | PostgreSQL 专项证据使用隔离测试库。标准 pytest fixture 使用内存 SQLite。 |
| 用户可见的本地流程 | 先读 `scripts/local/README.md`，再选择匹配的 `scripts/local/verify-*.mjs` | 只有改动涉及重启或数据保留时才增加持久化检查。本地流程可能写入验收数据；`verify_persistence.py` 会重启 `blog-local` 环境。 |

统一文章索引、搜索或旧链接改动可先运行以下定向测试：

```bash
backend/venv/bin/python -m pytest \
  backend/tests/test_public_articles.py \
  backend/tests/test_search.py \
  backend/tests/test_posts.py \
  backend/tests/test_documents_api.py -q

npm --prefix frontend test -- \
  src/views/blog/Search.test.ts \
  src/views/blog/Archive.test.ts \
  src/views/blog/Home.test.ts \
  src/api/articles.test.ts \
  src/components/blog/ArticleRow.test.ts \
  src/router/index.test.ts
```

这些命令验证单测行为。前端代码变化后按需运行生产构建。跨共享契约、广泛回归或发布时再运行全套，不需要在每次小改后机械地重复。

## 本地验收脚本

运行本地浏览器或持久化流程前先读 `scripts/local/README.md`。`verify-workflow.mjs` 会操作本地内容管理流程，并留下验收记录和证据。`verify_persistence.py` 只重启 `blog-local` Compose 项目并比较重启前后的内容。先确认目标是文档指定的隔离本地环境。不要对生产运行，也不要为重复一份未变代码的成功结果而再运行。

## 数据迁移、发布与回滚

- 改 Schema 前核对当前 Alembic head 和迁移链。按现有 Alembic 结构新增迁移，维持唯一 head，并用代表性既有数据检查支持的升级路径。选择恢复方案前逐一检查迁移的 `downgrade()`。
- 生产更新按 [`deploy/README.md`](../../../../deploy/README.md) 执行，并依据当前目标环境重新核对[上线准备清单](../../../../docs/release-readiness.md)。该清单有更新时间，状态必须用当前证据刷新。
- `deploy/update-server.sh` 要求生产检出干净，更新 `main`、构建镜像、执行 `alembic upgrade head`，然后启动 Compose。脚本没有自动回滚流程。
- `deploy/backup-server.sh` 会生成 PostgreSQL 备份，以及包含 `private-library`、`public-media`、`uploads`、`visitor-transfers` 的归档。脚本会清理超过 14 天的备份目录。使用前确认备份目标，完成后检查实际文件。
- 仓库当前有备份脚本，没有恢复脚本，也没有完成恢复演练。回退代码不能自动逆转 Schema 或数据迁移。现有降级中，`notion_library_v2.py` 会删除 Notion 资料库表，`comment_targets_v7.py` 在评论无法映射回旧文章时会中止降级。根据实际数据和迁移链判断恢复方法。
- 使用准确的更新前版本和备份，先在隔离环境验证恢复与迁移路径，再记录检查过的数据库和文件目录。当前上线清单仍将生产迁移回滚及数据库/文件恢复标为 `BLOCKED`，只有取得新证据后才能更新状态。
- 发布记录绑定到实际版本、环境、命令和退出状态。本地 SQLite 测试、浏览器预览和构建通过不能证明 PostgreSQL 迁移、生产恢复或真实设备行为。
