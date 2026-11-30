# Adaptive Workout

**按目标、器械和可用时间排课，逐组记录训练，并回顾进度。** 计划由可复现的规则生成，访客可直接使用，记录默认保存在当前浏览器。

**Plan strength workouts around your goals, equipment, and time.** Log each set and review your progress. Reproducible rules build your plan, and your records stay in your browser.

[在线体验 · Live app](https://adaptive-workout.startnerding.workers.dev/) · [中文](#中文) · [English](#english) · [界面截图 · Screenshots](#screenshots)

![训练概览中的下一练、工作组和肌群覆盖。Dashboard showing the next session, logged sets, and muscle coverage.](docs/screenshots/dashboard.jpg)

## 中文

Adaptive Workout 面向适合一般抗阻训练的 18–64 岁成年人。你可以在家或健身房按计划循环训练，从记录的组次和训练频率了解自己的执行情况。界面默认简体中文，设置中可切换英文及浅色、深色或跟随系统主题。

### 怎么用

| 步骤 | 你可以做什么 |
| --- | --- |
| [定制计划](https://adaptive-workout.startnerding.workers.dev/onboarding/) | 选择增肌、力量、减脂或综合体能目标，确认训练基础、安全状态和可用器械，再选单次时长、分化和可选的优先肌群。 |
| [查看训练安排](https://adaptive-workout.startnerding.workers.dev/plan/) | 查看两、三、四或五练的滚动分化。按顺序完成每一练，查看动作、组次、休息、建议余力（RIR）和符合当前器械条件的替代动作。 |
| [开始一练](https://adaptive-workout.startnerding.workers.dev/workout/) | 记录重量、次数、组别，可选记下 RIR、疲劳和备注。确认每组后自动保存，刷新可继续。计划与记录页可参考已有训练给出的加次或重量建议。 |
| [回顾历史](https://adaptive-workout.startnerding.workers.dev/analytics/) | 查看近 8 周的完成次数、12 周训练热力图和逐组明细。历史来自实际保存的训练。 |
| [查找动作](https://adaptive-workout.startnerding.workers.dev/library/) | 用中英文搜索 57 个动作，或按肌群和器械筛选。展开动作可查看说明、提示和两帧示范。 |

训练中如出现新发或加重的疼痛，可用训练页的停止入口保留已记录的组。训练页会提示先重新确认安全状态，再开始下一练。

### 数据与备份

个人资料、计划和训练记录保存在当前浏览器、当前站点的 IndexedDB 中。浏览器、设备或站点地址变化时，需通过[设置](https://adaptive-workout.startnerding.workers.dev/settings/)移转 JSON 备份。导入会替换当前浏览器中的工作区，想保留现有记录时请先导出。备份包含训练备注等个人信息，请自行保管。清除站点数据会移除该浏览器中的记录。

### 技术架构

| 层 | 职责 |
| --- | --- |
| 界面 | Next.js App Router 静态导出、React、Tailwind CSS、Recharts。应用在浏览器中运行。 |
| 训练引擎 | `src/domain/` 以纯 TypeScript 实现训练分化、动作筛选、用时估算和负荷建议。相同标准化输入、评估日期、规则和动作目录可复现同一份推荐。 |
| 动作目录与存储 | `src/data/` 维护双语动作数据和 IndexedDB。修订号用于拒绝跨标签页的过期写入。 |
| 验证 | Vitest 测试规则和持久化，Playwright 测试 Chromium 与 WebKit 的用户流程。GitHub Actions 在推送到 `main` 或发起目标为 `main` 的 PR 时运行类型检查、单测、构建和 Chromium 测试。 |

当前负荷建议使用同一动作最近一次已完成训练的正式组，显示为训练建议。完整的多次训练趋势分析、瓶颈检测、离线安装和账户同步属于后续方向。现有设计与实现存在版本演进，见[原始设计及科学依据](docs/adaptive-workout-design.md)、[阶段验收](docs/phase-1-implementation.md)及[当前项目审视](docs/repository-review.md)。

### 开发与发布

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

### 反馈与素材

可以在 GitHub Issues 提交可复现步骤、浏览器、语言及器械组合。请使用示例数据，省略私人训练日志、疼痛记录或备份文件。[GitHub Issues](https://github.com/back2era/adaptive-workout/issues) · [贡献指南](CONTRIBUTING.md)

项目自有代码与文档采用 MIT 许可证，版权署名为 `back2era`。第三方素材按各自的许可使用。[MIT 许可证](LICENSE) · [第三方素材说明](THIRD_PARTY_NOTICES.md)

## English

Adaptive Workout is for adults aged 18–64 who are ready for general resistance training. Use it at home or in the gym, follow a rolling split, and see what you actually trained. The interface defaults to Simplified Chinese and supports English, light mode, dark mode, and the system theme.

### How it works

| Step | What you can do |
| --- | --- |
| [Build a plan](https://adaptive-workout.startnerding.workers.dev/onboarding/) | Choose a muscle-building, strength, fat-loss, or general fitness goal. Enter your experience, readiness, available equipment, session length, split, and optional priority muscles. |
| [Review your schedule](https://adaptive-workout.startnerding.workers.dev/plan/) | Follow a rolling two-, three-, four-, or five-session split. See exercises, sets, rep ranges, rest periods, reps in reserve (RIR), and compatible substitutions. |
| [Log a session](https://adaptive-workout.startnerding.workers.dev/workout/) | Record load, reps, and warm-up or working sets. Optionally add RIR, fatigue, and notes. Confirmed sets autosave so you can resume after a refresh. Where history is available, the plan and workout views can suggest load or rep changes. |
| [Review activity](https://adaptive-workout.startnerding.workers.dev/analytics/) | See completed workouts over eight weeks, a 12-week activity heatmap, and individual set records. Charts are based on saved workouts. |
| [Browse exercises](https://adaptive-workout.startnerding.workers.dev/library/) | Search 57 exercises in either language or filter by muscle group and equipment. Open an exercise for instructions, cues, and a two-frame demo. |

If new or worsening pain occurs during a session, the stop action keeps the recorded sets. The workout screen prompts you to complete the readiness check again before starting another session.

### Data and backups

Your profile, plans, and workout logs live in IndexedDB for the current browser and site. Use [Settings](https://adaptive-workout.startnerding.workers.dev/settings/) to move a JSON backup to a different browser, device, or site address. Importing replaces the current workspace. Export a backup first if you want to keep your existing records. Backups may contain personal details such as workout notes. Clearing site data removes the records stored in that browser.

### Architecture

| Layer | Responsibility |
| --- | --- |
| Interface | Next.js App Router static export, React, Tailwind CSS, and Recharts. The application runs in the browser. |
| Training engine | Pure TypeScript in `src/domain/` handles splits, exercise selection, time estimates, and progression advice. The same normalized input, evaluation date, rules, and catalog produce reproducible recommendations. |
| Catalog and storage | `src/data/` holds the bilingual exercise catalog and the IndexedDB repository. Revision checks reject stale writes across tabs. |
| Verification | Vitest covers rules and persistence. Playwright covers user flows in Chromium and WebKit. GitHub Actions runs type checks, unit tests, the static build, and Chromium tests on pushes and pull requests targeting `main`. |

Current progression advice uses working sets from the latest completed session for an exercise. Multi-session trend analysis, plateau detection, installable offline use, and account sync are roadmap items. For the project’s evolution, see the [original design and research notes](docs/adaptive-workout-design.md) and [milestone acceptance criteria](docs/phase-1-implementation.md) in Chinese, and the [bilingual repository review](docs/repository-review.md).

### Development and deployment

Use **Node.js 22 or newer** and npm. Clone the repository, then run these commands from its root.

```sh
npm ci
npm run dev
```

The development server runs at [localhost:3000](http://localhost:3000). Rebuild the static site after source changes before running end-to-end tests.

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium webkit
npm run test:e2e
```

Run `npm run preview` to serve `out/` at [127.0.0.1:4173](http://127.0.0.1:4173). Production uses `wrangler.jsonc` to deploy `out/` as Cloudflare Workers Static Assets. Changes to GitHub `main` trigger production builds. Check `Workers Builds: adaptive-workout` on the commit and verify the public app after deployment. [Collaboration and deployment notes (Chinese)](AGENTS.md)

### Feedback and media credits

When opening an issue, include reproducible steps, your browser, language, and equipment setup. Use sample data in place of personal workout logs, pain records, or backups. [GitHub Issues](https://github.com/back2era/adaptive-workout/issues) · [Contribution guide](CONTRIBUTING.md)

The project’s own code and documentation are licensed under MIT, with copyright attributed to `back2era`. Third-party material keeps its respective terms. [MIT license](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)

## Screenshots

截图来自当前应用。图中的训练记录由独立示例档案在应用内录入。 Screenshots show the current app with workouts logged in a disposable demo profile.

| 问卷与器械 · Setup and equipment | 训练计划 · Training plan |
| --- | --- |
| [![配置器械、分化和单次时长。Equipment, split, and session-length choices.](docs/screenshots/onboarding.jpg)](docs/screenshots/onboarding.jpg) | [![滚动分化、动作组次和目标 RIR。Rolling split with exercises, sets, reps, and target RIR.](docs/screenshots/plan.jpg)](docs/screenshots/plan.jpg) |

| 活动和历史 · Activity and history | 双语动作库 · Bilingual exercise library |
| --- | --- |
| [![每周训练次数、打卡热力图和训练历史。Weekly counts, activity heatmap, and workout history.](docs/screenshots/analytics.jpg)](docs/screenshots/analytics.jpg) | [![哑铃弯举的动作要领和两帧示范。Instructions and two demo frames for the dumbbell curl.](docs/screenshots/library.jpg)](docs/screenshots/library.jpg) |

### 移动端逐组记录 · Mobile set logging

[![英文深色模式下的训练记录页，包含组次输入和休息计时。Mobile set logging and the rest timer in English dark mode.](docs/screenshots/workout-mobile.jpg)](docs/screenshots/workout-mobile.jpg)
