"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  Film,
  Star,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Play,
  X,
  Sparkles,
  Clapperboard,
  RotateCcw,
  ArrowUpRight,
} from "lucide-react";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { getMovies, type Movie } from "@/lib/movies";

const PAGE_SIZE = 20;
const API_PAGE_SIZE = 100;

type SortOption = "latest" | "oldest" | "rating" | "lowestRating" | "title";

const sortLabels: Record<SortOption, string> = {
  latest: "Latest Movies",
  oldest: "Oldest Movies",
  rating: "Top Rated",
  lowestRating: "Lowest Rated",
  title: "Alphabetical",
};

function getMovieGenres(genre?: string): string[] {
  return (genre ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function getReleaseTimestamp(movie: Movie): number | null {
  if (!movie.releaseDate) return null;

  const timestamp = Date.parse(movie.releaseDate);

  return Number.isNaN(timestamp) ? null : timestamp;
}

function getMovieRating(movie: Movie): number | null {
  if (movie.rating === undefined || movie.rating === null) {
    return null;
  }

  const rating = Number(movie.rating);

  return Number.isFinite(rating) ? rating : null;
}

function MovieCard({ movie }: { movie: Movie }) {
  const [imageError, setImageError] = useState(false);

  const year = movie.releaseDate ? movie.releaseDate.slice(0, 4) : "Movie";

  const rating = getMovieRating(movie);

  return (
    <Link
      href={`/movies/${movie.id}`}
      className="group block min-w-0 outline-none"
    >
      <article className="relative overflow-hidden rounded-xl border border-white/[0.07] bg-[#101827] transition-all duration-300 group-hover:-translate-y-1 group-hover:border-rose-400/35 group-hover:shadow-[0_14px_35px_rgba(225,29,72,0.12)] group-focus-visible:ring-2 group-focus-visible:ring-rose-400">
        <div className="relative aspect-[2/3] overflow-hidden bg-[#111827]">
          {movie.posterUrl && !imageError ? (
            <img
              src={movie.posterUrl}
              alt={`${movie.title} poster`}
              loading="lazy"
              onError={() => setImageError(true)}
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3">
              <Film size={34} className="text-white/20" />
              <span className="px-4 text-center text-xs text-white/35">
                Image unavailable
              </span>
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-[#080d18] via-[#080d18]/10 to-transparent" />

          <div className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded-md border border-white/10 bg-black/55 px-2 py-1 text-[10px] font-bold text-amber-300 backdrop-blur-md">
            <Star size={10} fill="currentColor" />
            {rating !== null && rating > 0 ? rating.toFixed(1) : "NEW"}
          </div>

          <div className="absolute inset-0 flex items-center justify-center opacity-0 transition duration-300 group-hover:opacity-100">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-rose-600/90 text-white shadow-xl backdrop-blur-md transition duration-300 group-hover:scale-110">
              <Play size={18} fill="currentColor" className="ml-0.5" />
            </div>
          </div>

          <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-3.5">
            {movie.genre && (
              <span className="mb-2 inline-block max-w-full truncate rounded-md border border-white/15 bg-black/40 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-rose-200 backdrop-blur-md">
                {movie.genre}
              </span>
            )}

            <h2 className="line-clamp-2 min-h-10 text-sm font-bold leading-5 text-white transition-colors group-hover:text-rose-200 sm:text-[15px]">
              {movie.title}
            </h2>

            <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-slate-400 sm:text-[11px]">
              <span>{year}</span>
              <span className="flex shrink-0 items-center gap-1 text-slate-300">
                Details
                <ArrowUpRight size={12} />
              </span>
            </div>
          </div>
        </div>
      </article>
    </Link>
  );
}

function MovieSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5">
      {Array.from({ length: 10 }).map((_, index) => (
        <div key={index} className="min-w-0 animate-pulse">
          <div className="aspect-[2/3] rounded-xl bg-white/[0.07]" />
          <div className="mt-3 h-4 w-3/4 rounded-full bg-white/[0.07]" />
          <div className="mt-2 h-3 w-1/2 rounded-full bg-white/[0.05]" />
        </div>
      ))}
    </div>
  );
}

function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);

  return (
    <div className="mt-12 flex flex-wrap items-center justify-center gap-2">
      <button
        type="button"
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
        aria-label="Previous page"
        className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-300 transition hover:border-rose-400/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
      >
        <ChevronLeft size={18} />
      </button>

      {Array.from({ length: end - start + 1 }, (_, index) => start + index).map(
        (number) => (
          <button
            key={number}
            type="button"
            onClick={() => onChange(number)}
            aria-current={page === number ? "page" : undefined}
            className={`h-10 min-w-10 rounded-lg border px-3 text-sm font-bold transition ${
              page === number
                ? "border-rose-400/60 bg-gradient-to-r from-rose-700 to-pink-600 text-white shadow-lg shadow-rose-950/30"
                : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-rose-400/40 hover:text-white"
            }`}
          >
            {number}
          </button>
        )
      )}

      <button
        type="button"
        disabled={page === totalPages}
        onClick={() => onChange(page + 1)}
        aria-label="Next page"
        className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-300 transition hover:border-rose-400/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
      >
        <ChevronRight size={18} />
      </button>

      <span className="ml-2 text-xs text-slate-500">
        Page {page} of {totalPages}
      </span>
    </div>
  );
}

export default function MoviesPage() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("All");
  const [sort, setSort] = useState<SortOption>("latest");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [currentYear, setCurrentYear] = useState<number | null>(null);

  // Load every available backend page.
  const loadMovies = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const firstResponse = await getMovies(1, API_PAGE_SIZE);

      const allMovies = [...(firstResponse.movies ?? [])];

      const totalPages = Math.max(1, Number(firstResponse.totalPages) || 1);

      for (let nextPage = 2; nextPage <= totalPages; nextPage++) {
        const response = await getMovies(nextPage, API_PAGE_SIZE);

        allMovies.push(...(response.movies ?? []));
      }

      setMovies(allMovies);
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
    void loadMovies();
  }, [loadMovies]);

  // Build a unique genre list, ignoring capitalization differences.
  const genres = useMemo(() => {
    const uniqueGenres = new Map<string, string>();

    movies.forEach((movie) => {
      getMovieGenres(movie.genre).forEach((item) => {
        const normalized = item.toLowerCase();

        if (!uniqueGenres.has(normalized)) {
          uniqueGenres.set(normalized, item);
        }
      });
    });

    return [
      "All",
      ...Array.from(uniqueGenres.values()).sort((a, b) => a.localeCompare(b)),
    ];
  }, [movies]);

  // Search, filter and sort movies.
  const filteredMovies = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    let result = movies.filter((movie) => {
      const movieGenres = getMovieGenres(movie.genre);

      const matchesSearch =
        !searchValue ||
        movie.title.toLowerCase().includes(searchValue) ||
        movieGenres.some((item) => item.toLowerCase().includes(searchValue)) ||
        (movie.description ?? "").toLowerCase().includes(searchValue);

      const matchesGenre =
        genre === "All" ||
        movieGenres.some((item) => item.toLowerCase() === genre.toLowerCase());

      return matchesSearch && matchesGenre;
    });

    if (sort === "latest" || sort === "oldest") {
      result = [...result].sort((a, b) => {
        const dateA = getReleaseTimestamp(a);
        const dateB = getReleaseTimestamp(b);

        // Movies without dates stay at the bottom.
        if (dateA === null && dateB === null) return 0;
        if (dateA === null) return 1;
        if (dateB === null) return -1;

        return sort === "latest" ? dateB - dateA : dateA - dateB;
      });
    } else if (sort === "rating" || sort === "lowestRating") {
      result = [...result].sort((a, b) => {
        const ratingA = getMovieRating(a);
        const ratingB = getMovieRating(b);

        // Movies without ratings stay at the bottom.
        if (ratingA === null && ratingB === null) return 0;
        if (ratingA === null) return 1;
        if (ratingB === null) return -1;

        return sort === "rating" ? ratingB - ratingA : ratingA - ratingB;
      });
    } else {
      result = [...result].sort((a, b) => a.title.localeCompare(b.title));
    }

    return result;
  }, [movies, search, genre, sort]);

  const totalPages = Math.max(1, Math.ceil(filteredMovies.length / PAGE_SIZE));

  const currentPage = Math.min(page, totalPages);

  const currentMovies = filteredMovies.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  // Reset pagination whenever filters or sorting change.
  useEffect(() => {
    setPage(1);
  }, [search, genre, sort]);

  function clearFilters() {
    setSearch("");
    setGenre("All");
    setSort("latest");
    setPage(1);
  }

  const hasActiveFilters =
    search.trim() !== "" || genre !== "All" || sort !== "latest";

  return (
    <main className="min-h-screen overflow-hidden bg-[#080d18] text-white">
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -left-48 top-60 h-[450px] w-[450px] rounded-full bg-blue-500/[0.045] blur-[150px]" />
        <div className="absolute -right-48 top-[700px] h-[450px] w-[450px] rounded-full bg-rose-500/[0.045] blur-[150px]" />
      </div>

      <div className="relative z-20">
        <Navbar
          search={search}
          searchOpen={searchOpen}
          onSearchChange={setSearch}
          onToggleSearch={() => setSearchOpen((previous) => !previous)}
        />
      </div>

      {/* Page introduction */}
      <section className="relative isolate overflow-hidden border-b border-white/[0.06] pt-24 sm:pt-28">
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#14233d] via-[#080e1c] to-[#200e1d]" />

        <div className="pointer-events-none absolute -right-32 -top-40 -z-10 h-96 w-96 rounded-full bg-blue-500/[0.10] blur-[130px]" />

        <div className="pointer-events-none absolute -left-32 bottom-0 -z-10 h-80 w-80 rounded-full bg-rose-500/[0.09] blur-[120px]" />

        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
          <div className="max-w-3xl">
            <div className="mb-5 flex items-center gap-3">
              <span className="h-px w-9 bg-rose-400" />

              <p className="text-[10px] font-bold tracking-[0.28em] text-rose-200 sm:text-xs">
                THE CINPLEX COLLECTION
              </p>
            </div>

            <h1 className="text-5xl font-black leading-[1.04] tracking-[-0.045em] sm:text-6xl md:text-7xl lg:text-8xl">
              Explore
              <br />
              <span className="bg-gradient-to-r from-white via-rose-200 to-rose-400 bg-clip-text text-transparent">
                Movies.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-slate-300 sm:text-base sm:leading-8">
              Discover extraordinary stories, explore your favourite genres, and
              find your next cinematic experience.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-2.5 backdrop-blur-xl">
                <Film size={19} className="text-rose-300" />

                <div>
                  <p className="text-lg font-black tabular-nums">
                    {loading ? "..." : movies.length}
                  </p>

                  <p className="text-[9px] uppercase tracking-[0.16em] text-slate-400">
                    Loaded Movies
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-2.5 backdrop-blur-xl">
                <Sparkles size={19} className="text-rose-300" />

                <div>
                  <p className="text-lg font-black">CINPLEX</p>

                  <p className="text-[9px] uppercase tracking-[0.16em] text-slate-400">
                    Cinema Experience
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Movie collection */}
      <section className="relative z-10 mx-auto max-w-7xl px-5 py-9 sm:px-8 sm:py-12 lg:px-12">
        <div className="mb-6">
          <div className="mb-2 flex items-center gap-2">
            <Clapperboard size={15} className="text-rose-300" />

            <span className="text-[10px] font-bold uppercase tracking-[0.23em] text-rose-300">
              Discover Your Next Favourite
            </span>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Movie Collection
              </h2>

              <p className="mt-1.5 text-sm text-slate-400">
                Explore movies from across the cinematic universe.
              </p>
            </div>

            <p className="text-xs text-slate-500">
              {filteredMovies.length} matching movies
            </p>
          </div>
        </div>

        {/* Search and filters */}
        <div className="mb-8 rounded-xl border border-white/[0.07] bg-[#101827]/75 p-3.5 shadow-xl shadow-black/10 backdrop-blur-xl sm:p-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="relative w-full xl:max-w-lg">
              <Search
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search titles, genres or descriptions..."
                aria-label="Search movies or genres"
                className="w-full rounded-lg border border-white/10 bg-[#0b1220] py-3.5 pl-10 pr-10 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-rose-400/50 focus:ring-2 focus:ring-rose-500/10"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-white"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 xl:flex">
              <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#0b1220] px-3">
                <SlidersHorizontal
                  size={15}
                  className="shrink-0 text-rose-300"
                />

                <select
                  value={genre}
                  onChange={(event) => setGenre(event.target.value)}
                  aria-label="Filter by genre"
                  className="w-full min-w-[125px] bg-transparent py-3.5 text-sm text-slate-200 outline-none"
                >
                  {genres.map((item) => (
                    <option key={item} value={item} className="bg-[#0b1220]">
                      {item === "All" ? "All Genres" : item}
                    </option>
                  ))}
                </select>
              </div>

              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as SortOption)}
                aria-label="Sort movies"
                className="rounded-lg border border-white/10 bg-[#0b1220] px-4 py-3.5 text-sm text-slate-200 outline-none transition focus:border-rose-400/50"
              >
                <option value="latest">Latest Movies</option>
                <option value="oldest">Oldest Movies</option>
                <option value="rating">Top Rated</option>
                <option value="lowestRating">Lowest Rated</option>
                <option value="title">Alphabetical (A–Z)</option>
              </select>

              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-400/20 bg-rose-500/[0.07] px-4 py-3.5 text-xs font-bold text-rose-200 transition hover:border-rose-400/40 hover:bg-rose-500/[0.13]"
              >
                <RotateCcw size={13} />
                Reset Filters
              </button>
            </div>
          </div>

          {/* Genre buttons */}
          {genres.length > 1 && (
            <div className="mt-4 flex gap-2 overflow-x-auto border-t border-white/[0.06] pt-3.5 pb-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              {genres.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setGenre(item)}
                  aria-pressed={genre === item}
                  className={`shrink-0 rounded-full border px-3.5 py-2 text-[10px] font-bold uppercase tracking-wider transition ${
                    genre === item
                      ? "border-rose-400/50 bg-gradient-to-r from-rose-700 to-pink-600 text-white shadow-lg shadow-rose-950/20"
                      : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-rose-400/40 hover:text-white"
                  }`}
                >
                  {item === "All" ? "All Movies" : item}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Results heading */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold sm:text-xl">
              {search.trim() ? "Search Results" : "All Movies"}
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Showing {currentMovies.length} of {filteredMovies.length} movies
            </p>
          </div>

          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2">
              {genre !== "All" && (
                <span className="rounded-lg border border-rose-400/20 bg-rose-500/[0.07] px-3 py-1.5 text-[10px] font-bold text-rose-200">
                  {genre}
                </span>
              )}

              {search.trim() && (
                <span className="max-w-48 truncate rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] text-slate-300">
                  Search: {search}
                </span>
              )}

              {sort !== "latest" && (
                <span className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] text-slate-300">
                  Sort: {sortLabels[sort]}
                </span>
              )}

              <button
                type="button"
                onClick={clearFilters}
                className="text-[10px] font-bold text-rose-300 transition hover:text-rose-200"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* Loading */}
        {loading && <MovieSkeleton />}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-2xl border border-red-400/15 bg-red-500/[0.05] p-8 text-center">
            <Film size={36} className="mx-auto text-red-300" />

            <h3 className="mt-4 text-xl font-bold">Unable to load movies</h3>

            <p className="mt-2 text-sm text-slate-400">{error}</p>

            <button
              type="button"
              onClick={() => void loadMovies()}
              className="mt-5 rounded-lg bg-gradient-to-r from-rose-700 to-pink-600 px-6 py-3 text-sm font-bold text-white transition hover:brightness-110"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Movie grid */}
        {!loading && !error && currentMovies.length > 0 && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5">
              {currentMovies.map((movie) => (
                <MovieCard key={movie.id} movie={movie} />
              ))}
            </div>

            {filteredMovies.length > PAGE_SIZE && (
              <Pagination
                page={currentPage}
                totalPages={totalPages}
                onChange={setPage}
              />
            )}
          </>
        )}

        {/* Empty state */}
        {!loading && !error && currentMovies.length === 0 && (
          <div className="rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#101a2b] to-[#0b101c] px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]">
              <Film size={30} className="text-rose-300" />
            </div>

            <h3 className="mt-6 text-2xl font-black">No Movies Found</h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-slate-400">
              We couldn't find movies matching your search. Try another title or
              explore a different genre.
            </p>

            <button
              type="button"
              onClick={clearFilters}
              className="mt-6 rounded-lg bg-gradient-to-r from-rose-700 to-pink-600 px-7 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:brightness-110"
            >
              Clear All Filters
            </button>
          </div>
        )}
      </section>

      <Footer year={currentYear ?? 2026} />
    </main>
  );
}
