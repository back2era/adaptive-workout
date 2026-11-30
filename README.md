# Adaptive Workout

**Plan strength workouts around your goals, equipment, and time.** Log each set and review your progress. Reproducible rules build your plan, and your records stay in your browser.

[Live app](https://adaptive-workout.startnerding.workers.dev/) · [简体中文](README.zh-CN.md) · [Screenshots](#screenshots)

![Dashboard showing the next session, logged sets, and muscle coverage.](docs/screenshots/dashboard.jpg)

Adaptive Workout is for adults aged 18–64 who are ready for general resistance training. Use it at home or in the gym, follow a rolling split, and see what you actually trained. The interface defaults to Simplified Chinese and supports English, light mode, dark mode, and the system theme.

## How it works

| Step | What you can do |
| --- | --- |
| [Build a plan](https://adaptive-workout.startnerding.workers.dev/onboarding/) | Choose a muscle-building, strength, fat-loss, or general fitness goal. Enter your experience, readiness, available equipment, session length, split, and optional priority muscles. |
| [Review your schedule](https://adaptive-workout.startnerding.workers.dev/plan/) | Follow a rolling two-, three-, four-, or five-session split. See exercises, sets, rep ranges, rest periods, reps in reserve (RIR), and compatible substitutions. |
| [Log a session](https://adaptive-workout.startnerding.workers.dev/workout/) | Record load, reps, and warm-up or working sets. Optionally add RIR, fatigue, and notes. Confirmed sets autosave so you can resume after a refresh. Where history is available, the plan and workout views can suggest load or rep changes. |
| [Review activity](https://adaptive-workout.startnerding.workers.dev/analytics/) | See completed workouts over eight weeks, a 12-week activity heatmap, and individual set records. Charts are based on saved workouts. |
| [Browse exercises](https://adaptive-workout.startnerding.workers.dev/library/) | Search 57 exercises in either language or filter by muscle group and equipment. Open an exercise for instructions, cues, and a two-frame demo. |

If new or worsening pain occurs during a session, the stop action keeps the recorded sets. The workout screen prompts you to complete the readiness check again before starting another session.

## Data and backups

Your profile, plans, and workout logs live in IndexedDB for the current browser and site. Use [Settings](https://adaptive-workout.startnerding.workers.dev/settings/) to move a JSON backup to a different browser, device, or site address. Importing replaces the current workspace. Export a backup first if you want to keep your existing records. Backups may contain personal details such as workout notes. Clearing site data removes the records stored in that browser.

## Architecture

| Layer | Responsibility |
| --- | --- |
| Interface | Next.js App Router static export, React, Tailwind CSS, and Recharts. The application runs in the browser. |
| Training engine | Pure TypeScript in `src/domain/` handles splits, exercise selection, time estimates, and progression advice. The same normalized input, evaluation date, rules, and catalog produce reproducible recommendations. |
| Catalog and storage | `src/data/` holds the bilingual exercise catalog and the IndexedDB repository. Revision checks reject stale writes across tabs. |
| Verification | Vitest covers rules and persistence. Playwright covers user flows in Chromium and WebKit. GitHub Actions runs type checks, unit tests, the static build, and Chromium tests on pushes and pull requests targeting `main`. |

Current progression advice uses working sets from the latest completed session for an exercise. Multi-session trend analysis, plateau detection, installable offline use, and account sync are roadmap items. For the project’s evolution, see the [original design and research notes](docs/adaptive-workout-design.md) and [milestone acceptance criteria](docs/phase-1-implementation.md) in Chinese, and the [bilingual repository review](docs/repository-review.md).

## Development and deployment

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

## Feedback and media credits

When opening an issue, include reproducible steps, your browser, language, and equipment setup. Use sample data in place of personal workout logs, pain records, or backups. [GitHub Issues](https://github.com/back2era/adaptive-workout/issues) · [Contribution guide](CONTRIBUTING.md)

The project’s own code and documentation are licensed under MIT, with copyright attributed to `back2era`. Third-party material keeps its respective terms. [MIT license](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)

## Screenshots

Screenshots show the current app with workouts logged in a disposable demo profile.

| Setup and equipment | Training plan |
| --- | --- |
| [![Equipment, split, and session-length choices.](docs/screenshots/onboarding.jpg)](docs/screenshots/onboarding.jpg) | [![Rolling split with exercises, sets, reps, and target RIR.](docs/screenshots/plan.jpg)](docs/screenshots/plan.jpg) |

| Activity and history | Exercise library |
| --- | --- |
| [![Weekly counts, activity heatmap, and workout history.](docs/screenshots/analytics.jpg)](docs/screenshots/analytics.jpg) | [![Instructions and two demo frames for the dumbbell curl.](docs/screenshots/library.jpg)](docs/screenshots/library.jpg) |

### Mobile set logging

<a href="docs/screenshots/workout-mobile.jpg"><img src="docs/screenshots/workout-mobile.jpg" width="360" alt="An iPhone-sized workout screen showing weight, reps, and the Save set button."></a>
