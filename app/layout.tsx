import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import Nav from "./components/Nav";

export const metadata: Metadata = {
  title: "Diamond HQ — Find a men's softball league near you",
  description: "Search men's softball leagues by zip code, or sign your league up.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen flex flex-col">
        <Suspense fallback={<div className="h-16 bg-navy" />}>
          <Nav />
        </Suspense>
        <main className="flex-1">{children}</main>
        <footer className="bg-navy text-chalk/60 text-sm text-center py-6">© Diamond HQ</footer>
      </body>
    </html>
  );
}
