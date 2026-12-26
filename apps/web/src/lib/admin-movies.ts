
import { apiFetch } from "./api";

export interface AdminMovie {
    id: string;
    title: string;
    description?: string | null;
    releaseDate?: string | null;
    duration?: number | null;
    genre?: string | null;
    posterUrl?: string | null;
    trailerUrl?: string;
    rating?: number | null;
    views?: number;
}

export interface AdminMoviesResponse {
    success: boolean;
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    movies: AdminMovie[];
}

export interface MovieInput {
    title: string;
    description?: string;
    releaseDate?: string;
    duration?: number;
    genre?: string;
    posterUrl?: string;
    trailerUrl?: string;
    rating?: number;
}

export interface MovieMutationResponse {
    success: boolean;
    message: string;
    movieId?: string;
    previewCleanup?: "deleted" | "failed" | "not_required";
}

export interface YouTubeTrailer {
    videoId: string;
    title: string;
    description: string;
    channelTitle: string;
    publishedAt: string;
    thumbnail: string | null;
    youtubeUrl: string;
    embedUrl: string;
}

export interface YouTubeTrailerSearchResponse {
    query: string;
    results: YouTubeTrailer[];
}

export async function getAdminMovies(
    page = 1,
    limit = 20,
    search = ""
): Promise<AdminMoviesResponse> {
    const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
    });

    if (search.trim()) {
        params.set("search", search.trim());
    }

    return apiFetch<AdminMoviesResponse>(
        `/movies?${params.toString()}`
    );
}

export async function createAdminMovie(
    movie: MovieInput
): Promise<MovieMutationResponse> {
    return apiFetch<MovieMutationResponse>("/movies", {
        method: "POST",
        body: JSON.stringify(movie),
    });
}

export async function updateAdminMovie(
    id: string,
    movie: Partial<MovieInput>
): Promise<MovieMutationResponse> {
    return apiFetch<MovieMutationResponse>(
        `/movies/${encodeURIComponent(id)}`,
        {
            method: "PATCH",
            body: JSON.stringify(movie),
        }
    );
}

export async function deleteAdminMovie(
    id: string
): Promise<MovieMutationResponse> {
    return apiFetch<MovieMutationResponse>(
        `/movies/${encodeURIComponent(id)}`,
        {
            method: "DELETE",
        }
    );
}

// Search YouTube trailers through the authenticated CINPLEX backend.
export async function searchYouTubeTrailers(
    title: string,
    year?: string
): Promise<YouTubeTrailerSearchResponse> {
    const params = new URLSearchParams({
        title: title.trim(),
    });

    if (year?.trim()) {
        params.set("year", year.trim());
    }

    return apiFetch<YouTubeTrailerSearchResponse>(
        `/movies/youtube-trailers/search?${params.toString()}`
    );
}
