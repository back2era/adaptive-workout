# Adaptive Workout · 项目审视 / Repository Review

[中文](#中文) · [English](#english) · [README](../README.md) · [简体中文 README](../README.zh-CN.md)

## GitHub About

GitHub 仓库的双语简介。 Bilingual GitHub repository description.

> 本地优先的抗阻训练工具，支持规则排课、逐组记录与训练趋势。 / Local-first strength training with rule-based plans, set logging, and workout trends.

Website · [adaptive-workout.startnerding.workers.dev](https://adaptive-workout.startnerding.workers.dev/)

Suggested topics · `strength-training`, `workout-planner`, `local-first`, `nextjs`, `indexeddb`

## 已完成 / Completed

仓库已增补 MIT 许可证、双语贡献指南、第三方素材说明，以及针对 `main` 推送和 PR 的 CI。现有首页封面的来源与许可仍需核实。 The repository now includes an MIT license, a bilingual contribution guide, third-party notices, and CI for pushes and PRs targeting `main`. The home page cover still needs a source and license check. [LICENSE](../LICENSE) · [Contributing](../CONTRIBUTING.md) · [Third-party notices](../THIRD_PARTY_NOTICES.md) · [CI workflow](../.github/workflows/ci.yml)

## 中文

当前版本已支持游客定制、排课、逐组记录、本地历史和手动备份。在继续扩展训练算法之前，优先确保用户能够安全、可信地取回和继续使用自己的记录。

| 优先级 | 当前发现 | 建议与验收 |
| --- | --- | --- |
| 高 · 备份恢复 | 导入会覆盖当前工作区，入口仅检查 `plans` 和 `sessions` 是否为数组。已在独立的浏览器档案中确认，恢复较早的备份会覆盖当前疼痛暂停状态。 [设置页实现](../src/app/settings/page.tsx#L31-L69) | 给备份格式加版本，验证计划、训练组和引用关系。确认后原子替换，失败时保留原有数据。测试有效旧格式、损坏文件、已有数据和疼痛暂停生效时的导入。暂停状态须等用户重新确认后才能解除。 |
| 高 · 训练建议 | 负荷建议取最近一次包含该动作的已完成训练。缺失 RIR 时仍可能建议加重量。不可排课时的提示也难以说明是哪项约束导致。 [渐进规则](../src/domain/progression.ts#L12-L62) · [排课入口](../src/domain/planner.ts#L574) | 用多次可比训练作为增重依据，考虑计重方式、器械增量和缺失数据。显示可理解的依据，数据不足时保持当前建议。先为少器械与短时计划补齐回归样本，再改善失败提示。保留简化后的问卷流程。 |
| 中 · 训练趋势 | 分析页显示频率、活跃天和逐组明细。追踪某项动作的表现还需要逐次展开记录。 [分析页实现](../src/components/analytics-screen.tsx#L74) | 先做按动作查看的重量、次数趋势，按原动作和计重方式分组。数据不足时显示空状态，并能回查图表对应的记录。 |
| 中 · 发布与接手 | CI 检查应用构建和浏览器流程，Cloudflare 检查生产部署。 [现有发布约定](../AGENTS.md#github-与-cloudflare-发布) | 将线上问卷、计划预览和动作图的检查纳入发布验收，把发布结果与提交关联。 |
| 后续 · 健身房与跨设备 | 当前依靠浏览器本机数据和手动备份。健身房网络不稳定会影响重新打开页面。 [静态构建配置](../next.config.ts) · [本机存储](../src/data/repository.ts) | 先试可安装的离线记录流程，验证应用更新后能继续读取旧数据。需要使用账号跨设备同步时，再确认迁移、同步冲突和数据删除的规则。 |

建议先完成一个小版本，专注备份验证和暂停状态回归测试。之后根据真实使用中更常出现的问题，在动作趋势与离线记录之间选一个作为下一项交付。

## English

The current release covers guest setup, planning, set logging, local history, and manual backup. Before expanding the training algorithm, make sure users can safely restore and continue using their records.

| Priority | Current finding | Proposed work and acceptance criteria |
| --- | --- | --- |
| High · Backup and restore | Imports overwrite the workspace. The import UI checks for `plans` and `sessions` arrays. A test in a disposable browser profile confirmed that an older backup can overwrite an active pain pause. [Settings implementation](../src/app/settings/page.tsx#L31-L69) | Version the backup format and validate plans, sets, and record references. Confirm before replacing the workspace atomically. Leave existing data intact when validation fails. Cover valid older backups, broken files, existing data, and imports during a pain pause. Require a fresh readiness check to lift a pause. |
| High · Training recommendations | Progression advice uses the latest completed session for the exercise. Missing RIR can still lead to a load increase. Blocked plan feedback gives little detail about the constraint that caused it. [Progression rules](../src/domain/progression.ts#L12-L62) · [Planner entry point](../src/domain/planner.ts#L574) | Require multiple comparable sessions for load increases. Consider load mode, equipment increments, and missing entries. Explain recommendations and hold load when evidence is sparse. Add regression cases for short sessions and limited equipment before improving blocked-plan feedback. Keep setup simple. |
| Medium · Exercise trends | Analytics shows frequency, active days, and individual sets. Reviewing one exercise over time requires opening several sessions. [Analytics implementation](../src/components/analytics-screen.tsx#L74) | Add load and rep trends per exercise and load mode. Show an empty state when data is sparse and link each point back to the session that produced it. |
| Medium · Release and handoff | CI checks the application build and browser flows. Cloudflare checks production deployment. [Deployment notes](../AGENTS.md#github-与-cloudflare-发布) | Include production onboarding, plan preview, and exercise assets in release acceptance checks. Record the commit associated with each release. |
| Later · Gym and device use | The application relies on local browser storage and manual backups. A poor connection can interrupt reopening it in the gym. [Static build config](../next.config.ts) · [Local storage](../src/data/repository.ts) | Try an installable offline logging flow and verify that it still opens saved data after updates. Define migration, sync conflicts, and deletion before introducing accounts. |

Start with a small release for backup validation and readiness regression tests. Then choose between exercise trends and offline logging based on the needs that recur in real use.
