import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "VeriSent | Autonomous Onchain Market Intelligence Network",
  description: "Real-time Autonomous AI Multi-Agent Consensus and Onchain Oracle Network operating on Somnia EVM.",
  keywords: ["blockchain", "AI agents", "autonomous intelligence", "Somnia EVM", "oracles", "market sentiment"],
  authors: [{ name: "VeriSent Network" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-[#020617] text-slate-100 font-sans flex flex-col antialiased">
        {children}
      </body>
    </html>
  );
}
