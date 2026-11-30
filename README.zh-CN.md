# Adaptive Workout

**按目标、器械和可用时间排课，逐组记录训练，并回顾进度。** 计划由可复现的规则生成，访客可直接使用，记录默认保存在当前浏览器。

[在线体验](https://adaptive-workout.startnerding.workers.dev/) · [English](README.md) · [界面截图](#界面截图)

![训练概览中的下一练、工作组和肌群覆盖。](docs/screenshots/dashboard.jpg)

Adaptive Workout 面向适合一般抗阻训练的 18–64 岁成年人。你可以在家或健身房按计划循环训练，从记录的组次和训练频率了解自己的执行情况。界面默认简体中文，设置中可切换英文及浅色、深色或跟随系统主题。

## 怎么用

| 步骤 | 你可以做什么 |
| --- | --- |
| [定制计划](https://adaptive-workout.startnerding.workers.dev/onboarding/) | 选择增肌、力量、减脂或综合体能目标，确认训练基础、安全状态和可用器械，再选单次时长、分化和可选的优先肌群。 |
| [查看训练安排](https://adaptive-workout.startnerding.workers.dev/plan/) | 查看两、三、四或五练的滚动分化。按顺序完成每一练，查看动作、组次、休息、建议余力（RIR）和符合当前器械条件的替代动作。 |
| [开始一练](https://adaptive-workout.startnerding.workers.dev/workout/) | 记录重量、次数、组别，可选记下 RIR、疲劳和备注。确认每组后自动保存，刷新可继续。计划与记录页可参考已有训练给出的加次或重量建议。 |
| [回顾历史](https://adaptive-workout.startnerding.workers.dev/analytics/) | 查看近 8 周的完成次数、12 周训练热力图和逐组明细。历史来自实际保存的训练。 |
| [查找动作](https://adaptive-workout.startnerding.workers.dev/library/) | 用中英文搜索 57 个动作，或按肌群和器械筛选。展开动作可查看说明、提示和两帧示范。 |

训练中如出现新发或加重的疼痛，可用训练页的停止入口保留已记录的组。训练页会提示先重新确认安全状态，再开始下一练。

## 数据与备份

个人资料、计划和训练记录保存在当前浏览器、当前站点的 IndexedDB 中。浏览器、设备或站点地址变化时，需通过[设置](https://adaptive-workout.startnerding.workers.dev/settings/)移转 JSON 备份。导入会替换当前浏览器中的工作区，想保留现有记录时请先导出。备份包含训练备注等个人信息，请自行保管。清除站点数据会移除该浏览器中的记录。

## 技术架构

| 层 | 职责 |
| --- | --- |
| 界面 | Next.js App Router 静态导出、React、Tailwind CSS、Recharts。应用在浏览器中运行。 |
| 训练引擎 | `src/domain/` 以纯 TypeScript 实现训练分化、动作筛选、用时估算和负荷建议。相同标准化输入、评估日期、规则和动作目录可复现同一份推荐。 |
| 动作目录与存储 | `src/data/` 维护双语动作数据和 IndexedDB。修订号用于拒绝跨标签页的过期写入。 |
| 验证 | Vitest 测试规则和持久化，Playwright 测试 Chromium 与 WebKit 的用户流程。GitHub Actions 在推送到 `main` 或发起目标为 `main` 的 PR 时运行类型检查、单测、构建和 Chromium 测试。 |

当前负荷建议使用同一动作最近一次已完成训练的正式组，显示为训练建议。完整的多次训练趋势分析、瓶颈检测、离线安装和账户同步属于后续方向。现有设计与实现存在版本演进，见[原始设计及科学依据](docs/adaptive-workout-design.md)、[阶段验收](docs/phase-1-implementation.md)及[当前项目审视](docs/repository-review.md)。

## 开发与发布

需要 Node.js **22 或更新版本**和 npm。克隆仓库后从仓库根目录运行以下命令。

```sh
npm ci
npm run dev
```

开发服务默认在 [localhost:3000](http://localhost:3000)。修改源码后，先完成静态构建，再运行针对构建产物的端到端测试。

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium webkit
npm run test:e2e
```

`npm run preview` 在 [127.0.0.1:4173](http://127.0.0.1:4173) 提供 `out/` 的静态预览。生产环境使用 `wrangler.jsonc` 将 `out/` 作为 Cloudflare Workers 静态资源发布。GitHub 的 `main` 更新会触发生产构建，发布后查看提交上的 `Workers Builds: adaptive-workout` 检查并验证线上页面。[协作与发布约定](AGENTS.md)

## 反馈与素材

可以在 GitHub Issues 提交可复现步骤、浏览器、语言及器械组合。请使用示例数据，省略私人训练日志、疼痛记录或备份文件。[GitHub Issues](https://github.com/back2era/adaptive-workout/issues) · [贡献指南](CONTRIBUTING.md)

项目自有代码与文档采用 MIT 许可证，版权署名为 `back2era`。第三方素材按各自的许可使用。[MIT 许可证](LICENSE) · [第三方素材说明](THIRD_PARTY_NOTICES.md)

## 界面截图

截图来自当前应用。图中的训练记录由独立示例档案在应用内录入。

| 问卷与器械 | 训练计划 |
| --- | --- |
| [![配置器械、分化和单次时长。](docs/screenshots/onboarding.jpg)](docs/screenshots/onboarding.jpg) | [![滚动分化、动作组次和目标 RIR。](docs/screenshots/plan.jpg)](docs/screenshots/plan.jpg) |

| 活动和历史 | 双语动作库 |
| --- | --- |
| [![每周训练次数、打卡热力图和训练历史。](docs/screenshots/analytics.jpg)](docs/screenshots/analytics.jpg) | [![哑铃弯举的动作要领和两帧示范。](docs/screenshots/library.jpg)](docs/screenshots/library.jpg) |

### 移动端逐组记录

<a href="docs/screenshots/workout-mobile.jpg"><img src="docs/screenshots/workout-mobile.jpg" width="360" alt="按 iPhone 屏幕尺寸截取的训练记录页，显示重量、次数和保存按钮。"></a>
