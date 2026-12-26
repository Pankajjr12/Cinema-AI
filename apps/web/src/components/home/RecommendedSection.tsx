"use client";

import type { Movie } from "@/lib/movies";
import MovieGrid from "@/components/movies/MovieGrid";
import MovieSkeleton from "@/components/movies/MovieSkeleton";
import ErrorMessage from "../ui/ErrorMessage";
import SectionHeading from "../ui/SectionHeading";

interface RecommendedSectionProps {
  movies: Movie[];
  loading: boolean;
  error?: string;
  onRetry?: () => void;
}

export default function RecommendedSection({
  movies,
  loading,
  error,
  onRetry,
}: RecommendedSectionProps) {
  return (
    <section className="relative isolate space-y-7 overflow-hidden">
      <div className="pointer-events-none absolute -left-40 top-0 -z-10 h-72 w-72 rounded-full bg-violet-500/[0.035] blur-[110px]" />

      <SectionHeading
        title="Recommended For You"
        subtitle="Discover more movies selected for your next movie night."
        actionLabel="Explore all"
        actionHref="/movies"
      />

      {error ? (
        <ErrorMessage message={error} onRetry={onRetry} />
      ) : loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <MovieSkeleton key={index} />
          ))}
        </div>
      ) : movies.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-400">
            No recommended movies available right now.
          </p>
        </div>
      ) : (
        <MovieGrid movies={movies.slice(0, 10)} />
      )}
    </section>
  );
}