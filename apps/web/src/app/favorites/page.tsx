"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowRight,
  Film,
  Heart,
  Loader2,
  Play,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { apiFetch } from "@/lib/api";
import { getAccessToken, getCurrentUser } from "@/lib/auth";
import { useSavedMovies } from "@/context/SavedMoviesContext";

interface FavoriteMovie {
  id: string;
  title: string;
  description?: string;
  genre?: string;
  posterUrl?: string;
  rating?: number;
  releaseDate?: string;
  duration?: number;
}

interface FavoriteEntry {
  favoriteId: string;
  addedAt?: string;
  movie: FavoriteMovie;
}

interface FavoritesResponse {
  success: boolean;
  count: number;
  movies: FavoriteEntry[];
}

export default function FavoritesPage() {
  const router = useRouter();
  const { updateFavorite } = useSavedMovies();

  const [favorites, setFavorites] = useState<FavoriteEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [navbarSearch, setNavbarSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  const loadFavorites = useCallback(async () => {
    const token = getAccessToken();
    const currentUser = getCurrentUser();

    if (!token || !currentUser) {
      router.replace("/login?redirect=/favorites");
      return;
    }

    if (currentUser.role !== "user") {
      router.replace(currentUser.role === "admin" ? "/admin" : "/");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await apiFetch<FavoritesResponse>("/favorites", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setFavorites(response.movies ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your favorite movies."
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadFavorites();
  }, [loadFavorites]);

  async function handleRemove(movieId: string) {
    const token = getAccessToken();

    if (!token) {
      toast.warning("Login required", {
        description: "Please log in to manage your favorites.",
        duration: 3000,
      });

      router.replace("/login");
      return;
    }

    if (removingId !== null) return;

    const selectedMovie = favorites.find((entry) => entry.movie.id === movieId);

    try {
      setRemovingId(movieId);
      setError("");

      await apiFetch(`/favorites/${movieId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setFavorites((current) =>
        current.filter((entry) => entry.movie.id !== movieId)
      );

      updateFavorite(movieId, false);

      toast.success("Removed from Favorites", {
        description: selectedMovie
          ? `${selectedMovie.movie.title} has been removed from your favorites collection.`
          : "Movie removed from your favorites collection.",
        duration: 3000,
      });
    } catch (err) {
      toast.error("Favorites update failed", {
        description:
          err instanceof Error
            ? err.message
            : "Unable to remove this movie. Please try again.",
        duration: 4000,
      });
    } finally {
      setRemovingId(null);
    }
  }

  const filteredFavorites = favorites.filter(({ movie }) => {
    const query = search.trim().toLowerCase();

    if (!query) return true;

    return (
      movie.title.toLowerCase().includes(query) ||
      movie.genre?.toLowerCase().includes(query) ||
      movie.description?.toLowerCase().includes(query)
    );
  });

  return (
    <main className="min-h-screen overflow-hidden bg-[#080c14] text-white">
      <Navbar
        search={navbarSearch}
        searchOpen={searchOpen}
        onSearchChange={setNavbarSearch}
        onToggleSearch={() => setSearchOpen((previous) => !previous)}
      />

      <section className="relative overflow-hidden px-4 pb-14 pt-28 sm:px-6 sm:pb-20 sm:pt-36 lg:px-10 lg:pt-44">
        <div className="pointer-events-none absolute -right-40 top-10 h-[350px] w-[350px] rounded-full bg-rose-500/[0.09] blur-[120px] sm:h-[450px] sm:w-[450px]" />

        <div className="pointer-events-none absolute -left-40 top-40 h-[300px] w-[300px] rounded-full bg-violet-500/[0.08] blur-[110px] sm:h-[350px] sm:w-[350px]" />

        <div className="relative mx-auto max-w-7xl">
          {/* Header */}
          <div className="mb-8 flex flex-col gap-6 sm:mb-10 md:flex-row md:items-end md:justify-between">
            <div className="min-w-0">
              <div className="mb-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-rose-300 sm:mb-4 sm:text-xs sm:tracking-[0.25em]">
                <Heart className="h-4 w-4 fill-current" />
                Your Personal Collection
              </div>

              <h1 className="text-3xl font-black tracking-tight text-white sm:text-5xl lg:text-6xl">
                My{" "}
                <span className="bg-gradient-to-r from-rose-400 via-pink-400 to-violet-400 bg-clip-text text-transparent">
                  Favorites
                </span>
              </h1>

              <p className="mt-3 max-w-xl text-xs leading-6 text-gray-400 sm:mt-4 sm:text-base sm:leading-7">
                All the movies you love, collected in one place. Keep your
                favorites close and discover your next movie night.
              </p>
            </div>

            {/* Favorites count */}
            <div className="flex w-full items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.04] px-4 py-3 backdrop-blur-xl sm:w-fit sm:px-5 sm:py-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-400 sm:h-11 sm:w-11">
                <Heart className="h-5 w-5 fill-current" />
              </div>

              <div className="min-w-0">
                <p className="text-xl font-bold leading-none text-white sm:text-2xl">
                  {favorites.length}
                </p>
                <p className="mt-1 text-[11px] text-gray-500 sm:text-xs">
                  Favorite Movies
                </p>
              </div>

              <div className="ml-auto text-xs font-medium text-gray-500 sm:hidden">
                Your collection
              </div>
            </div>
          </div>

          {/* Search */}
          <div className="mb-7 flex flex-col gap-3 sm:mb-9 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="relative w-full sm:max-w-md">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search your favorites..."
                aria-label="Search your favorites"
                className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] pl-11 pr-11 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-rose-400/40 focus:bg-white/[0.06] sm:h-[50px]"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-gray-500 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <Link
              href="/movies"
              className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 text-sm font-semibold text-gray-300 transition hover:border-rose-400/30 hover:bg-rose-500/[0.06] hover:text-white sm:h-[50px] sm:w-fit"
            >
              Explore Movies
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          {/* Loading error */}
          {error && (
            <div
              role="alert"
              className="mb-7 flex flex-col gap-3 rounded-xl border border-rose-400/20 bg-rose-500/[0.07] p-4 text-sm text-rose-300 sm:flex-row sm:items-center sm:justify-between"
            >
              <p className="break-words">{error}</p>

              <button
                type="button"
                onClick={loadFavorites}
                className="shrink-0 self-start font-semibold text-white underline underline-offset-4 sm:self-auto"
              >
                Try again
              </button>
            </div>
          )}

          {/* Loading */}
          {loading ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-9 lg:grid-cols-4 xl:grid-cols-5">
              {Array.from({ length: 10 }).map((_, index) => (
                <div key={index} className="min-w-0 animate-pulse">
                  <div className="aspect-[2/3] rounded-xl bg-white/[0.06] sm:rounded-2xl" />
                  <div className="mt-3 h-4 w-3/4 rounded bg-white/[0.06] sm:mt-4" />
                  <div className="mt-2 h-3 w-1/2 rounded bg-white/[0.04]" />
                </div>
              ))}
            </div>
          ) : error ? null : favorites.length === 0 ? (
            /* Empty favorites */
            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] px-5 py-14 text-center sm:rounded-3xl sm:px-6 sm:py-20">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-400/15 bg-rose-500/[0.06] text-rose-400 sm:mb-6 sm:h-20 sm:w-20 sm:rounded-3xl">
                <Heart className="h-8 w-8 sm:h-9 sm:w-9" />
              </div>

              <h2 className="text-xl font-bold text-white sm:text-2xl">
                No favorites yet
              </h2>

              <p className="mx-auto mt-3 max-w-md text-xs leading-6 text-gray-500 sm:text-sm sm:leading-7">
                Find movies you love and add them to your favorites. They will
                appear here whenever you need inspiration.
              </p>

              <Link
                href="/movies"
                className="mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 px-6 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-rose-500/20 sm:mt-8"
              >
                Discover Movies
                <Play className="h-4 w-4 fill-current" />
              </Link>
            </div>
          ) : filteredFavorites.length === 0 ? (
            /* No search results */
            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] px-5 py-12 text-center sm:rounded-3xl sm:py-16">
              <Search className="mx-auto mb-4 h-8 w-8 text-gray-500 sm:h-9 sm:w-9" />

              <h2 className="text-lg font-bold text-white sm:text-xl">
                No matching movies
              </h2>

              <p className="mt-2 text-xs text-gray-500 sm:text-sm">
                Try another movie title or genre.
              </p>

              <button
                type="button"
                onClick={() => setSearch("")}
                className="mt-5 text-sm font-semibold text-rose-300 transition hover:text-rose-200"
              >
                Clear search
              </button>
            </div>
          ) : (
            <>
              {/* Results information */}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 sm:mb-5">
                <p className="text-xs text-gray-400 sm:text-sm">
                  Showing{" "}
                  <span className="font-semibold text-white">
                    {filteredFavorites.length}
                  </span>{" "}
                  {filteredFavorites.length === 1 ? "movie" : "movies"}
                </p>

                <div className="flex items-center gap-1.5 text-[10px] text-gray-500 sm:gap-2 sm:text-xs">
                  <Sparkles className="h-3.5 w-3.5 text-rose-400 sm:h-4 sm:w-4" />
                  Your favorite collection
                </div>
              </div>

              {/* Movie grid */}
              <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-9 lg:grid-cols-4 xl:grid-cols-5">
                {filteredFavorites.map(({ movie }) => (
                  <article key={movie.id} className="group min-w-0">
                    <div className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#151d2c] sm:rounded-2xl">
                      <Link
                        href={`/movies/${movie.id}`}
                        aria-label={`View ${movie.title}`}
                        className="block"
                      >
                        <div className="relative aspect-[2/3] overflow-hidden">
                          {movie.posterUrl ? (
                            <img
                              src={movie.posterUrl}
                              alt={`${movie.title} poster`}
                              loading="lazy"
                              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full flex-col items-center justify-center gap-2 text-gray-500">
                              <Film className="h-8 w-8 sm:h-10 sm:w-10" />
                              <span className="px-2 text-center text-[10px] sm:text-xs">
                                No poster available
                              </span>
                            </div>
                          )}

                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent opacity-80" />

                          {movie.rating != null && (
                            <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-lg border border-white/10 bg-black/60 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur-md sm:bottom-4 sm:left-4 sm:text-xs">
                              <span className="text-amber-400">★</span>
                              {Number(movie.rating).toFixed(1)}
                            </div>
                          )}

                          <span className="absolute bottom-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-white text-black shadow-lg transition group-hover:scale-110 sm:bottom-4 sm:right-4 sm:h-9 sm:w-9">
                            <Play className="h-3.5 w-3.5 fill-current sm:h-4 sm:w-4" />
                          </span>
                        </div>
                      </Link>

                      {/* Remove favorite */}
                      <button
                        type="button"
                        onClick={() => handleRemove(movie.id)}
                        disabled={removingId !== null}
                        aria-label={`Remove ${movie.title} from favorites`}
                        title="Remove from favorites"
                        className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-black/65 text-white backdrop-blur-md transition hover:border-rose-400/40 hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-60 sm:right-3 sm:top-3 sm:h-9 sm:w-9 sm:rounded-xl"
                      >
                        {removingId === movie.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin sm:h-4 sm:w-4" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        )}
                      </button>
                    </div>

                    {/* Movie information */}
                    <div className="px-0.5 pt-2.5 sm:px-1 sm:pt-3">
                      <Link
                        href={`/movies/${movie.id}`}
                        title={movie.title}
                        className="line-clamp-2 min-h-[2.5rem] text-xs font-bold leading-5 text-white transition hover:text-rose-300 sm:min-h-[2.75rem] sm:text-sm sm:leading-[1.4rem]"
                      >
                        {movie.title}
                      </Link>

                      <p className="mt-1 line-clamp-1 text-[10px] text-gray-500 sm:text-xs">
                        {movie.genre || "Movie"}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      <Footer />
    </main>
  );
}
