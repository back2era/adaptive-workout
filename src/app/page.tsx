"use client";

import Link from "next/link";
import { ArrowDownRight, ArrowRight, CalendarRange, ClipboardCheck, Dumbbell, ShieldCheck } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { ActivityRings } from "@/components/fitness-rings";

export default function LandingPage() {
  const { t, state } = useApp();
  const begin = state.activePlanId ? "/dashboard/" : "/onboarding/";
  const steps = [
    [ClipboardCheck, t("告诉我们你的情况", "Share your starting point"), t("选定目标，确认能训练的日期、器械和动作限制。", "Choose a goal and tell us when, where, and how you can train.")],
    [CalendarRange, t("拿到每周计划", "Get your weekly plan"), t("查看每天的动作、组数、休息时间和安排理由。", "See your exercises, sets, rest times, and the rationale for your week.")],
    [Dumbbell, t("训练时顺手记录", "Log as you train"), t("逐组保存重量、次数和余力，随时回看训练历史。", "Save each set and revisit your weights, reps, and training history.")],
  ] as const;

  return (
    <>
      <section className="home-hero site-width">
        <div className="hero-copy">
          <div className="eyebrow hero-tag">
            <span />
            {t("为你安排的抗阻训练", "PERSONALIZED STRENGTH TRAINING")}
          </div>
          <h1>
            {t("你的目标。", "Train on")}
            <br />
            <em>{t("你的训练计划。", "your terms.")}</em>
          </h1>
          <p>
            {t(
              "告诉我们你的目标、时间和器械，获得一份你能执行的每周计划。从第一次训练开始，记录每一组。",
              "Turn your goals, schedule, and equipment into a weekly strength plan. Then log every set, starting with your first session.",
            )}
          </p>
          <div className="hero-actions">
            <Link className="button primary" href={begin}>
              {state.activePlanId ? t("打开训练概览", "Open dashboard") : t("制定我的训练计划", "Build my plan")}
              <ArrowRight size={18} />
            </Link>
            <a className="button secondary" href="#how-it-works">
              {t("了解使用流程", "How it works")}
              <ArrowDownRight size={16} />
            </a>
          </div>
          <span className="hero-privacy">
            <ShieldCheck size={16} />
            {t("访客直接使用 · 训练记录保留在本机", "No account needed · Your logs stay on this device")}
          </span>
        </div>

        <div className="hero-showcase">
          <figure className="hero-photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/workout-hero.webp"
              alt={t("一位正在器械训练间歇休息的运动者", "An athlete resting between sets with a dumbbell")}
              fetchPriority="high"
            />
          </figure>
          <div className="hero-photo-overlay" aria-hidden="true">
            <div className="grid gap-1">
              <span className="text-[11px] font-bold tracking-wider uppercase text-[#a6ff00]">
                {t("今日训练节律", "TODAY'S RHYTHM")}
              </span>
              <strong className="text-base font-bold text-white">
                {t("全身训练 · 45 分钟", "Full Body · 45 min")}
              </strong>
              <span className="text-xs text-white/70">
                {t("逐组记录 · 组间倒计时 · 肌群均衡", "Set logger · Rest timer · Muscle balance")}
              </span>
            </div>
            <ActivityRings
              size={64}
              strokeWidth={6}
              rings={[
                { progress: 0.85, color: "#fa114f" },
                { progress: 0.7, color: "#a6ff00" },
                { progress: 0.9, color: "#00e5ff" },
              ]}
            />
          </div>
        </div>
      </section>

      <section className="home-steps site-width" id="how-it-works">
        <header>
          <span className="eyebrow">{t("使用流程", "HOW IT WORKS")}</span>
          <h2>{t("从计划到第一组", "From a plan to your first set")}</h2>
        </header>
        <div className="step-grid">
          {steps.map(([Icon, title, description]) => (
            <article key={title}>
              <span className="step-icon">
                <Icon size={22} />
              </span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="site-footer site-width">
        <span>Adaptive Workout</span>
        <Link href="/library/">
          {t("浏览动作库", "Explore the library")}
          <ArrowRight size={15} />
        </Link>
      </footer>
    </>
  );
}
