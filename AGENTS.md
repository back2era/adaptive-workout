# AGENTS.md

本仓库是一个多 Agent 协同开发的项目（**Adaptive Workout**）。请所有接入本仓库的 Agent（Codex / Antigravity 等）在动手前先阅读下方的 **Git 协作规范** 与 **项目架构速览**。

---

## 一、Git 版本管理规则（必须遵守）

1. 每次开始较大的代码修改前，检查 Git 工作区状态（`git status`）。
2. 每完成一个独立功能或重要 Bug 修复，运行相关测试。
3. 测试通过后，创建一次 Git Commit，使用清晰的英文提交信息（如 `feat(planner): ...` / `fix(...): ...`）。
4. 不要未经允许自动 Push 到 GitHub。
5. 不要擅自执行 `git reset --hard`、强制推送或删除分支。
6. 将 `.env`、API Key、密钥文件、个人简历、面试录音和其他敏感数据排除在版本控制之外。
7. 每次任务结束时，明确汇报修改了哪些文件、运行了哪些测试及结果、以及最新 Commit ID。
8. 部署目标、验证命令、数据兼容性或长期产品约定发生变化时，在同一提交里更新本文件。交接时记录提交 ID、部署验证结果和待处理事项，方便下一个 Agent 接续。
9. 英文 `README.md` 是 GitHub 默认展示的项目说明，简体中文版位于 `README.zh-CN.md`。更新涉及两种语言的功能或命令时，同步维护两份说明。

### GitHub 与 Cloudflare 发布

