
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

  // Movie preview thumbnail image
  previewUrl?: string | null;

  // Existing preview metadata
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

export async function getMovies(
  page = 1,
  limit = 20,
): Promise<MoviesResponse> {
  return apiFetch<MoviesResponse>(
    `/movies?page=${page}&limit=${limit}`,
  );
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
