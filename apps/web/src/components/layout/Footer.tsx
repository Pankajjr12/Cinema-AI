import Link from "next/link";
import { Clapperboard, ArrowUp, ChevronRight } from "lucide-react";

interface FooterProps {
  year?: number;
}

const exploreLinks = [
  { label: "Home", href: "/" },
  { label: "Discover Movies", href: "/movies" },
  { label: "Trending", href: "/movies?sort=trending" },
  { label: "Watchlist", href: "/watchlist" },
];

const discoverLinks = [
  "Featured Movies",
  "Top Rated",
  "Movie Collections",
  "CINPLEX Experience",
];

export default function Footer({ year = 2026 }: FooterProps) {
  return (
    <footer className="relative mt-12 overflow-hidden border-t border-white/[0.07] bg-[#080d18] sm:mt-16">
      {/* Background effects */}
      <div className="pointer-events-none absolute -left-40 top-0 h-64 w-64 rounded-full bg-rose-500/[0.04] blur-[110px]" />
      <div className="pointer-events-none absolute -right-40 bottom-0 h-64 w-64 rounded-full bg-violet-500/[0.04] blur-[110px]" />

      <div className="relative mx-auto max-w-7xl px-5 py-9 sm:px-8 sm:py-12 lg:px-12 lg:py-14">
        {/* Main footer */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-9 sm:gap-x-10 sm:gap-y-10 md:grid-cols-4">
          {/* Brand */}
          <div className="col-span-2 md:col-span-2">
            <Link
              href="/"
              className="group inline-flex items-center gap-2.5 sm:gap-3"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-300/20 bg-gradient-to-br from-rose-500/20 to-violet-500/20 text-rose-200 transition duration-300 group-hover:scale-105 sm:h-11 sm:w-11">
                <Clapperboard size={21} />
              </span>

              <span className="text-xl font-black tracking-[0.12em] text-white sm:text-2xl">
                CIN<span className="text-rose-400">PLEX</span>
              </span>
            </Link>

            <p className="mt-3 max-w-sm text-xs leading-6 text-slate-400 sm:mt-5 sm:text-sm sm:leading-7">
              Your destination for discovering unforgettable movies, exploring
              trending stories, and creating your own cinematic watchlist.
            </p>

            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.03] px-3 py-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.7)]" />
              <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Your world of cinema
              </span>
            </div>
          </div>

          {/* Explore */}
          <div>
            <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-white sm:text-xs">
              Explore
            </h3>

            <ul className="mt-3 space-y-3 sm:mt-5 sm:space-y-4">
              {exploreLinks.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="group inline-flex items-center gap-1 text-xs text-slate-400 transition-colors duration-200 hover:text-rose-300 sm:text-sm"
                  >
                    {item.label}
                    <ChevronRight
                      size={12}
                      className="opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Discover */}
          <div>
            <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-white sm:text-xs">
              Discover
            </h3>

            <ul className="mt-3 space-y-3 sm:mt-5 sm:space-y-4">
              {discoverLinks.map((item) => (
                <li key={item}>
                  <span className="text-xs text-slate-400 transition-colors duration-200 hover:text-rose-300 sm:text-sm">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-9 flex flex-col gap-4 border-t border-white/[0.07] pt-5 sm:mt-12 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:pt-6">
          <p className="text-center text-[10px] text-slate-500 sm:text-left sm:text-xs">
            © {year} CINPLEX. All rights reserved.
          </p>

          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="group mx-auto inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.035] px-3.5 py-2 text-[10px] font-semibold text-slate-400 transition duration-300 hover:border-rose-400/30 hover:bg-rose-400/10 hover:text-rose-300 sm:mx-0 sm:px-4 sm:py-2.5 sm:text-xs"
          >
            Back to top
            <ArrowUp
              size={13}
              className="transition-transform duration-300 group-hover:-translate-y-1"
            />
          </button>
        </div>
      </div>
    </footer>
  );
}
