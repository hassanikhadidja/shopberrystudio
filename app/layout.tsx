import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-fraunces",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Berry Studio – Creative Marketplace",
  description:
    "Inspiration at your fingertips. Printables, gifts, and creative finds from Berry Studio.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable} h-full`}>
      <head>
        <link rel="stylesheet" href="/berry.css?v=cartbadge" />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
