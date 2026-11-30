"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, CalendarDays, ChartNoAxesColumnIncreasing, Dumbbell, Languages, LayoutGrid, Moon, Settings, Sun } from "lucide-react";
import type { ReactNode } from "react";
import { useApp } from "./app-provider";
import { BrandRingsLogo } from "./fitness-rings";

const destinations = [
  { link: "/dashboard/", zh: "概览", en: "Overview", Icon: LayoutGrid },
  { link: "/plan/", zh: "计划", en: "Plan", Icon: CalendarDays },
  { link: "/workout/", zh: "记录", en: "Train", Icon: Dumbbell },
  { link: "/analytics/", zh: "历史", en: "History", Icon: ChartNoAxesColumnIncreasing },
  { link: "/library/", zh: "动作库", en: "Library", Icon: BookOpen },
  { link: "/settings/", zh: "设置", en: "Settings", Icon: Settings },
];

export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="Adaptive Workout">
      <span className="brand-mark" aria-hidden="true">
        <BrandRingsLogo size={22} />
      </span>
      <span>
        Adaptive<span className="brand-secondary">Workout</span>
      </span>
    </Link>
  );
}

export function AppFrame({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { state, t, error, ready, pending, mutate, refresh } = useApp();
  const landing = path === "/";
  const onboarding = path.startsWith("/onboarding");
  const simple = landing || onboarding;
  const nextTheme = state.theme === "dark" ? "light" : "dark";

  return (
    <div className={simple ? "site-frame" : "workspace"}>
      <a className="skip-link" href="#main">
        {t("跳到主要内容", "Skip to main content")}
      </a>
      <header className={simple ? "site-header" : "app-header"}>
        <div className="header-inner">
          <Brand />
          {simple && (
            <nav className="landing-nav" aria-label={t("首页导航", "Home navigation")}>
              <Link href="/library/">{t("动作库", "Exercise library")}</Link>
              <Link href="/dashboard/">{t("训练概览", "Dashboard")}</Link>
            </nav>
          )}
          <div className="header-tools">
            {landing && (
              <Link className="button secondary compact header-start" href="/onboarding/">
                {t("开始使用", "Get started")}
              </Link>
            )}
            <button
              className="button secondary compact"
              type="button"
              disabled={!ready || pending}
              onClick={() => void mutate(current => ({ ...current, theme: nextTheme }))}
              aria-label={state.theme === "dark" ? t("切换至浅色模式", "Switch to light mode") : t("切换至深色模式", "Switch to dark mode")}
              title={state.theme === "dark" ? t("浅色", "Light") : t("深色", "Dark")}
            >
              {state.theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <button
              className="button quiet compact locale-control"
              type="button"
              disabled={!ready || pending}
              onClick={() => void mutate(current => ({ ...current, locale: current.locale === "zh" ? "en" : "zh" }))}
              aria-label={t("切换至英文", "Switch to Chinese")}
            >
              <Languages size={16} />
              <span>{state.locale === "zh" ? "EN" : "中文"}</span>
            </button>
          </div>
        </div>
      </header>
      {!simple && (
        <nav className="app-navigation" aria-label={t("训练导航", "Training navigation")}>
          {destinations.map(({ link, zh, en, Icon }) => {
            const selected = path.replace(/\/$/, "") === link.replace(/\/$/, "");
            return (
              <Link aria-current={selected ? "page" : undefined} key={link} href={link}>
                <Icon size={19} strokeWidth={selected ? 2.3 : 1.9} />
                <span>{t(zh, en)}</span>
              </Link>
            );
          })}
        </nav>
      )}
      <main id="main" className={simple ? "site-main" : "app-main"} tabIndex={-1}>
        {error && (
          <div className="alert global-alert" role="alert">
            <span>
              {error === "conflict"
                ? t("本机数据已在另一个标签页更新。重新载入后可继续。", "Your data changed in another tab. Reload it to continue.")
                : t("暂时无法访问本机存储。请重试，当前页的输入会保留。", "Local storage is unavailable. Retry to keep working with your inputs.")}
            </span>
            <button className="button secondary compact" type="button" onClick={() => void refresh()}>
              {t("重新载入数据", "Reload data")}
            </button>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
