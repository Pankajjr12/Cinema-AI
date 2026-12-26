"use client";

import type { Movie } from "@/lib/movies";
import TopMovieCard from "@/components/movies/TopMovieCard";
import MovieSkeleton from "@/components/movies/MovieSkeleton";
import ErrorMessage from "../ui/ErrorMessage";
import SectionHeading from "../ui/SectionHeading";

interface TopRatedSectionProps {
  movies: Movie[];
  loading: boolean;
  error?: string;
  onRetry?: () => void;
}

export default function TopRatedSection({
  movies,
  loading,
  error,
  onRetry,
}: TopRatedSectionProps) {
  const sortedMovies = [...movies]
    .sort((a, b) => Number(b.rating ?? 0) - Number(a.rating ?? 0))
    .slice(0, 10);

  return (
    <section className="relative isolate space-y-7 overflow-hidden">
      <div className="pointer-events-none absolute -right-40 top-0 -z-10 h-72 w-72 rounded-full bg-rose-500/[0.035] blur-[110px]" />

      <SectionHeading
        title="Top Rated"
        subtitle="The highest-rated movies worth watching."
        actionLabel="Explore all"
        actionHref="/movies"
      />

      {error ? (
        <ErrorMessage message={error} onRetry={onRetry} />
      ) : loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <MovieSkeleton key={index} landscape />
          ))}
        </div>
      ) : sortedMovies.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-400">
            No top-rated movies available right now.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sortedMovies.map((movie, index) => (
            <TopMovieCard key={movie.id} movie={movie} rank={index + 1} />
          ))}
        </div>
      )}
    </section>
  );
}
