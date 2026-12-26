"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import type { Movie } from "@/lib/movies";
import { getMovies } from "@/lib/movies";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

import HeroSection from "@/components/home/HeroSection";
import TrendingSection from "@/components/home/TrendingSection";
import TopRatedSection from "@/components/home/TopRatedSection";
import RecommendedSection from "@/components/home/RecommendedSection";
import CinematicBanner from "@/components/home/CinematicBanner";

import SearchBar from "@/components/search/SearchBar";
import SearchFilters, {
  type MovieSortOption,
} from "@/components/search/SearchFilters";

import MovieGrid from "@/components/movies/MovieGrid";
import ErrorMessage from "@/components/ui/ErrorMessage";

type CinematicMovie = Movie & {
  backdropUrl?: string;
  releaseYear?: number;
};

export default function HomePage() {
  const [movies, setMovies] = useState<CinematicMovie[]>([]);
  const [activeMovie, setActiveMovie] = useState<CinematicMovie | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [selectedGenre, setSelectedGenre] = useState("");
  const [releaseYear, setReleaseYear] = useState("");
  const [minRating, setMinRating] = useState("");
  const [sortBy, setSortBy] = useState<MovieSortOption>("newest");

  const [currentYear, setCurrentYear] = useState<number | null>(null);

  const fetchMovies = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getMovies(1, 100);
      const movieList = response.movies ?? [];

      const cinematicMovies = movieList.map((movie) => ({
        ...movie,
        releaseYear: movie.releaseDate
          ? new Date(movie.releaseDate).getFullYear()
          : undefined,
      }));

      setMovies(cinematicMovies);

      setActiveMovie((current) => {
        if (current) {
          const updatedMovie = cinematicMovies.find(
            (movie) => movie.id === current.id
          );

          if (updatedMovie) {
            return updatedMovie;
          }
        }

        return (
          [...cinematicMovies].sort(
            (a, b) => Number(b.rating ?? 0) - Number(a.rating ?? 0)
          )[0] ?? null
        );
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load movies. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setCurrentYear(new Date().getFullYear());
    void fetchMovies();
  }, [fetchMovies]);

  const genres = useMemo(() => {
    const allGenres = movies.flatMap((movie) =>
      (movie.genre ?? "")
        .split(",")
        .map((genre) => genre.trim())
        .filter(Boolean)
    );

    return [...new Set(allGenres)].sort((a, b) => a.localeCompare(b));
  }, [movies]);

  const years = useMemo(() => {
    const allYears = movies
      .map((movie) => movie.releaseYear)
      .filter((year): year is number => Boolean(year));

    return [...new Set(allYears)].sort((a, b) => b - a);
  }, [movies]);

  const filteredMovies = useMemo(() => {
    let result = [...movies];

    const searchTerm = search.trim().toLowerCase();

    if (searchTerm) {
      result = result.filter((movie) => {
        const title = movie.title.toLowerCase();
        const genre = (movie.genre ?? "").toLowerCase();
        const description = (movie.description ?? "").toLowerCase();

        return (
          title.includes(searchTerm) ||
          genre.includes(searchTerm) ||
          description.includes(searchTerm)
        );
      });
    }

    if (selectedGenre) {
      result = result.filter((movie) =>
        (movie.genre ?? "")
          .split(",")
          .map((genre) => genre.trim().toLowerCase())
          .includes(selectedGenre.toLowerCase())
      );
    }

    if (releaseYear) {
      result = result.filter(
        (movie) => String(movie.releaseYear) === releaseYear
      );
    }

    if (minRating) {
      result = result.filter(
        (movie) => Number(movie.rating ?? 0) >= Number(minRating)
      );
    }

    switch (sortBy) {
      case "newest":
        result.sort((a, b) => (b.releaseYear ?? 0) - (a.releaseYear ?? 0));
        break;

      case "oldest":
        result.sort((a, b) => (a.releaseYear ?? 0) - (b.releaseYear ?? 0));
        break;

      case "rating":
        result.sort((a, b) => Number(b.rating ?? 0) - Number(a.rating ?? 0));
        break;

      case "az":
        result.sort((a, b) => a.title.localeCompare(b.title));
        break;
    }

    return result;
  }, [movies, search, selectedGenre, releaseYear, minRating, sortBy]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    Boolean(selectedGenre) ||
    Boolean(releaseYear) ||
    Boolean(minRating) ||
    sortBy !== "newest";

  const clearFilters = () => {
    setSearch("");
    setSelectedGenre("");
    setReleaseYear("");
    setMinRating("");
    setSortBy("newest");
  };

  const trendingMovies = useMemo(
    () =>
      [...movies]
        .sort((a, b) => Number(b.views ?? 0) - Number(a.views ?? 0))
        .slice(0, 12),
    [movies]
  );

  const topRatedMovies = useMemo(
    () =>
      [...movies]
        .sort((a, b) => Number(b.rating ?? 0) - Number(a.rating ?? 0))
        .slice(0, 10),
    [movies]
  );

  const recommendedMovies = useMemo(() => movies.slice(10, 20), [movies]);

  return (
    <main className="min-h-screen overflow-hidden bg-[#080d18] text-white">
      <Navbar
        search={search}
        searchOpen={searchOpen}
        onSearchChange={setSearch}
        onToggleSearch={() => setSearchOpen((open) => !open)}
      />

      <HeroSection
        activeMovie={activeMovie}
        movies={movies}
        onSelectMovie={setActiveMovie}
      />

      <div className="relative z-10 mx-auto max-w-7xl space-y-20 px-5 pb-20 pt-4 sm:px-8 sm:pt-10 lg:px-12">
        {/* Search and filters */}
        <section className="space-y-4">
          <SearchBar
            value={search}
            onChange={setSearch}
            onToggleFilters={() => setFiltersOpen((open) => !open)}
          />

          {filtersOpen && (
            <div className="animate-in fade-in slide-in-from-top-2 duration-300">
              <SearchFilters
                genres={genres}
                selectedGenre={selectedGenre}
                onGenreChange={setSelectedGenre}
                sortBy={sortBy}
                onSortChange={setSortBy}
                minRating={minRating}
                onMinRatingChange={setMinRating}
                releaseYear={releaseYear}
                onReleaseYearChange={setReleaseYear}
                years={years}
                onClear={clearFilters}
              />
            </div>
          )}

          {hasActiveFilters && (
            <div className="space-y-6 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                    Discover Movies
                  </h2>

                  <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                    {filteredMovies.length} movies found
                  </p>
                </div>

                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-lg border border-white/10 px-4 py-2 text-xs font-semibold text-slate-300 transition hover:border-rose-400/30 hover:text-rose-300"
                >
                  Clear filters
                </button>
              </div>

              {error ? (
                <ErrorMessage message={error} onRetry={fetchMovies} />
              ) : loading ? (
                <p className="text-sm text-slate-400">Loading movies...</p>
              ) : (
                <MovieGrid
                  movies={filteredMovies}
                  emptyMessage="Try changing your search or filters."
                />
              )}
            </div>
          )}
        </section>

        {/* Homepage movie collections */}
        {!hasActiveFilters && (
          <>
            <TrendingSection
              movies={trendingMovies}
              loading={loading}
              error={error || undefined}
              onRetry={fetchMovies}
            />

            <TopRatedSection
              movies={topRatedMovies}
              loading={loading}
              error={error || undefined}
              onRetry={fetchMovies}
            />

            <RecommendedSection
              movies={recommendedMovies}
              loading={loading}
              error={error || undefined}
              onRetry={fetchMovies}
            />
          </>
        )}

        {/* Cinematic promotional banner */}
        <CinematicBanner />
      </div>

      <Footer year={currentYear ?? 2026} />
    </main>
  );
}
