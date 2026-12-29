
import { apiFetch } from "./api";

export interface Movie {
  id: string;
  title: string;
  description?: string;
  releaseDate?: string;
  duration?: number;
  genre?: string;
  posterUrl?: string;
  trailerUrl?: string;
  previewUrl?: string | null;
  previewPublicId?: string | null;
  previewProvider?: string | null;
  previewDuration?: number | null;
  rating?: number;
  views?: number;
}

export interface MoviesResponse {
  success: boolean;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  movies: Movie[];
}

export interface MovieQuery {
  search?: string;
  genre?: string;
  year?: number;
  minRating?: number;
  maxRating?: number;
  page?: number;
  limit?: number;
  sortBy?: "title" | "rating" | "releaseDate";
  sortOrder?: "asc" | "desc";
}

export interface MovieGenresResponse {
  success: boolean;
  count: number;
  genres: string[];
}

const MOVIE_CACHE_TTL = 30_000;

type CacheEntry = {
  data: MoviesResponse;
  expiresAt: number;
};

const movieCache = new Map<string, CacheEntry>();

const pendingMovieRequests = new Map<
  string,
  Promise<MoviesResponse>
>();

let movieGenresCache: {
  data: MovieGenresResponse;
  expiresAt: number;
} | null = null;

let pendingGenresRequest: Promise<MovieGenresResponse> | null = null;

function buildMovieQuery(query: MovieQuery): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    if (
      value !== undefined &&
      value !== null &&
      String(value).trim() !== ""
    ) {
      params.set(key, String(value));
    }
  }

  return params.toString();
}

export async function getMovies(
  pageOrQuery: number | MovieQuery = 1,
  limit = 20,
  extraQuery: Omit<MovieQuery, "page" | "limit"> = {},
  forceRefresh = false,
): Promise<MoviesResponse> {
  const query: MovieQuery =
    typeof pageOrQuery === "number"
      ? {
        ...extraQuery,
        page: pageOrQuery,
        limit,
      }
      : {
        ...pageOrQuery,
        page: pageOrQuery.page ?? 1,
        limit: pageOrQuery.limit ?? 20,
      };

  const queryString = buildMovieQuery(query);

  const endpoint = `/movies${queryString ? `?${queryString}` : ""}`;

  const cacheKey = endpoint;
  const now = Date.now();

  if (!forceRefresh) {
    const cached = movieCache.get(cacheKey);

    if (cached && cached.expiresAt > now) {
      return cached.data;
    }

    const pending = pendingMovieRequests.get(cacheKey);

    if (pending) {
      return pending;
    }
  }

  const request = apiFetch<MoviesResponse>(endpoint);

  pendingMovieRequests.set(cacheKey, request);

  try {
    const response = await request;

    movieCache.set(cacheKey, {
      data: response,
      expiresAt: Date.now() + MOVIE_CACHE_TTL,
    });

    return response;
  } finally {
    if (pendingMovieRequests.get(cacheKey) === request) {
      pendingMovieRequests.delete(cacheKey);
    }
  }
}

export async function getMovieGenres(
  forceRefresh = false,
): Promise<MovieGenresResponse> {
  if (
    !forceRefresh &&
    movieGenresCache &&
    movieGenresCache.expiresAt > Date.now()
  ) {
    return movieGenresCache.data;
  }

  if (!forceRefresh && pendingGenresRequest) {
    return pendingGenresRequest;
  }

  const request = apiFetch<MovieGenresResponse>("/movies/genres");

  pendingGenresRequest = request;

  try {
    const response = await request;

    movieGenresCache = {
      data: response,
      expiresAt: Date.now() + MOVIE_CACHE_TTL,
    };

    return response;
  } finally {
    if (pendingGenresRequest === request) {
      pendingGenresRequest = null;
    }
  }
}

export async function getTrendingMovies(): Promise<{
  success: boolean;
  count: number;
  movies: Movie[];
}> {
  return apiFetch("/movies/trending");
}

export async function getTopRatedMovies(): Promise<{
  success: boolean;
  count: number;
  movies: Movie[];
}> {
  return apiFetch("/movies/top-rated");
}

export async function getMovieById(
  id: string,
): Promise<{ success: boolean; movie: Movie }> {
  return apiFetch(`/movies/${id}`);
}

/**
 * Clear cached movie lists and genres.
 * Call after an admin creates, updates, or deletes a movie.
 */
export function clearMoviesCache(): void {
  movieCache.clear();
  movieGenresCache = null;
}

export async function getRelatedMovies(
  id: string,
): Promise<{
  success: boolean;
  count: number;
  movies: Movie[];
}> {
  return apiFetch(`/movies/${id}/related`);
}
