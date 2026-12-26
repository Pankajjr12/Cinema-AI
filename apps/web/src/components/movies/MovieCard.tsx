"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, Film, Heart, Loader2, Play, Star } from "lucide-react";
import { toast } from "sonner";

import type { Movie } from "@/lib/movies";
import { apiFetch } from "@/lib/api";
import { getAccessToken } from "@/lib/auth";
import { useSavedMovies } from "@/context/SavedMoviesContext";

interface MovieCardProps {
  movie: Movie;
  landscape?: boolean;
}

export default function MovieCard({
  movie,
  landscape = false,
}: MovieCardProps) {
  const { favoriteIds, watchlistIds, updateFavorite, updateWatchlist } =
    useSavedMovies();

  const isFavorite = favoriteIds.has(movie.id);
  const inWatchlist = watchlistIds.has(movie.id);

  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [watchlistLoading, setWatchlistLoading] = useState(false);

  async function toggleFavorite() {
    const token = getAccessToken();

    if (!token) {
      toast.warning("Login required", {
        description: "Please log in to add movies to your favorites.",
        duration: 3000,
      });

      window.location.assign("/login");
      return;
    }

    if (favoriteLoading) return;

    const nextState = !isFavorite;

    try {
      setFavoriteLoading(true);

      await apiFetch(`/favorites/${movie.id}`, {
        method: nextState ? "POST" : "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      updateFavorite(movie.id, nextState);

      toast.success(
        nextState ? "Added to Favorites" : "Removed from Favorites",
        {
          description: nextState
            ? `${movie.title} has been added to your favorites collection.`
            : `${movie.title} has been removed from your favorites.`,
          duration: 3000,
        }
      );
    } catch (error) {
      toast.error("Favorites update failed", {
        description:
          error instanceof Error
            ? error.message
            : "Unable to update favorites. Please try again.",
        duration: 4000,
      });
    } finally {
      setFavoriteLoading(false);
    }
  }

  async function toggleWatchlist() {
    const token = getAccessToken();

    if (!token) {
      toast.warning("Login required", {
        description: "Please log in to manage your watchlist.",
        duration: 3000,
      });

      window.location.assign("/login");
      return;
    }

    if (watchlistLoading) return;

    const nextState = !inWatchlist;

    try {
      setWatchlistLoading(true);

      await apiFetch(`/watchlist/${movie.id}`, {
        method: nextState ? "POST" : "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      updateWatchlist(movie.id, nextState);

      toast.success(
        nextState ? "Added to Watchlist" : "Removed from Watchlist",
        {
          description: nextState
            ? `${movie.title} has been added to your watchlist.`
            : `${movie.title} has been removed from your watchlist.`,
          duration: 3000,
        }
      );
    } catch (error) {
      toast.error("Watchlist update failed", {
        description:
          error instanceof Error
            ? error.message
            : "Unable to update your watchlist. Please try again.",
        duration: 4000,
      });
    } finally {
      setWatchlistLoading(false);
    }
  }

  const releaseYear = movie.releaseDate
    ? new Date(movie.releaseDate).getFullYear()
    : null;

  return (
    <article className="group min-w-0">
      <div
        className={`relative isolate overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111827] shadow-lg shadow-black/10 transition-all duration-500 hover:-translate-y-1 hover:border-rose-400/30 hover:shadow-2xl hover:shadow-rose-950/20 ${
          landscape ? "aspect-video" : "aspect-[2/3]"
        }`}
      >
        <Link
          href={`/movies/${movie.id}`}
          aria-label={`View ${movie.title}`}
          className="absolute inset-0 z-0"
        >
          {movie.posterUrl ? (
            <img
              src={movie.posterUrl}
              alt={`${movie.title} poster`}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#1b2638] to-[#0b101b] text-gray-500">
              <Film className="h-10 w-10" />
              <span className="text-xs">No poster available</span>
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-black/20 opacity-95 transition-opacity duration-300 group-hover:opacity-100" />

          <div className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-14 w-14 scale-90 items-center justify-center rounded-full border border-white/30 bg-white/15 text-white opacity-0 shadow-2xl backdrop-blur-xl transition-all duration-300 group-hover:scale-100 group-hover:opacity-100">
              <Play className="h-6 w-6 translate-x-0.5 fill-current" />
            </span>
          </div>
        </Link>

        {movie.rating != null && (
          <div className="pointer-events-none absolute left-3 top-3 z-10 flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/55 px-2.5 py-1.5 text-xs font-bold text-white shadow-lg backdrop-blur-xl">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {Number(movie.rating).toFixed(1)}
          </div>
        )}

        {/* Favorite and Watchlist actions */}
        <div className="absolute right-3 top-3 z-20 flex flex-col gap-2">
          <button
            type="button"
            onClick={toggleFavorite}
            disabled={favoriteLoading}
            aria-label={
              isFavorite ? "Remove from favorites" : "Add to favorites"
            }
            aria-pressed={isFavorite}
            title={isFavorite ? "Remove Favorite" : "Add to Favorites"}
            className={`flex h-9 w-9 items-center justify-center rounded-xl border shadow-lg backdrop-blur-xl transition-all duration-200 hover:scale-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 ${
              isFavorite
                ? "border-rose-400/50 bg-rose-500 text-white"
                : "border-white/20 bg-black/55 text-white hover:border-rose-400/60 hover:bg-rose-500/90"
            }`}
          >
            {favoriteLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Heart
                className={`h-4 w-4 ${isFavorite ? "fill-current" : ""}`}
              />
            )}
          </button>

          <button
            type="button"
            onClick={toggleWatchlist}
            disabled={watchlistLoading}
            aria-label={
              inWatchlist ? "Remove from watchlist" : "Add to watchlist"
            }
            aria-pressed={inWatchlist}
            title={inWatchlist ? "Remove from Watchlist" : "Add to Watchlist"}
            className={`flex h-9 w-9 items-center justify-center rounded-xl border shadow-lg backdrop-blur-xl transition-all duration-200 hover:scale-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 ${
              inWatchlist
                ? "border-violet-400/50 bg-violet-500 text-white"
                : "border-white/20 bg-black/55 text-white hover:border-violet-400/60 hover:bg-violet-500/90"
            }`}
          >
            {watchlistLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Bookmark
                className={`h-4 w-4 ${inWatchlist ? "fill-current" : ""}`}
              />
            )}
          </button>
        </div>

        <Link
          href={`/movies/${movie.id}`}
          aria-label={`View details for ${movie.title}`}
          className="absolute inset-x-0 bottom-0 z-10 p-3.5 sm:p-4"
        >
          <div className="translate-y-1 transition-transform duration-300 group-hover:translate-y-0">
            {movie.genre && (
              <span className="mb-2 inline-block max-w-full truncate rounded-md border border-white/15 bg-black/40 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-white/85 backdrop-blur-md">
                {movie.genre}
              </span>
            )}

            <h3 className="line-clamp-2 min-h-[2.8rem] text-sm font-bold leading-[1.4] text-white drop-shadow-lg sm:text-base">
              {movie.title}
            </h3>

            <div className="mt-1.5 flex min-h-4 items-center justify-between">
              {releaseYear ? (
                <span className="text-xs font-medium text-white/60">
                  {releaseYear}
                </span>
              ) : (
                <span />
              )}

              <span className="text-[10px] font-semibold uppercase tracking-wider text-white/0 transition-colors duration-300 group-hover:text-rose-300">
                View details
              </span>
            </div>
          </div>
        </Link>
      </div>
    </article>
  );
}
