# GUOER · Field Notes

陈果的音乐、影像与写作空间。前端使用 Vue 3、TypeScript 和 Three.js，后端使用 FastAPI 和 PostgreSQL。后台管理文章、作品、Notion 资料库与私有文件。

## 本地启动

安装 Docker Compose、Python 3.13 和 Node.js 22.19+。在项目根目录运行以下命令。

```bash
python3 -m venv backend/venv
backend/venv/bin/python -m pip install -r backend/requirements.txt
backend/venv/bin/python scripts/local/dev.py start
npm --prefix frontend ci
npm --prefix frontend run dev -- --host 127.0.0.1 --port 5173
```

打开 [首页](http://127.0.0.1:5173)、[后台](http://127.0.0.1:5173/admin/login) 或 [API 文档](http://127.0.0.1:8001/docs)。本地管理员信息保存在 `.env.local-workspace`。独立环境使用 API 端口 8001 和数据库端口 5544，详见[本地开发指南](scripts/local/README.md)。

### 手动运行后端

需要调试 Python 时，可只用 Docker 启动数据库。此方式使用另一套数据库，端口为 5433。首次配置时参考 [环境变量示例](backend/.env.example)，核对数据库地址和密钥。

```bash
docker compose up -d postgres
cd backend
source venv/bin/activate
cp -n .env.example .env
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

在项目根目录另开终端，运行 `BLOG_API_PROXY=http://127.0.0.1:8000 npm --prefix frontend run dev`。

## 内容维护

- [个人介绍与导航](frontend/src/data/portfolio.ts) 和 [首页曲目与封面](frontend/src/data/stage.ts)
- [音乐与影像素材](docs/content/music-performance-assets.md) 和 [作品导入](scripts/local/README.md)
- [Markdown 草稿导入](tools/content_inbox/README.md) 和 [Notion 接入](scripts/local/NOTION.md)

## 验证与部署

```bash
npm --prefix frontend test
npm --prefix frontend run build
npm --prefix frontend run check:bundle
backend/venv/bin/python -m pytest -q
git diff --check
```

[开发文档](docs/README.md)涵盖模块入口和数据约束。[前端指南](frontend/README.md)介绍浏览器测试和监控。发布前核对[上线清单](docs/release-readiness.md)，按[生产部署指南](deploy/README.md)备份数据库与文件、更新服务并验证。历史版本见[变更记录](CHANGELOG.md)。

## License

MIT
