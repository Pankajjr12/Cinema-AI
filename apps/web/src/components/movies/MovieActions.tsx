"use client";

import { useState } from "react";
import { Bookmark, Check, Heart, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { apiFetch } from "@/lib/api";
import { getAccessToken } from "@/lib/auth";
import { useSavedMovies } from "@/context/SavedMoviesContext";

interface MovieActionsProps {
  movieId: string;
}

export default function MovieActions({ movieId }: MovieActionsProps) {
  const { favoriteIds, watchlistIds, updateFavorite, updateWatchlist } =
    useSavedMovies();

  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [watchlistLoading, setWatchlistLoading] = useState(false);

  const isFavorite = favoriteIds.has(movieId);
  const inWatchlist = watchlistIds.has(movieId);

  // Toggle Favorites
  async function toggleFavorite() {
    const token = getAccessToken();

    if (!token) {
      toast.warning("Login required", {
        description: "Please log in to manage your favorites.",
        duration: 3000,
      });

      window.location.assign("/login");
      return;
    }

    if (favoriteLoading) return;

    const nextState = !isFavorite;

    try {
      setFavoriteLoading(true);

      await apiFetch(`/favorites/${movieId}`, {
        method: nextState ? "POST" : "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      updateFavorite(movieId, nextState);

      toast.success(
        nextState ? "Added to Favorites" : "Removed from Favorites",
        {
          description: nextState
            ? "Your movie collection has been updated successfully."
            : "The movie has been removed from your favorites collection.",
          duration: 3000,
        }
      );
    } catch (error) {
      toast.error("Favorites update failed", {
        description:
          error instanceof Error
            ? error.message
            : "Unable to update your favorites. Please try again.",
        duration: 4000,
      });
    } finally {
      setFavoriteLoading(false);
    }
  }

  // Toggle Watchlist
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

      await apiFetch(`/watchlist/${movieId}`, {
        method: nextState ? "POST" : "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      updateWatchlist(movieId, nextState);

      toast.success(
        nextState ? "Added to Watchlist" : "Removed from Watchlist",
        {
          description: nextState
            ? "Your watchlist has been updated successfully."
            : "The movie has been removed from your watchlist.",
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

  return (
    <div className="mt-6">
      <div className="mb-3 flex items-center gap-2">
        <Sparkles size={14} className="text-[#d78ba4]" />

        <p className="text-[10px] font-bold uppercase tracking-[2.5px] text-white/45">
          Personalize Your Collection
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        {/* Favorites Button */}
        <button
          type="button"
          onClick={toggleFavorite}
          disabled={favoriteLoading}
          aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
          aria-pressed={isFavorite}
          className={`group inline-flex h-12 items-center justify-center gap-2.5 rounded-xl border px-5 text-sm font-bold backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:h-13 sm:px-6 ${
            isFavorite
              ? "border-rose-400/40 bg-rose-500/15 text-rose-200 shadow-lg shadow-rose-950/10 hover:bg-rose-500/20"
              : "border-white/15 bg-white/[0.05] text-gray-100 hover:border-rose-400/50 hover:bg-rose-500/10 hover:text-rose-200"
          }`}
        >
          {favoriteLoading ? (
            <Loader2 size={17} className="animate-spin" />
          ) : (
            <Heart
              size={17}
              className={`transition-transform duration-300 group-hover:scale-110 ${
                isFavorite ? "fill-current" : ""
              }`}
            />
          )}

          {isFavorite ? "Added to Favorites" : "Add to Favorites"}
        </button>

        {/* Watchlist Button */}
        <button
          type="button"
          onClick={toggleWatchlist}
          disabled={watchlistLoading}
          aria-label={
            inWatchlist ? "Remove from watchlist" : "Add to watchlist"
          }
          aria-pressed={inWatchlist}
          className={`group inline-flex h-12 items-center justify-center gap-2.5 rounded-xl border px-5 text-sm font-bold backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:h-13 sm:px-6 ${
            inWatchlist
              ? "border-violet-400/40 bg-violet-500/15 text-violet-200 shadow-lg shadow-violet-950/10 hover:bg-violet-500/20"
              : "border-white/15 bg-white/[0.05] text-gray-100 hover:border-violet-400/50 hover:bg-violet-500/10 hover:text-violet-200"
          }`}
        >
          {watchlistLoading ? (
            <Loader2 size={17} className="animate-spin" />
          ) : inWatchlist ? (
            <Check
              size={17}
              className="transition-transform duration-300 group-hover:scale-110"
            />
          ) : (
            <Bookmark
              size={17}
              className="transition-transform duration-300 group-hover:scale-110"
            />
          )}

          {inWatchlist ? "In Watchlist" : "Add to Watchlist"}
        </button>
      </div>
    </div>
  );
}
