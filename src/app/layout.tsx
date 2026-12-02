import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import { publicThemeScript } from "@/lib/public-theme";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "NXTEVNT",
    template: "%s · NXTEVNT",
  },
  description: "Plan memorable events in one thoughtful workspace.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth" className={`${dmSans.variable} h-full antialiased`}>
      <head>
        <script id="public-theme" dangerouslySetInnerHTML={{ __html: publicThemeScript }} />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
