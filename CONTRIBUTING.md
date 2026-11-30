# 贡献指南 / Contributing

[中文](#中文) · [English](#english)

## 中文

欢迎用简体中文或英文报告问题、提出建议或提交 PR。涉及排课规则、备份格式或部署流程的较大改动，先通过 Issue 讨论影响和验收标准。

### 报告问题

请提供复现步骤、预期结果、实际结果，以及浏览器、界面语言和器械配置。排课问题可加上目标、分化和单次时长。使用示例数据，避免附上个人训练日志、疼痛记录或备份文件。[GitHub Issues](https://github.com/back2era/adaptive-workout/issues)

### 提交改动

1. 从 `main` 创建分支，使用 Node.js 22 或更新版本运行 `npm ci`。开发页面由 `npm run dev` 启动。
2. 新增界面文案时同时提供中英文。改动排课逻辑时保持 `src/domain/` 独立于 UI 和存储，并补上相关回归用例。
3. 静态构建后运行浏览器测试。提交 PR 时说明问题、改动和实际测试结果，界面改动可以附示例档案的截图。

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e -- --project=chromium
```

GitHub Actions 会在以 `main` 为目标的 PR 和推送到 `main` 后运行上述检查。生产发布由 Cloudflare Workers Builds 处理。[协作与发布约定](AGENTS.md)

提交代码前阅读 [MIT 许可证](LICENSE)。添加动作示范图或其他媒体前记录文件来源和许可条款。[第三方素材说明](THIRD_PARTY_NOTICES.md)

## English

Bug reports, ideas, and pull requests are welcome in Simplified Chinese or English. For larger changes to planning rules, backup formats, or deployment, discuss the impact and acceptance criteria in an issue first.

### Report a problem

Include steps to reproduce, the expected and actual results, your browser, app language, and equipment setup. For planning issues, add the goal, split, and session length. Use sample data in place of private logs, pain records, or backups. [GitHub Issues](https://github.com/back2era/adaptive-workout/issues)

### Submit a change

1. Create a branch from `main`. Install dependencies with `npm ci` on Node.js 22 or newer and start the app with `npm run dev`.
2. Add UI strings in both languages. Keep planning logic in `src/domain/` independent of the UI and storage, with regression coverage for rule changes.
3. Rebuild the static site before browser tests. In the PR, describe the problem, the change, and the test results. Use a demo profile for screenshots of UI changes.

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e -- --project=chromium
```

GitHub Actions runs these checks for PRs targeting `main` and pushes to `main`. Cloudflare Workers Builds handles production deployment. [Collaboration and deployment notes](AGENTS.md)

Read the [MIT license](LICENSE) before contributing code. Record the source and terms for any exercise demos or other media you add. [Third-party notices](THIRD_PARTY_NOTICES.md)
