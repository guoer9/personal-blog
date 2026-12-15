---
name: personal-blog-maintenance
description: Use when extending, testing, documenting, releasing, or recovering this personal-blog repository across its frontend, backend, content data, or deployment.
---

# Personal Blog Maintenance

用于维护本仓库。先读[文档入口](../../../docs/README.md)，再按任务读取下方对应索引。

## 工作步骤

1. 执行 `git status --short --branch` 和 `git log -5 --oneline`，检查相关差异并保留工作区中无关的已有改动。
2. 根据[项目地图](references/project-map.md)定位代码、测试和当前规范。按需沿页面、API、服务层和持久化层追踪完整调用链。
3. 跨模块改动遵循文档入口中的计划和记录流程。重要入口、测试位置或运维流程变化时，同步维护项目地图。
4. 根据[验证与恢复](references/validation-and-recovery.md)选择测试。对最终代码状态运行必要检查；扩大范围只用于跨模块回归或发布证据。完整测试已覆盖的定向测试无需重复执行。
5. 记录本次实际执行的命令和结果。历史验收记录只作背景，不能代替当前验证。

## 参考索引

- 接手功能、寻找源文件或测试时，读[项目地图](references/project-map.md)。
- 选择测试、运行本地验收、修改迁移、发布或回滚时，读[验证与恢复](references/validation-and-recovery.md)。
