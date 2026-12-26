import MovieCard from "@/components/movies/MovieCard";
import type { Movie } from "@/lib/movies";
import { Film } from "lucide-react";

interface MovieGridProps {
  movies: Movie[];
  landscape?: boolean;
  emptyMessage?: string;
}

export default function MovieGrid({
  movies,
  landscape = false,
  emptyMessage = "No movies found.",
}: MovieGridProps) {
  if (movies.length === 0) {
    return (
      <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 text-center">
        <Film size={32} className="mb-3 text-slate-500" />

        <h3 className="text-base font-semibold text-white">Nothing to show</h3>

        <p className="mt-2 text-sm text-slate-400">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div
      className={
        landscape
          ? "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          : "grid grid-cols-2 gap-4 sm:grid-cols-3 md:gap-5 lg:grid-cols-4 xl:grid-cols-5"
      }
    >
      {movies.map((movie) => (
        <MovieCard key={movie.id} movie={movie} landscape={landscape} />
      ))}
    </div>
  );
}
