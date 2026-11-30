import type { Metadata } from "next";
import { AppProvider } from "@/components/app-provider";
import { AppFrame } from "@/components/app-frame";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Adaptive Workout · 适应性训练", template: "%s · Adaptive Workout" },
  description: "根据目标、时间和器械制定你的抗阻训练计划。Train with a plan built around you.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN" suppressHydrationWarning><body><AppProvider><AppFrame>{children}</AppFrame></AppProvider></body></html>;
}
