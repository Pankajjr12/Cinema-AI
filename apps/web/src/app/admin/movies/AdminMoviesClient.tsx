"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import {
  Film,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Loader2,
  RefreshCw,
  ImageOff,
  PlayCircle,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";

import {
  getAdminMovies,
  createAdminMovie,
  updateAdminMovie,
  deleteAdminMovie,
  searchYouTubeTrailers,
  type AdminMovie,
  type MovieInput,
  type YouTubeTrailer,
} from "@/lib/admin-movies";

import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminLoading from "@/components/admin/AdminLoading";
import AdminError from "@/components/admin/AdminError";

const PAGE_SIZE = 10;

const EMPTY_FORM: MovieInput = {
  title: "",
  description: "",
  releaseDate: "",
  duration: undefined,
  genre: "",
  posterUrl: "",
  trailerUrl: "",
  rating: undefined,
};

function isValidYouTubeUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");

    if (host === "youtu.be") {
      const videoId = url.pathname.split("/").filter(Boolean)[0];
      return Boolean(videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId));
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com"
    ) {
      const videoId =
        url.searchParams.get("v") ||
        url.pathname.match(/^\/(?:embed|shorts)\/([a-zA-Z0-9_-]{11})/)?.[1];

      return Boolean(videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId));
    }

    return false;
  } catch {
    return false;
  }
}

function getYouTubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&playsinline=1`;
}

export default function AdminMoviesPage() {
  const [movies, setMovies] = useState<AdminMovie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMovie, setEditingMovie] = useState<AdminMovie | null>(null);
  const [form, setForm] = useState<MovieInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // YouTube trailer search state
  const [trailerResults, setTrailerResults] = useState<YouTubeTrailer[]>([]);
  const [searchingTrailers, setSearchingTrailers] = useState(false);
  const [previewTrailer, setPreviewTrailer] = useState<YouTubeTrailer | null>(
    null
  );
  const [approvedTrailerId, setApprovedTrailerId] = useState<string | null>(
    null
  );

  const loadMovies = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await getAdminMovies(page, PAGE_SIZE, search);

      setMovies(response.movies);
      setTotal(response.total);
      setTotalPages(Math.max(1, response.totalPages));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to load movies.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const timer = window.setTimeout(
      () => {
        void loadMovies();
      },
      search ? 350 : 0
    );

    return () => window.clearTimeout(timer);
  }, [loadMovies, search]);

  function resetTrailerSearch() {
    setTrailerResults([]);
    setPreviewTrailer(null);
    setApprovedTrailerId(null);
    setSearchingTrailers(false);
  }

  function openAddModal() {
    setEditingMovie(null);
    setForm({ ...EMPTY_FORM });
    resetTrailerSearch();
    setModalOpen(true);
  }

  function openEditModal(movie: AdminMovie) {
    setEditingMovie(movie);

    setForm({
      title: movie.title,
      description: movie.description ?? "",
      releaseDate: movie.releaseDate ? movie.releaseDate.slice(0, 10) : "",
      duration: movie.duration ?? undefined,
      genre: movie.genre ?? "",
      posterUrl: movie.posterUrl ?? "",
      trailerUrl: movie.trailerUrl ?? "",
      rating: movie.rating ?? undefined,
    });

    resetTrailerSearch();
    setModalOpen(true);
  }

  function closeModal() {
    if (saving || searchingTrailers) return;

    setModalOpen(false);
    setEditingMovie(null);
    setForm({ ...EMPTY_FORM });
    resetTrailerSearch();
  }

  function updateField<K extends keyof MovieInput>(
    field: K,
    value: MovieInput[K]
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    if (field === "title" || field === "releaseDate") {
      setTrailerResults([]);
      setPreviewTrailer(null);
      setApprovedTrailerId(null);
    }

    if (field === "trailerUrl") {
      setApprovedTrailerId(null);
    }
  }

  async function handleYouTubeSearch() {
    const title = form.title.trim();

    if (!title) {
      toast.error("Enter a movie title before searching.");
      return;
    }

    const year = form.releaseDate?.slice(0, 4);

    setSearchingTrailers(true);
    setTrailerResults([]);
    setPreviewTrailer(null);
    setApprovedTrailerId(null);

    try {
      const response = await searchYouTubeTrailers(title, year);

      setTrailerResults(response.results ?? []);

      if (response.results.length === 0) {
        toast.info("No YouTube trailers found. Try another movie title.");
      } else {
        toast.success(
          `Found ${response.results.length} possible trailers. Review and select the correct one.`
        );
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to search YouTube trailers."
      );
    } finally {
      setSearchingTrailers(false);
    }
  }

  function handleTrailerPreview(trailer: YouTubeTrailer) {
    setPreviewTrailer(trailer);
  }

  function handleApproveTrailer(trailer: YouTubeTrailer) {
    if (!trailer.videoId || !trailer.youtubeUrl) {
      toast.error("This trailer does not have a valid YouTube video.");
      return;
    }

    updateField("trailerUrl", trailer.youtubeUrl);
    setApprovedTrailerId(trailer.videoId);
    setPreviewTrailer(trailer);

    toast.success("Trailer approved. Save the movie to apply your selection.");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.title.trim()) {
      toast.error("Movie title is required.");
      return;
    }

    const trailerUrl = form.trailerUrl?.trim() || "";

    if (trailerUrl && !isValidYouTubeUrl(trailerUrl)) {
      toast.error("Enter a valid YouTube trailer URL.");
      return;
    }

    const payload: MovieInput = {
      title: form.title.trim(),
      description: form.description?.trim() || undefined,
      releaseDate: form.releaseDate || undefined,
      duration: form.duration,
      genre: form.genre?.trim() || undefined,
      posterUrl: form.posterUrl?.trim() || undefined,
      trailerUrl: trailerUrl || undefined,
      rating: form.rating,
    };

    setSaving(true);

    try {
      if (editingMovie) {
        await updateAdminMovie(editingMovie.id, payload);
        toast.success("Movie updated successfully.");
      } else {
        await createAdminMovie(payload);
        toast.success("Movie created successfully.");
      }

      setModalOpen(false);
      setEditingMovie(null);
      setForm({ ...EMPTY_FORM });
      resetTrailerSearch();

      if (!editingMovie && page !== 1) {
        setPage(1);
      } else {
        await loadMovies();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to save movie.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(movie: AdminMovie) {
    const confirmed = window.confirm(
      `Delete "${movie.title}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(movie.id);

    try {
      await deleteAdminMovie(movie.id);
      toast.success("Movie deleted successfully.");

      if (movies.length === 1 && page > 1) {
        setPage((previous) => previous - 1);
      } else {
        await loadMovies();
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to delete movie."
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Movies Management"
        description="Add, edit, search and manage your CINPLEX movie catalogue."
        action={
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500"
          >
            <Plus size={18} />
            Add Movie
          </button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="flex items-center gap-3 text-gray-400">
            <Film size={19} />
            <span className="text-sm">Total Movies</span>
          </div>
          <p className="mt-3 text-3xl font-bold text-white">{total}</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="flex items-center gap-3 text-gray-400">
            <Search size={19} />
            <span className="text-sm">Current Page</span>
          </div>
          <p className="mt-3 text-3xl font-bold text-white">
            {page} <span className="text-lg text-gray-500">/ {totalPages}</span>
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search movies by title..."
              className="w-full rounded-xl border border-white/10 bg-black/20 py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-violet-500"
            />
          </div>

          <button
            onClick={() => void loadMovies()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <AdminLoading message="Loading movies..." />
      ) : error ? (
        <AdminError message={error} onRetry={() => void loadMovies()} />
      ) : movies.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-16 text-center">
          <Film size={42} className="mx-auto text-gray-600" />
          <h3 className="mt-4 text-lg font-semibold text-white">
            No movies found
          </h3>
          <p className="mt-2 text-sm text-gray-400">
            {search
              ? "Try another search term."
              : "Add your first movie to the catalogue."}
          </p>
          {!search && (
            <button
              onClick={openAddModal}
              className="mt-5 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-500"
            >
              Add your first movie
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="border-b border-white/10 bg-white/[0.03]">
                  <tr className="text-xs uppercase tracking-wider text-gray-500">
                    <th className="px-5 py-4">Movie</th>
                    <th className="px-5 py-4">Genre</th>
                    <th className="px-5 py-4">Release Date</th>
                    <th className="px-5 py-4">Rating</th>
                    <th className="px-5 py-4">Duration</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                  {movies.map((movie) => (
                    <tr
                      key={movie.id}
                      className="transition hover:bg-white/[0.025]"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="relative flex h-16 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white/5">
                            {movie.posterUrl ? (
                              <Image
                                src={movie.posterUrl}
                                alt={movie.title}
                                fill
                                unoptimized
                                sizes="48px"
                                className="object-cover"
                              />
                            ) : (
                              <ImageOff size={19} className="text-gray-600" />
                            )}
                          </div>

                          <div className="min-w-0">
                            <p className="max-w-xs truncate font-semibold text-white">
                              {movie.title}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                              {movie.id.slice(0, 8)}...
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-300">
                        {movie.genre || "—"}
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-300">
                        {movie.releaseDate
                          ? new Date(movie.releaseDate).toLocaleDateString()
                          : "—"}
                      </td>

                      <td className="px-5 py-4 text-sm text-amber-400">
                        {movie.rating != null ? `★ ${movie.rating}` : "—"}
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-300">
                        {movie.duration ? `${movie.duration} min` : "—"}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openEditModal(movie)}
                            title="Edit movie"
                            aria-label={`Edit ${movie.title}`}
                            className="rounded-lg border border-white/10 p-2.5 text-gray-300 transition hover:border-violet-500/40 hover:bg-violet-500/10 hover:text-violet-300"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            onClick={() => void handleDelete(movie)}
                            disabled={deletingId === movie.id}
                            title="Delete movie"
                            aria-label={`Delete ${movie.title}`}
                            className="rounded-lg border border-white/10 p-2.5 text-gray-300 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
                          >
                            {deletingId === movie.id ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : (
                              <Trash2 size={16} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <p className="text-sm text-gray-500">
              Showing {Math.min((page - 1) * PAGE_SIZE + 1, total)}–
              {Math.min(page * PAGE_SIZE, total)} of {total} movies
            </p>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((previous) => Math.max(1, previous - 1))}
                disabled={page <= 1 || loading}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="px-2 text-sm text-gray-400">
                {page} / {totalPages}
              </span>

              <button
                onClick={() =>
                  setPage((previous) => Math.min(totalPages, previous + 1))
                }
                disabled={page >= totalPages || loading}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-gray-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="my-8 w-full max-w-3xl rounded-2xl border border-white/10 bg-[#11121a] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-white">
                  {editingMovie ? "Edit Movie" : "Add New Movie"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Enter movie information and select its official trailer.
                </p>
              </div>

              <button
                onClick={closeModal}
                disabled={saving || searchingTrailers}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Movie Title *
                </label>
                <input
                  required
                  maxLength={255}
                  value={form.title}
                  onChange={(event) => updateField("title", event.target.value)}
                  placeholder="Enter movie title"
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Description
                </label>
                <textarea
                  rows={4}
                  maxLength={2000}
                  value={form.description ?? ""}
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                  placeholder="Write a movie description..."
                  className="w-full resize-y rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-300">
                    Release Date
                  </label>
                  <input
                    type="date"
                    value={form.releaseDate ?? ""}
                    onChange={(event) =>
                      updateField("releaseDate", event.target.value)
                    }
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-300">
                    Duration (minutes)
                  </label>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={form.duration ?? ""}
                    onChange={(event) =>
                      updateField(
                        "duration",
                        event.target.value
                          ? Number(event.target.value)
                          : undefined
                      )
                    }
                    placeholder="120"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-300">
                    Genre
                  </label>
                  <input
                    maxLength={100}
                    value={form.genre ?? ""}
                    onChange={(event) =>
                      updateField("genre", event.target.value)
                    }
                    placeholder="Action, Drama, Thriller"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-300">
                    Rating (0–10)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step={0.1}
                    value={form.rating ?? ""}
                    onChange={(event) =>
                      updateField(
                        "rating",
                        event.target.value
                          ? Number(event.target.value)
                          : undefined
                      )
                    }
                    placeholder="8.5"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Poster Image URL
                </label>
                <input
                  type="url"
                  value={form.posterUrl ?? ""}
                  onChange={(event) =>
                    updateField("posterUrl", event.target.value)
                  }
                  placeholder="https://image.tmdb.org/t/p/w500/..."
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
                />

                {form.posterUrl && (
                  <div className="mt-3 flex items-start gap-4">
                    <div className="relative h-36 w-24 shrink-0 overflow-hidden rounded-lg bg-white/5">
                      <img
                        src={form.posterUrl}
                        alt="Poster preview"
                        className="h-full w-full object-cover"
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                        }}
                      />
                    </div>
                    <p className="text-xs text-gray-500">
                      Poster preview. Use a publicly accessible image URL.
                    </p>
                  </div>
                )}
              </div>

              {/* YouTube trailer discovery */}
              <section className="space-y-4 rounded-2xl border border-red-500/20 bg-red-500/[0.04] p-5">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-red-500/10 p-3 text-red-400">
                    <Film size={23} />
                  </div>

                  <div>
                    <h3 className="font-semibold text-white">
                      YouTube Trailer Finder
                    </h3>
                    <p className="text-xs text-gray-400">
                      Search for trailers matching this movie.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleYouTubeSearch()}
                  disabled={searchingTrailers || !form.title.trim()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  {searchingTrailers ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <Search size={17} />
                  )}
                  {searchingTrailers
                    ? "Searching YouTube..."
                    : "Find Movie Trailers"}
                </button>

                <p className="text-xs leading-5 text-gray-500">
                  Search uses the movie title and release year. Results can
                  include unofficial or unrelated videos, so always preview and
                  approve the correct trailer.
                </p>

                {trailerResults.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-white">
                        Search Results
                      </h4>
                      <span className="text-xs text-gray-500">
                        {trailerResults.length} videos found
                      </span>
                    </div>

                    <div className="grid gap-3">
                      {trailerResults.map((trailer) => {
                        const approved = approvedTrailerId === trailer.videoId;

                        const previewing =
                          previewTrailer?.videoId === trailer.videoId;

                        return (
                          <div
                            key={trailer.videoId}
                            className={`overflow-hidden rounded-xl border transition ${
                              approved
                                ? "border-green-500/50 bg-green-500/[0.06]"
                                : previewing
                                ? "border-violet-500/50 bg-violet-500/[0.05]"
                                : "border-white/10 bg-black/20"
                            }`}
                          >
                            <div className="flex flex-col gap-3 p-3 sm:flex-row">
                              <button
                                type="button"
                                onClick={() => handleTrailerPreview(trailer)}
                                className="group relative aspect-video w-full shrink-0 overflow-hidden rounded-lg bg-black sm:w-44"
                                aria-label={`Preview ${trailer.title}`}
                              >
                                {trailer.thumbnail ? (
                                  <img
                                    src={trailer.thumbnail}
                                    alt={trailer.title}
                                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                  />
                                ) : (
                                  <div className="flex h-full items-center justify-center">
                                    <Film size={35} className="text-gray-500" />
                                  </div>
                                )}

                                <span className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/45">
                                  <PlayCircle
                                    size={42}
                                    className="text-white drop-shadow-lg"
                                  />
                                </span>
                              </button>

                              <div className="flex min-w-0 flex-1 flex-col">
                                <h5 className="line-clamp-2 text-sm font-semibold text-white">
                                  {trailer.title}
                                </h5>

                                <p className="mt-2 text-xs text-gray-400">
                                  Channel: {trailer.channelTitle}
                                </p>

                                <p className="mt-1 text-xs text-gray-500">
                                  Published:{" "}
                                  {trailer.publishedAt
                                    ? new Date(
                                        trailer.publishedAt
                                      ).toLocaleDateString()
                                    : "Unknown"}
                                </p>

                                <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleTrailerPreview(trailer)
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-gray-300 transition hover:bg-white/10"
                                  >
                                    <PlayCircle size={14} />
                                    Preview
                                  </button>

                                  <a
                                    href={trailer.youtubeUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-400 transition hover:bg-white/10"
                                  >
                                    <ExternalLink size={13} />
                                    YouTube
                                  </a>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleApproveTrailer(trailer)
                                    }
                                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                                      approved
                                        ? "bg-green-500/15 text-green-400"
                                        : "bg-violet-600 text-white hover:bg-violet-500"
                                    }`}
                                  >
                                    <CheckCircle2 size={14} />
                                    {approved ? "Approved" : "Approve Trailer"}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {previewTrailer && (
                  <div className="space-y-3 rounded-xl border border-white/10 bg-black/30 p-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wider text-violet-400">
                          Trailer Preview
                        </p>
                        <p className="mt-1 truncate text-sm font-medium text-white">
                          {previewTrailer.title}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setPreviewTrailer(null)}
                        className="shrink-0 rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white"
                        aria-label="Close trailer preview"
                      >
                        <X size={17} />
                      </button>
                    </div>

                    <div className="aspect-video overflow-hidden rounded-lg bg-black">
                      <iframe
                        key={previewTrailer.videoId}
                        src={getYouTubeEmbedUrl(previewTrailer.videoId)}
                        title={`Trailer preview: ${previewTrailer.title}`}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                      />
                    </div>

                    {approvedTrailerId === previewTrailer.videoId && (
                      <p className="flex items-center gap-2 text-xs font-medium text-green-400">
                        <CheckCircle2 size={15} />
                        This trailer is approved and selected for this movie.
                      </p>
                    )}
                  </div>
                )}

                {approvedTrailerId && (
                  <div className="flex items-start gap-2 rounded-xl border border-green-500/20 bg-green-500/[0.06] p-3">
                    <CheckCircle2
                      size={17}
                      className="mt-0.5 shrink-0 text-green-400"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-green-400">
                        Trailer approved
                      </p>
                      <p className="mt-1 break-all text-xs text-gray-400">
                        {form.trailerUrl}
                      </p>
                      <p className="mt-2 text-xs text-gray-500">
                        Click Save below to store this trailer in the movie
                        record.
                      </p>
                    </div>
                  </div>
                )}
              </section>

              {/* Manual trailer URL fallback */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  YouTube Movie Trailer URL
                </label>

                <input
                  type="url"
                  value={form.trailerUrl ?? ""}
                  onChange={(event) =>
                    updateField("trailerUrl", event.target.value)
                  }
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
                />

                <p className="mt-2 text-xs text-gray-500">
                  You can also paste a verified YouTube URL manually.
                </p>

                {form.trailerUrl?.trim() && (
                  <p
                    className={`mt-2 text-xs ${
                      isValidYouTubeUrl(form.trailerUrl.trim())
                        ? "text-green-400"
                        : "text-amber-400"
                    }`}
                  >
                    {isValidYouTubeUrl(form.trailerUrl.trim())
                      ? "✓ YouTube URL format verified."
                      : "Enter a valid YouTube video URL."}
                  </p>
                )}
              </div>

              <div className="flex flex-col-reverse justify-end gap-3 border-t border-white/10 pt-5 sm:flex-row">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving || searchingTrailers}
                  className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || searchingTrailers}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving && <Loader2 size={17} className="animate-spin" />}
                  {saving
                    ? "Saving..."
                    : editingMovie
                    ? "Save Changes"
                    : "Create Movie"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
