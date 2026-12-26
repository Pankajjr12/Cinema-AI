"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  MessageSquare,
  Star,
  Send,
  Loader2,
  Pencil,
  Trash2,
  X,
  Check,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  UserRound,
  CalendarDays,
  LockKeyhole,
} from "lucide-react";
import { toast } from "sonner";

import { apiFetch } from "@/lib/api";
import { getAccessToken } from "@/lib/auth";

interface Review {
  id: string;
  userId: string;
  userName: string;
  rating: number;
  reviewText: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ReviewsResponse {
  success: boolean;
  summary: {
    averageRating: number;
    totalReviews: number;
  };
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  reviews: Review[];
}

interface MyReviewResponse {
  success: boolean;
  review: Review;
}

interface MovieReviewsProps {
  movieId: string;
}

const RATING_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function MovieReviews({ movieId }: MovieReviewsProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);

  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [ratingFilter, setRatingFilter] = useState("");

  const [selectedRating, setSelectedRating] = useState(0);
  const [reviewText, setReviewText] = useState("");

  const [myReview, setMyReview] = useState<Review | null>(null);
  const [editing, setEditing] = useState(false);
  const [editRating, setEditRating] = useState(0);
  const [editText, setEditText] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [authenticated, setAuthenticated] = useState(false);