- Git 远程仓库为 `origin`，发布分支为 `main`。[GitHub 仓库](https://github.com/back2era/adaptive-workout)
- 生产站点由 Cloudflare Workers 提供，Worker 名为 `adaptive-workout`。[生产站点](https://adaptive-workout.startnerding.workers.dev/)
- 部署配置在仓库根目录的 `wrangler.jsonc`。在根目录用 Node.js 22 或更新版本运行 `npm run build`，将生成的 `out/` 作为 Workers Static Assets 发布。构建产物由部署流程生成。
- Worker 已通过 Cloudflare Workers Builds 连接 GitHub，推送 `main` 会触发生产构建。获得本次推送和发布授权后，先完成相关测试与静态构建，再推送到 `origin/main`。在 GitHub 提交的 `Workers Builds: adaptive-workout` 检查或 Cloudflare 控制台的构建记录中查看结果。[Cloudflare Workers 构建与发布](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)
- `.github/workflows/ci.yml` 在推送到 `main` 或 PR 目标为 `main` 时运行类型检查、单测、静态构建与 Chromium 测试。GitHub Actions 和 Cloudflare 部署各自独立，发布交接需分别记录结果。
- 自动构建不可用时，可在已认证的正确 Cloudflare 账户下，从仓库根目录运行 `npx wrangler deploy --config wrangler.jsonc` 手动发布。分别确认 GitHub 提交、部署结果和生产页面的实际效果，再报告发布结果。

---

## 二、技术栈与构建 / 测试命令

- **框架**：Next.js `16.x`（`output: "export"`, `trailingSlash: true`，静态导出至 `out/`）、React `19`、TypeScript `5.9`（严格模式）、Tailwind CSS v4 + 自定义 Apple Fitness 双主题（`globals.css`）、`lucide-react`、`recharts`。
- **本地开发与验证命令**：
  - 类型检查：`npm run typecheck`（`tsc --noEmit`）
  - 单元测试：`npm test`（`vitest run`，含 `fake-indexeddb`）
  - 静态构建：`npm run build`（生成 `out/`；**修改源码后跑 E2E 前必须先重新 build**）
  - 本地预览：`npm run preview`（`node scripts/serve.mjs`，将 `out/` 托管在 `http://127.0.0.1:4173`）
  - 端到端测试（PowerShell 需指定本地浏览器缓存路径）：
    - 快速回归（Chromium，约 9s）：
      `$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD\work\playwright-browsers"; npx playwright test --project=chromium`
    - 全量浏览器（Chromium + WebKit，`workers: 1`，约 5 分钟）：
      `$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD\work\playwright-browsers"; npm run test:e2e`

---

## 三、核心目录与模块职责

```text
src/
├── app/                     # 8 个静态路由页面（全部 Client-rendered）
│   ├── page.tsx             # 落地页（封面视觉 + 核心入口）
│   ├── onboarding/page.tsx  # 3 步快速定制向导（目标与安全确认、场地与分化、优先肌群）
│   ├── dashboard/page.tsx   # 训练概览（Fitness 三环、今日循环训练、人体肌群热力图）
│   ├── plan/page.tsx        # 分化循环课表（支持随时切换 2/3/4/5 分化与单次时长）
│   ├── workout/page.tsx     # 实时跟练记录（热身/正式组、RIR/疲劳度、组间倒计时、疼痛熔断、一键替换）
│   ├── analytics/page.tsx   # 容量趋势与周统计图表（recharts）
│   ├── library/page.tsx     # 双语动作库检索与器械/肌群筛选
│   └── settings/page.tsx    # 语言（zh/en）、主题（system/light/dark）与危险清空确认
├── components/              # UI 组件与全局状态容器
│   ├── app-provider.tsx     # 全局 AppState Context、BroadcastChannel 多标签同步与安全锁
│   ├── app-frame.tsx        # 导航壳层与布局
│   ├── onboarding.tsx       # 极简 3 步录入表单与安全筛查拦截
│   ├── plan-view.tsx        # 分化日课表卡片、杠铃配重提示、进阶建议徽章、一键替换展开面板
│   ├── workout-screen.tsx   # 跟练会话状态机与防并发覆写保存
│   ├── workout-set-form.tsx # 单组重量/次数/RIR/疲劳输入
│   ├── body-map.tsx         # 可交互前后视角肌群分布 SVG 图
│   └── fitness-rings.tsx    # Apple Fitness 风格训练三环
├── domain/                  # 纯 TypeScript 领域层（严禁在此层引入浏览器 DOM/存储副作用）
│   ├── blueprints.ts        # 2/3/4/5 分化权威固定主模板 + 有序器械替换链（CHAIN_*）+ importance 权重
│   ├── planner.ts           # 排课主入口 generatePlan（支持 Blueprint 循环引擎与 Legacy 周排期回退）
│   ├── progression.ts       # 双进阶算法 getProgressionAdvice 与杠铃片配重 calculateBarbellPlates
│   ├── rules.ts             # 默认规则参数 defaultRules（时长估算、RIR、次数区间、休息秒数、负荷档位）
│   ├── labels.ts            # 中英双语静态文案字典（goal/experience/split/equipment/muscle/dayKind/warmupCues）
│   ├── calendar.ts          # 本地日期与星期工具（避免 UTC 偏移问题）
│   └── types.ts             # 全量领域模型（TrainingProfile, Exercise, PlanDraft, AppState 等）
└── data/
    ├── catalog.ts           # 57 个中英双语动作库（动作要领、注意事项、器械清单、关节区域、同模式替身）
    └── repository.ts        # IndexedDB 单文档持久化（revision 乐观锁 ConflictError + schemaVersion=1）

tests/                       # Vitest 单元测试（catalog / planner / progression / repository）
e2e/                         # Playwright 端到端测试（site.spec.ts + workout.spec.ts + helpers.ts）
scripts/serve.mjs            # `out/` 静态服务器（Playwright webServer 依赖）
```

---

## 四、关键架构约定与非显式边界（必读）

1. **双引擎排课约定（`src/domain/blueprints.ts` + `src/domain/planner.ts`）**：
   - **现代滚动分化路径**：`auto` / `twoSplit` / `threeSplit` / `fourSplit` / `fiveSplit` 均由 `resolveSmartSplit` 路由到 `buildSplitCycle`，读取 `getSplitBlueprint(split, includeCore)`。
     - 每个训练日按生物力学顺序定义固定槽位，并通过 `chain: readonly string[]` 按确定性优先级降级匹配用户当前器械与难度上限（例如胸日平板推与上斜推严格分槽，避免重复平板动作，`哑铃平板卧推` 会留作 `barbell-bench-press` 的「一键替换」首选项）。
     - 当 `minutes` 较短（如 `30` / `45` 分钟）时，先按 `slot.importance` 降序挑出保底动作，再按 `compound` 先于 `isolation` 排序展示；仅当用户显式将 `'core'` 加入 `priorityMuscles` 时才插入核心槽位。
   - **Legacy 兼容路径**：当 `splitPreference` 为 `full` / `upperLower` / `ppl` 或 `experience === undefined` 时走 `buildWeek` / `selectCore` / `chooseDays`，保留此路径以维持旧版按周排期的单元测试兼容性（见 `tests/planner.test.ts`）。
   - 修改 `blueprints.ts` 或 `catalog.ts` 中的动作 ID 时，务必同步运行 `npm test`——`tests/progression.test.ts` 会校验所有 Blueprint 中引用的动作 ID 都在 `catalog.exercises` 中存在。

2. **进阶算法与配重（`src/domain/progression.ts`）**：
   - `getProgressionAdvice` 仅统计已完成会话（`status === 'completed'`）且排除热身组（`!isWarmup`）：连续达到顶区次数且保持至少目标最低 `RIR` 时推荐加重（`perHand` +`1000g`，其余 +`2500g`）；最高疲劳度 `>= 5` 且低于次数下限时建议 `0.9x` 减载。
   - `calculateBarbellPlates` 基于标准 `20_000g`（20 kg）空杆与 `[20, 15, 10, 5, 2.5, 1.25] kg` 单边杠铃片拆解。

3. **安全拦截与多标签一致性（`app-provider.tsx` + `repository.ts`）**：
   - 任何写入均需经过 `revision` 递增校验，并发标签页冲突抛出 `ConflictError` 并通过 `BroadcastChannel` 通知刷新；不能用覆盖写绕过冲突检测。
   - 年龄未满 18 / 超过 64、安全筛查未通过、或跟练中触发疼痛中止（`painPaused` + `localStorage` `adaptive-workout-pending-safety` 锁）必须持续拦截旧计划启动，直到用户重新完成筛查。
   - 问卷已隐藏关节保护选择以简化流程。已保存的 `excludedRegions` 继续参与筛选，复用旧资料时保留该字段。

4. **多 Agent 协同注意事项**：
   - 严禁在 `src/domain/` 中读取 `window` / `localStorage` / `indexedDB`。
   - 新增文案必须同时提供 `zh` 与 `en`。
   - 排除 `work/`、`out/`、`.next/`、调试截图和临时脚本。README 的正式插图放在 `docs/screenshots/`，使用示例资料。测试通过后提交相关文件。
   - 项目自有代码与文档的 MIT 许可署名为 `back2era`。新增第三方素材时，在 `THIRD_PARTY_NOTICES.md` 记录来源和许可。
