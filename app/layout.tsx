import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import Nav from "./components/Nav";
import Footer from "./components/Footer";
import SmoothScroll from "./components/SmoothScroll";
import Intro from "./components/Intro";

export const metadata: Metadata = {
  title: "Diamond HQ: find men's softball leagues, tournaments and pickup games",
  description: "Search softball leagues by zip code or name, join with your player profile, and keep your stats in one place.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <SmoothScroll />
        <Intro />
        <Suspense fallback={null}><Nav /></Suspense>
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
