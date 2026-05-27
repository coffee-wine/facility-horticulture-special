import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "设施园艺学 - 课程特色功能",
  description: "《设施园艺学》实践训练与学习诊断智能体第一版",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
