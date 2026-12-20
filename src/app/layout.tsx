import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Frameflow — AI-powered project & UI review management",
    template: "%s · Frameflow",
  },
  description:
    "Frameflow helps web and UI agencies manage clients, projects, tasks and design review feedback — with an AI assistant grounded in your real project data.",
  openGraph: {
    title: "Frameflow — AI-powered project & UI review management",
    description:
      "One workspace for agency delivery: projects, tasks, UI reviews and an AI assistant grounded in your data.",
    type: "website",
    siteName: "Frameflow",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <body className="font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
