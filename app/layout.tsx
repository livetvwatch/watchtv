import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from '@vercel/speed-insights/next';

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#111b3a",
};

export const metadata: Metadata = {
  title: "WatchTV | Live",
  description:
    "WatchTV with EPG guide, Multi-View, and Cinema Mode.",
  keywords: [
    "Star Jalsha",
    "Zee Bangla",
    "Tsports",
    "Sony TV",
    "Colors Bangla",
  ],
  authors: [{ name: "BDTV" }],
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: "/apple-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col bg-transparent text-gray-100">
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
