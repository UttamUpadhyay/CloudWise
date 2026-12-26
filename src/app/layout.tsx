import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CloudWise | Intelligent Cloud Architecture & Cost Advisor",
  description:
    "ABES Cloud Hackathon 2026 — Service-model advisor, 5-option monthly cost comparison, and 24-hour auto-scaling simulator.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#060b19] font-sans text-slate-100 antialiased selection:bg-indigo-500/30 selection:text-indigo-200">
        {children}
      </body>
    </html>
  );
}
