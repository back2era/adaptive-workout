# Adaptive Workout

面向一般抗阻训练的本地优先 Web 应用。选择目标、可训练时间、器械和动作限制，生成一周计划。训练时逐组记录，并查看真实训练历史。默认简体中文，也可在设置中切换到英文。

## 本地运行

需要 Node.js 22 或更新版本。

```sh
npm ci
npm run dev
```

开发页面默认在 `http://localhost:3000`。同一个浏览器、同一来源下可继续使用访客数据。清除浏览器站点数据、使用无痕模式或更换浏览器可能影响历史保留。

## 测试与静态预览

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium webkit
npm run test:e2e
npm run preview
```

静态产物写入 `out/`。预览默认在 `http://127.0.0.1:4173`，与开发页面使用独立的浏览器存储。Playwright 自动启动这一预览服务。

训练引擎与界面、持久化独立，首版保留浏览器本地数据。设计与运动科学依据见 [设计方案](docs/adaptive-workout-design.md)，阶段验收见 [实施与验收](docs/phase-1-implementation.md)。
