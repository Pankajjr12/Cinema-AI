"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { apiFetch } from "@/lib/api";
import { getAccessToken } from "@/lib/auth";

interface FavoriteEntry {
  movie: {
    id: string;
  };
}

interface WatchlistEntry {
  movieId: string;
}

interface FavoritesResponse {
  success: boolean;
  movies: FavoriteEntry[];
}

interface WatchlistResponse {
  success: boolean;
  movies: WatchlistEntry[];
}

interface SavedMoviesContextType {
  favoriteIds: Set<string>;
  watchlistIds: Set<string>;
  loading: boolean;
  refreshSavedMovies: () => Promise<void>;
  updateFavorite: (movieId: string, saved: boolean) => void;
  updateWatchlist: (movieId: string, saved: boolean) => void;
}

const SavedMoviesContext = createContext<SavedMoviesContextType | null>(null);

export function SavedMoviesProvider({ children }: { children: ReactNode }) {
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [watchlistIds, setWatchlistIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  // Prevent older requests from overwriting newer authentication state.
  const requestId = useRef(0);

  const refreshSavedMovies = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    const token = getAccessToken();

    // Clear saved movies when the user is logged out.
    if (!token) {
      setFavoriteIds(new Set());
      setWatchlistIds(new Set());
      setLoading(false);
      return;
    }

    setLoading(true);

    const headers = {
      Authorization: `Bearer ${token}`,
    };

    try {
      const [favoritesResult, watchlistResult] = await Promise.allSettled([
        apiFetch<FavoritesResponse>("/favorites", {
          method: "GET",
          headers,
        }),
        apiFetch<WatchlistResponse>("/watchlist", {
          method: "GET",
          headers,
        }),
      ]);

      // Ignore results from outdated requests.
      if (currentRequestId !== requestId.current) {
        return;
      }

      if (favoritesResult.status === "fulfilled") {
        setFavoriteIds(
          new Set(
            (favoritesResult.value.movies ?? []).map((entry) => entry.movie.id)
          )
        );
      } else {
        console.error("Unable to refresh favorites:", favoritesResult.reason);
      }

      if (watchlistResult.status === "fulfilled") {
        setWatchlistIds(
          new Set(
            (watchlistResult.value.movies ?? []).map((entry) => entry.movieId)
          )
        );
      } else {
        console.error("Unable to refresh watchlist:", watchlistResult.reason);
      }
    } finally {
      if (currentRequestId === requestId.current) {
        setLoading(false);
      }
    }
  }, []);

  const updateFavorite = useCallback((movieId: string, saved: boolean) => {
    setFavoriteIds((previous) => {
      const next = new Set(previous);

      if (saved) {
        next.add(movieId);
      } else {
        next.delete(movieId);
      }

      return next;
    });
  }, []);

  const updateWatchlist = useCallback((movieId: string, saved: boolean) => {
    setWatchlistIds((previous) => {
      const next = new Set(previous);

      if (saved) {
        next.add(movieId);
      } else {
        next.delete(movieId);
      }

      return next;
    });
  }, []);

  useEffect(() => {
    void refreshSavedMovies();

    const handleAuthChanged = () => {
      void refreshSavedMovies();
    };

    window.addEventListener("cinplex-auth-changed", handleAuthChanged);

    return () => {
      // Invalidate pending requests when the provider unmounts.
      requestId.current += 1;

      window.removeEventListener("cinplex-auth-changed", handleAuthChanged);
    };
  }, [refreshSavedMovies]);

  return (
    <SavedMoviesContext.Provider
      value={{
        favoriteIds,
        watchlistIds,
        loading,
        refreshSavedMovies,
        updateFavorite,
        updateWatchlist,
      }}
    >
      {children}
    </SavedMoviesContext.Provider>
  );
}

export function useSavedMovies() {
  const context = useContext(SavedMoviesContext);

  if (!context) {
    throw new Error("useSavedMovies must be used inside SavedMoviesProvider");
  }

  return context;
}