  const loadReviews = useCallback(
    async (
      targetPage = page,
      targetSort = sortOrder,
      targetFilter = ratingFilter
    ) => {
      setLoading(true);
      setError("");

      try {
        const query = new URLSearchParams({
          page: String(targetPage),
          limit: "10",
          sortOrder: targetSort,
        });

        if (targetFilter) {
          query.set("rating", targetFilter);
        }

        const response = await apiFetch<ReviewsResponse>(
          `/reviews/movie/${movieId}?${query.toString()}`
        );

        setReviews(response.reviews ?? []);
        setAverageRating(Number(response.summary?.averageRating ?? 0));
        setTotalReviews(Number(response.summary?.totalReviews ?? 0));
        setTotalPages(Number(response.pagination?.totalPages ?? 0));
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load reviews."
        );
      } finally {
        setLoading(false);
      }
    },
    [movieId, page, sortOrder, ratingFilter]
  );

  const loadMyReview = useCallback(async () => {
    const token = getAccessToken();

    setAuthenticated(Boolean(token));

    if (!token) {
      setMyReview(null);
      return;
    }

    try {
      const response = await apiFetch<MyReviewResponse>(
        `/reviews/my/${movieId}`
      );

      setMyReview(response.review ?? null);
    } catch {
      setMyReview(null);
    }
  }, [movieId]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  useEffect(() => {
    void loadMyReview();

    const handleAuthChange = () => {
      void loadMyReview();
    };

    window.addEventListener("cinplex-auth-changed", handleAuthChange);

    return () => {
      window.removeEventListener("cinplex-auth-changed", handleAuthChange);
    };
  }, [loadMyReview]);

  const resetMessages = () => {
    setError("");
  };

  const formatDate = (date: string) => {
    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return "Recently";
    }

    return parsed.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    resetMessages();

    if (!getAccessToken()) {
      setAuthenticated(false);
      toast.error("Login required", {
        description: "Please log in to write a review.",
      });
      return;
    }

    if (selectedRating < 1 || selectedRating > 10) {
      toast.warning("Select a rating", {
        description: "Please select a rating from 1 to 10.",
      });
      return;
    }

    if (reviewText.trim().length > 5000) {
      toast.error("Review too long", {
        description: "Your review cannot exceed 5,000 characters.",
      });
      return;
    }

    setSubmitting(true);

    const loadingToast = toast.loading("Publishing your review...");

    try {
      await apiFetch(`/reviews/${movieId}`, {
        method: "POST",
        body: JSON.stringify({
          rating: selectedRating,
          reviewText: reviewText.trim(),
        }),
      });

      setSelectedRating(0);
      setReviewText("");
      setPage(1);
      setRatingFilter("");
      setSortOrder("desc");

      toast.success("Review published!", {
        id: loadingToast,
        description: "Your thoughts have been shared with the community.",
      });

      await loadMyReview();
      await loadReviews(1, "desc", "");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to publish your review.";

      setError(message);

      toast.error("Unable to publish review", {
        id: loadingToast,
        description: message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const startEditing = () => {
    if (!myReview) return;

    setEditing(true);
    setEditRating(myReview.rating);
    setEditText(myReview.reviewText ?? "");
    resetMessages();
  };

  const cancelEditing = () => {
    setEditing(false);
    setEditRating(0);
    setEditText("");
  };

  const handleUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    resetMessages();

    if (!myReview) return;

    if (editRating < 1 || editRating > 10) {
      toast.warning("Select a rating", {
        description: "Please select a rating from 1 to 10.",
      });
      return;
    }

    if (editText.trim().length > 5000) {
      toast.error("Review too long", {
        description: "Your review cannot exceed 5,000 characters.",
      });
      return;
    }

    setSubmitting(true);

    const loadingToast = toast.loading("Updating your review...");

    try {
      await apiFetch(`/reviews/${myReview.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          rating: editRating,
          reviewText: editText.trim(),
        }),
      });

      setEditing(false);

      toast.success("Review updated!", {
        id: loadingToast,
        description: "Your changes have been saved successfully.",
      });

      await loadMyReview();
      await loadReviews();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to update your review.";

      setError(message);

      toast.error("Unable to update review", {
        id: loadingToast,
        description: message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const deleteReview = async () => {
    if (!myReview || deleting) return;

    resetMessages();
    setDeleting(true);

    const loadingToast = toast.loading("Deleting your review...");

    try {
      await apiFetch(`/reviews/${myReview.id}`, {
        method: "DELETE",
      });

      setMyReview(null);
      setEditing(false);

      toast.success("Review deleted successfully", {
        id: loadingToast,
        description: "Your review has been removed.",
      });

      await loadReviews();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to delete your review.";

      setError(message);

      toast.error("Unable to delete review", {
        id: loadingToast,
        description: message,
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleDelete = () => {
    if (!myReview || deleting) return;

    toast("Delete your review?", {
      description: "This action cannot be undone.",
      duration: 10000,
      action: {
        label: "Delete",
        onClick: () => {
          void deleteReview();
        },
      },
      cancel: {
        label: "Cancel",
        onClick: () => {},
      },
    });
  };

  const handleFilterChange = (value: string) => {
    setRatingFilter(value);
    setPage(1);
    resetMessages();
  };

  const handleSortChange = (value: "desc" | "asc") => {
    setSortOrder(value);
    setPage(1);
    resetMessages();
  };

  const RatingSelector = ({
    value,
    onChange,
  }: {
    value: number;
    onChange: (rating: number) => void;
  }) => (
    <div>
      <div className="flex flex-wrap gap-2">
        {RATING_OPTIONS.map((rating) => (
          <button
            key={rating}
            type="button"
            onClick={() => onChange(rating)}
            aria-label={`Rate ${rating} out of 10`}
            aria-pressed={value === rating}
            className={`flex h-10 w-10 items-center justify-center rounded-xl border text-sm font-bold transition ${
              value === rating
                ? "border-[#d78ba4] bg-gradient-to-br from-[#571d35] to-[#a94765] text-white shadow-lg shadow-[#a94765]/20"
                : "border-white/10 bg-white/[0.04] text-gray-400 hover:border-[#a94765]/60 hover:bg-[#a94765]/10 hover:text-white"
            }`}
          >
            {rating}
          </button>
        ))}
      </div>

      <p className="mt-3 text-xs text-gray-500">
        {value > 0 ? `You selected ${value} out of 10` : "Select your rating"}
      </p>
    </div>
  );

  return (
    <section className="mt-14 border-t border-white/10 pt-12">
      <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-[#d78ba4]">
            <MessageSquare size={16} />
            Community
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Audience Reviews
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            Share your thoughts and see what other movie lovers think.
          </p>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#a94765]/15 text-[#e5a2b8]">
            <Star size={25} fill="currentColor" />
          </div>

          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-white">
                {averageRating.toFixed(1)}
              </span>
              <span className="text-sm text-gray-500">/ 10</span>
            </div>
            <p className="text-xs text-gray-400">
              {totalReviews} {totalReviews === 1 ? "review" : "reviews"}
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          <X size={17} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {authenticated && myReview && !editing && (
        <div className="mb-8 rounded-2xl border border-[#a94765]/30 bg-gradient-to-br from-[#a94765]/10 to-transparent p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#e5a2b8]">
                Your review
              </p>
              <h3 className="mt-1 text-lg font-bold text-white">
                You have reviewed this movie
              </h3>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={startEditing}
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.06] px-3 py-2 text-sm font-medium text-gray-200 transition hover:bg-white/10"
              >
                <Pencil size={14} />
                Edit
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
              >
                {deleting ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Trash2 size={14} />
                )}
                Delete
              </button>
            </div>
          </div>

          <div className="mb-3 flex items-center gap-2">
            <span className="text-lg font-bold text-white">
              {myReview.rating}/10
            </span>
            <div className="flex gap-0.5 text-[#e5a2b8]">
              {Array.from({ length: 10 }, (_, index) => (
                <Star
                  key={index}
                  size={13}
                  fill={index < myReview.rating ? "currentColor" : "none"}
                  className={index < myReview.rating ? "" : "text-gray-600"}
                />
              ))}
            </div>
          </div>

          {myReview.reviewText && (
            <p className="whitespace-pre-wrap text-sm leading-7 text-gray-300">
              {myReview.reviewText}
            </p>
          )}
        </div>
      )}

      {editing && myReview && (
        <form
          onSubmit={handleUpdate}
          className="mb-8 rounded-2xl border border-[#a94765]/30 bg-white/[0.035] p-5 sm:p-6"
        >
          <div className="mb-5 flex items-center justify-between">
            <h3 className="text-lg font-bold text-white">Edit your review</h3>
            <button
              type="button"
              onClick={cancelEditing}
              className="rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"
              aria-label="Cancel editing"
            >
              <X size={18} />
            </button>
          </div>

          <label className="mb-3 block text-sm font-medium text-gray-300">
            Your rating
          </label>

          <RatingSelector value={editRating} onChange={setEditRating} />

          <label
            htmlFor="edit-review-text"
            className="mb-2 mt-6 block text-sm font-medium text-gray-300"
          >
            Your thoughts
          </label>

          <textarea
            id="edit-review-text"
            value={editText}
            onChange={(event) => setEditText(event.target.value)}
            maxLength={5000}
            rows={5}
            placeholder="Update your thoughts about this movie..."
            className="w-full resize-y rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-gray-600 focus:border-[#a94765]/70"
          />

          <div className="mt-2 text-right text-xs text-gray-500">
            {editText.length}/5000
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#873451] to-[#b85b79] px-5 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Check size={16} />
              )}
              Save changes
            </button>

            <button
              type="button"
              onClick={cancelEditing}
              className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-gray-300 transition hover:bg-white/[0.06]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {!myReview && authenticated && !editing && (
        <form
          onSubmit={handleSubmit}
          className="mb-8 rounded-2xl border border-white/10 bg-white/[0.035] p-5 sm:p-6"
        >
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#a94765]/15 text-[#e5a2b8]">
              <Send size={18} />
            </div>
            <div>
              <h3 className="font-bold text-white">Write a review</h3>
              <p className="text-xs text-gray-500">
                Your opinion helps other movie lovers.
              </p>
            </div>
          </div>

          <label className="mb-3 block text-sm font-medium text-gray-300">
            How would you rate this movie?
          </label>

          <RatingSelector value={selectedRating} onChange={setSelectedRating} />

          <label
            htmlFor="new-review-text"
            className="mb-2 mt-6 block text-sm font-medium text-gray-300"
          >
            Your review <span className="text-gray-500">(optional)</span>
          </label>

          <textarea
            id="new-review-text"
            value={reviewText}
            onChange={(event) => setReviewText(event.target.value)}
            maxLength={5000}
            rows={5}
            placeholder="What did you think about the story, performances, visuals..."
            className="w-full resize-y rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-gray-600 focus:border-[#a94765]/70"
          />

          <div className="mt-2 text-right text-xs text-gray-500">
            {reviewText.length}/5000
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#873451] to-[#b85b79] px-5 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Send size={16} />
            )}
            Publish review
          </button>
        </form>
      )}

      {!authenticated && (
        <div className="mb-8 flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.035] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-gray-300">
              <LockKeyhole size={19} />
            </div>
            <div>
              <h3 className="font-bold text-white">Join the conversation</h3>
              <p className="mt-1 text-sm text-gray-400">
                Log in to rate this movie and share your review.
              </p>
            </div>
          </div>

          <a
            href="/login"
            className="inline-flex shrink-0 items-center justify-center rounded-xl border border-[#a94765]/40 bg-[#a94765]/10 px-5 py-3 text-sm font-semibold text-[#e5a2b8] transition hover:bg-[#a94765]/20"
          >
            Log in
          </a>
        </div>
      )}

      <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-lg font-bold text-white">What viewers say</h3>
          <p className="mt-1 text-xs text-gray-500">
            {totalReviews} total {totalReviews === 1 ? "review" : "reviews"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <SlidersHorizontal size={14} />
            Filter
          </div>

          <select
            value={ratingFilter}
            onChange={(event) => handleFilterChange(event.target.value)}
            className="rounded-lg border border-white/10 bg-[#171219] px-3 py-2 text-xs text-gray-300 outline-none focus:border-[#a94765]/60"
            aria-label="Filter reviews by rating"
          >
            <option value="">All ratings</option>
            {RATING_OPTIONS.map((rating) => (
              <option key={rating} value={String(rating)}>
                {rating}/10
              </option>
            ))}
          </select>

          <select
            value={sortOrder}
            onChange={(event) =>
              handleSortChange(event.target.value as "desc" | "asc")
            }
            className="rounded-lg border border-white/10 bg-[#171219] px-3 py-2 text-xs text-gray-300 outline-none focus:border-[#a94765]/60"
            aria-label="Sort reviews"
          >
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-48 items-center justify-center">
          <Loader2 size={28} className="animate-spin text-[#d78ba4]" />
        </div>
      ) : reviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-5 py-12 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.05] text-gray-500">
            <MessageSquare size={22} />
          </div>
          <h3 className="font-semibold text-white">No reviews yet</h3>
          <p className="mt-2 text-sm text-gray-500">
            {ratingFilter
              ? "No reviews match this rating filter."
              : "Be the first to share your thoughts about this movie."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => (
            <article
              key={review.id}
              className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 transition hover:border-white/15 sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-gray-300">
                    <UserRound size={18} />
                  </div>

                  <div className="min-w-0">
                    <h4 className="truncate text-sm font-semibold text-white">
                      {review.userName || "Cinema viewer"}
                    </h4>
                    <div className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
                      <CalendarDays size={12} />
                      {formatDate(review.createdAt)}
                      {review.updatedAt !== review.createdAt && (
                        <span className="text-gray-600">· Edited</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#d78ba4]/20 bg-[#a94765]/10 px-3 py-1.5">
                  <Star
                    size={14}
                    fill="currentColor"
                    className="text-[#e5a2b8]"
                  />
                  <span className="text-sm font-bold text-white">
                    {review.rating}/10
                  </span>
                </div>
              </div>

              {review.reviewText ? (
                <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-gray-300">
                  {review.reviewText}
                </p>
              ) : (
                <p className="mt-4 text-sm italic text-gray-500">
                  Rated without a written review.
                </p>
              )}
            </article>
          ))}
        </div>
      )}

      {!loading && totalPages > 1 && (
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-5">
          <p className="text-xs text-gray-500">
            Page <span className="font-semibold text-white">{page}</span> of{" "}
            <span className="font-semibold text-white">{totalPages}</span>
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-gray-300 transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronLeft size={15} />
              Previous
            </button>

            <button
              type="button"
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              disabled={page >= totalPages}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-gray-300 transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-30"
            >
              Next
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
