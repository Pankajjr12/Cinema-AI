import Link from "next/link";
import { Film, Star } from "lucide-react";
import type { Movie } from "@/lib/movies";

interface TopMovieCardProps {
  movie: Movie;
  rank: number;
}

export default function TopMovieCard({ movie, rank }: TopMovieCardProps) {
  const rating = Number(movie.rating ?? 0);

  return (
    <Link
      href={`/movies/${movie.id}`}
      className="group relative flex min-w-0 items-center gap-3 overflow-hidden rounded-2xl border border-white/[0.06] bg-[#101827]/80 p-3 transition duration-300 hover:-translate-y-1 hover:border-rose-400/30 hover:bg-[#151e30]"
    >
      <div className="relative h-24 w-[72px] shrink-0 overflow-hidden rounded-xl border border-white/[0.07] bg-[#111827]">
        {movie.posterUrl ? (
          <img
            src={movie.posterUrl}
            alt={`${movie.title} poster`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Film size={24} className="text-slate-500" />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="mt-2 line-clamp-2 text-sm font-bold text-white transition group-hover:text-rose-200 sm:text-base">
          {movie.title}
        </h3>

        {movie.genre && (
          <p className="mt-1 truncate text-xs text-slate-400">
            {movie.genre}
          </p>
        )}

        {rating > 0 && (
          <div className="mt-2 flex items-center gap-1 text-xs font-semibold text-amber-300">
            <Star size={13} fill="currentColor" />
            {rating.toFixed(1)}
          </div>
        )}
      </div>

      <div className="pointer-events-none absolute -right-3 -top-5 text-7xl font-black text-rose-500/[0.12] transition-colors duration-300 group-hover:text-rose-700/[0.35]">
        {rank}
      </div>
    </Link>
  );
}