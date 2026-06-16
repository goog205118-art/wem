import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Walmart Workbench",
  description: "Inventory and operations workbench for Walmart marketplace tasks."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
