# 博客演进第一批实施

依据 [最终蓝图](../../../explore/07_final_blueprint.md)，依次升级 Markdown 解析器，打通公开元数据及订阅出口，改善长文定位，并接通本地草稿入口。现有 Three.js 实验页和商品验证各自需要明确关联作品与可交付素材。实施结果见[验收记录](../../../research/40-blog-roadmap-implementation-acceptance.md)。

- 公开文章出口沿用联合索引的可见性规则，分别验证 RSS 排序和 sitemap 全集，并覆盖 Notion 映射、下架和旧永久链接。
- 目录使用当前文章正文、原有阅读进度和独立的 fragment 定位，验证冷启动与返回导航。
- 草稿工具用当前管理员 API 预检并创建草稿，测试使用隔离数据或 HTTP mock。
- 最终运行前后端测试、生产构建、包体预算和 diff 检查，记录实际结果。
