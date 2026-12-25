import type { Metadata } from "next";
import "./muse.css";
import "./api-settings.css";
export const metadata: Metadata = {
    title: "幕思 MUSE · AI 影像创作画布",
    description: "从一个灵感，到一支短片。连接模型，自由编排，控制每一次生成。",
    icons: {
        icon: "/muse-icon.svg",
        shortcut: "/muse-icon.svg",
    },
};
export default function RootLayout({ children, }: Readonly<{
    children: React.ReactNode;
}>) {
    return (<html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>);
}
