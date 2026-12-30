import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Toaster from "@/components/ui/Toaster";
import SmoothScroll from "@/components/layout/SmoothScroll";
import "./globals.css";
import { SavedMoviesProvider } from "@/context/SavedMoviesContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "CinPlex | Stream Movies & Entertainment",
    template: "%s | Cinema",
  },
  description:
    "Discover movies, explore trending entertainment and enjoy your personalized streaming experience with Cinema AI.",
  applicationName: "Cinema AI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="flex min-h-screen flex-col antialiased">
        <SmoothScroll />
        <SavedMoviesProvider>
          {children}
          <Toaster />
        </SavedMoviesProvider>
      </body>
    </html>
  );
}
