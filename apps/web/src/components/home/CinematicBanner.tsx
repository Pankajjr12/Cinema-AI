import Link from "next/link";
import {
  ArrowRight,
  Sparkles,
  Play,
  Clapperboard,
} from "lucide-react";

export default function CinematicBanner() {
  return (
    <section className="relative isolate overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#101827] px-6 py-12 shadow-2xl shadow-black/20 sm:px-10 sm:py-16 lg:px-14">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br from-rose-500/[0.09] via-transparent to-violet-500/[0.08]" />

      <div className="pointer-events-none absolute -right-20 -top-32 -z-10 h-80 w-80 animate-pulse rounded-full bg-rose-500/[0.08] blur-[100px]" />

      <div className="pointer-events-none absolute -bottom-40 -left-20 -z-10 h-80 w-80 rounded-full bg-violet-500/[0.08] blur-[110px]" />

      <div className="relative grid items-center gap-10 lg:grid-cols-[1fr_auto]">
        <div className="max-w-2xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-rose-300/20 bg-rose-400/[0.08] px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-rose-200">
            <Sparkles size={13} />
            The CINPLEX experience
          </div>

          <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-[2.8rem]">
            Every movie.
            <span className="block bg-gradient-to-r from-rose-300 via-pink-400 to-violet-300 bg-clip-text text-transparent">
              A new experience.
            </span>
          </h2>

          <p className="mt-5 max-w-xl text-[13px] leading-7 text-slate-400 sm:text-sm">
            Discover captivating stories, explore trending titles, and build
            your own cinematic watchlist. Your next favourite movie is waiting.
          </p>

          <Link
            href="/movies"
            className="group mt-8 inline-flex items-center gap-3 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 px-6 py-3.5 text-[13px] font-semibold text-white shadow-lg shadow-rose-950/30 transition duration-300 hover:-translate-y-1 hover:shadow-rose-900/40 sm:text-sm"
          >
            <Play size={16} fill="currentColor" />
            Explore Movies
            <ArrowRight
              size={16}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </Link>
        </div>

        <div className="relative hidden h-44 w-44 items-center justify-center lg:flex">
          <div className="absolute inset-0 animate-[spin_24s_linear_infinite] rounded-full border border-dashed border-rose-300/20" />

          <div className="absolute inset-4 rounded-full border border-white/[0.08] bg-white/[0.025] backdrop-blur-xl" />

          <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl border border-rose-300/20 bg-gradient-to-br from-rose-500/20 to-violet-500/20 text-rose-200 shadow-2xl shadow-rose-950/30 transition duration-500 hover:scale-110 hover:rotate-6">
            <Clapperboard size={43} strokeWidth={1.3} />
          </div>
        </div>
      </div>
    </section>
  );
}