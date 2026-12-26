"use client";

import { SlidersHorizontal, X } from "lucide-react";

export type MovieSortOption =
  | "newest"
  | "oldest"
  | "rating"
  | "az";

interface SearchFiltersProps {
  genres: string[];
  selectedGenre: string;
  onGenreChange: (genre: string) => void;
  sortBy: MovieSortOption;
  onSortChange: (sort: MovieSortOption) => void;
  minRating: string;
  onMinRatingChange: (rating: string) => void;
  releaseYear: string;
  onReleaseYearChange: (year: string) => void;
  years: number[];
  onClear: () => void;
}

const selectClass =
  "w-full rounded-xl border border-white/10 bg-[#111827] px-4 py-3 text-sm text-white outline-none transition focus:border-[#a94765]/70";

export default function SearchFilters({
  genres,
  selectedGenre,
  onGenreChange,
  sortBy,
  onSortChange,
  minRating,
  onMinRatingChange,
  releaseYear,
  onReleaseYearChange,
  years,
  onClear,
}: SearchFiltersProps) {
  return (
    <section className="rounded-2xl border border-white/[0.08] bg-[#0c1422]/90 p-5 shadow-2xl shadow-black/20 backdrop-blur-xl">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#a94765]/15 p-2.5">
            <SlidersHorizontal className="h-5 w-5 text-[#d78aa0]" />
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">
              Discover Filters
            </h3>
            <p className="text-xs text-gray-500">
              Refine your movie collection
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClear}
          className="flex items-center gap-1.5 text-xs text-gray-400 transition hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
          Clear all
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-2 block text-xs font-medium text-gray-400">
            Genre
          </label>

          <select
            value={selectedGenre}
            onChange={(event) => onGenreChange(event.target.value)}
            className={selectClass}
          >
            <option value="all">All Genres</option>
            {genres.map((genre) => (
              <option key={genre} value={genre}>
                {genre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-xs font-medium text-gray-400">
            Release Year
          </label>

          <select
            value={releaseYear}
            onChange={(event) => onReleaseYearChange(event.target.value)}
            className={selectClass}
          >
            <option value="all">All Years</option>
            {years.map((year) => (
              <option key={year} value={String(year)}>
                {year}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-xs font-medium text-gray-400">
            Minimum Rating
          </label>

          <select
            value={minRating}
            onChange={(event) => onMinRatingChange(event.target.value)}
            className={selectClass}
          >
            <option value="all">Any Rating</option>
            <option value="5">5+ Stars</option>
            <option value="6">6+ Stars</option>
            <option value="7">7+ Stars</option>
            <option value="8">8+ Stars</option>
            <option value="9">9+ Stars</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-xs font-medium text-gray-400">
            Sort Movies
          </label>

          <select
            value={sortBy}
            onChange={(event) =>
              onSortChange(event.target.value as MovieSortOption)
            }
            className={selectClass}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="rating">Highest Rated</option>
            <option value="az">A – Z</option>
          </select>
        </div>
      </div>
    </section>
  );
}