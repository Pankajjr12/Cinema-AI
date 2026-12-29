import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Star,
  Film,
  Sparkles,
  Clapperboard,
  ChevronRight,
  Play,
} from "lucide-react";

import MovieVideoPlayer from "@/components/movies/MovieVideoPlayer";
import { getMovieById, getRelatedMovies, type Movie } from "@/lib/movies";
import MovieActions from "@/components/movies/MovieActions";
import MovieReviews from "@/components/movies/MovieReviews";

interface MovieDetailsPageProps {
  params: Promise<{ id: string }>;
}

function LoadingMovie() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#050914] text-gray-400">
      <div className="text-center">
        <div className="mx-auto mb-5 h-14 w-14 animate-spin rounded-full border-4 border-white/10 border-t-[#a94765]" />
        <p className="text-sm font-medium tracking-wider">
          PREPARING YOUR CINEMATIC EXPERIENCE...
        </p>
      </div>
    </main>
  );
}

function MovieUnavailable({ message }: { message: string }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#050914] px-6 text-white">
      <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-white/10 bg-[#0d1626]">
        <Film size={48} className="text-[#a94765]" />
      </div>

      <h1 className="mt-7 text-3xl font-black">Movie unavailable</h1>

      <p className="mt-3 max-w-md text-center text-sm leading-7 text-gray-400">
        {message}
      </p>

      <Link
        href="/movies"
        className="mt-8 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#571d35] to-[#8b3452] px-7 py-3.5 text-sm font-bold transition hover:-translate-y-1 hover:brightness-125"
      >
        <ArrowLeft size={17} />
        Back to Movies
      </Link>
    </main>
  );
}

function MovieHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-40 border-b border-white/[0.07] bg-[#050914]/55 backdrop-blur-2xl">
      <nav className="mx-auto flex h-[72px] max-w-[1700px] items-center justify-between px-5 sm:px-8 md:px-12">
        <Link
          href="/"
          className="text-2xl font-black tracking-[-1.5px] md:text-3xl"
        >
          CIN<span className="text-[#a94765]">PLEX</span>
        </Link>

        <div className="hidden items-center gap-9 text-[10px] font-bold uppercase tracking-[2px] text-gray-300 md:flex">
          <Link href="/" className="transition hover:text-white">
            Home
          </Link>

          <Link href="/movies" className="text-[#d78ba4]">
            Movies
          </Link>
        </div>

        <Link
          href="/movies"
          className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-bold text-gray-200 transition hover:border-[#a94765]/50 hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft size={15} />
          <span>All Movies</span>
        </Link>
      </nav>
    </header>
  );
}

function RelatedMovies({ movies }: { movies: Movie[] }) {
  if (!movies.length) return null;

  return (
    <section className="bg-[#050914] px-5 pb-16 sm:px-8 md:px-12">
      <div className="mx-auto max-w-[1500px]">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="mb-3 flex items-center gap-3">
              <Sparkles size={17} className="text-[#d78ba4]" />
              <p className="text-[10px] font-bold uppercase tracking-[3px] text-[#d78ba4]">
                More to Discover
              </p>
            </div>

            <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              Related Movies<span className="text-[#a94765]">.</span>
            </h2>

            <p className="mt-2 text-sm text-gray-400">
              Discover more movies you might enjoy.
            </p>
          </div>

          <Link
            href="/movies"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#d78ba4] transition hover:text-white"
          >
            Explore All Movies
            <ChevronRight size={16} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {movies.slice(0, 6).map((movie) => {
            const date = movie.releaseDate ? new Date(movie.releaseDate) : null;

            const year =
              date && !Number.isNaN(date.getTime()) ? date.getFullYear() : null;

            return (
              <Link
                key={movie.id}
                href={`/movies/${movie.id}`}
                className="group min-w-0 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b1423] transition duration-500 hover:-translate-y-2 hover:border-[#a94765]/60 hover:shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
              >
                <div className="relative aspect-[2/3] overflow-hidden bg-[#111c2d]">
                  {movie.posterUrl ? (
                    <img
                      src={movie.posterUrl}
                      alt={`${movie.title} poster`}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <Film size={42} className="text-gray-600" />
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-[#050914] via-transparent to-black/10 opacity-90" />

                  <div className="absolute inset-0 flex items-center justify-center opacity-0 transition duration-300 group-hover:opacity-100">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/30 bg-[#8b3452]/90 shadow-xl backdrop-blur-md">
                      <Play size={19} fill="white" />
                    </div>
                  </div>

                  {movie.rating != null && (
                    <div className="absolute right-3 top-3 flex items-center gap-1 rounded-lg border border-white/15 bg-black/65 px-2 py-1.5 text-xs font-bold text-white backdrop-blur-md">
                      <Star
                        size={12}
                        className="fill-yellow-400 text-yellow-400"
                      />
                      {Number(movie.rating).toFixed(1)}
                    </div>
                  )}
                </div>

                <div className="p-3 sm:p-4">
                  <h3 className="line-clamp-2 min-h-10 text-sm font-bold leading-5 text-white transition group-hover:text-[#d78ba4] sm:text-base">
                    {movie.title}
                  </h3>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-gray-400">
                    {year && <span>{year}</span>}

                    {year && movie.duration != null && (
                      <span className="text-gray-600">·</span>
                    )}

                    {movie.duration != null && (
                      <span>{movie.duration} min</span>
                    )}
                  </div>

                  {movie.genre && (
                    <p className="mt-3 truncate text-[10px] font-semibold uppercase tracking-wider text-[#d78ba4]">
                      {movie.genre
                        .split(",")
                        .map((genre) => genre.trim())
                        .join(" · ")}
                    </p>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function MovieInformation({
  movie,
  relatedMovies,
}: {
  movie: Movie;
  relatedMovies: Movie[];
}) {
  const genres = (movie.genre ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const releaseDate = movie.releaseDate ? new Date(movie.releaseDate) : null;

  const validReleaseDate =
    releaseDate && !Number.isNaN(releaseDate.getTime()) ? releaseDate : null;

  const releaseYear = validReleaseDate ? validReleaseDate.getFullYear() : null;

  const formattedReleaseDate = validReleaseDate
    ? validReleaseDate.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "Release date unavailable";

  return (
    <main className="min-h-screen overflow-hidden bg-[#050914] text-white">
      <section className="relative isolate overflow-hidden">
        {movie.posterUrl && (
          <div
            className="absolute inset-0 -z-30 scale-110 animate-[cinemaZoom_30s_ease-in-out_infinite_alternate] bg-cover bg-center saturate-[0.75] brightness-[0.65]"
            style={{
              backgroundImage: `url("${movie.posterUrl}")`,
            }}
          />
        )}

        <div className="absolute inset-0 -z-20 bg-[#050914]/55 backdrop-blur-[2px]" />

        <div className="absolute inset-0 -z-20 bg-gradient-to-r from-[#050914]/95 via-[#050914]/75 via-55% to-[#050914]/35" />

        <div className="absolute inset-0 -z-20 bg-gradient-to-t from-[#050914] via-[#050914]/20 to-[#050914]/65" />

        <div className="pointer-events-none absolute -right-40 top-10 -z-10 h-[550px] w-[550px] rounded-full bg-[#29466d]/20 blur-[160px]" />

        <div className="pointer-events-none absolute -left-40 bottom-0 -z-10 h-[500px] w-[500px] rounded-full bg-[#7f2945]/15 blur-[160px]" />

        <MovieHeader />

        <div className="relative z-10 mx-auto flex min-h-screen max-w-[1700px] flex-col items-center gap-10 px-5 pb-16 pt-28 sm:px-8 lg:flex-row lg:items-center lg:gap-16 lg:px-12 lg:pt-28 xl:gap-20">
          <div className="w-full max-w-[270px] shrink-0 sm:max-w-[310px] md:max-w-[340px] lg:max-w-[350px] xl:max-w-[390px]">
            {movie.posterUrl ? (
              <div className="group relative">
                <div className="absolute -inset-5 rounded-[32px] bg-gradient-to-br from-[#29466d]/35 via-[#7f2945]/30 to-transparent opacity-70 blur-2xl transition duration-700 group-hover:opacity-100" />

                <div className="relative overflow-hidden rounded-2xl border border-white/20 shadow-[0_35px_90px_rgba(0,0,0,0.6)]">
                  <img
                    src={movie.posterUrl}
                    alt={`${movie.title} poster`}
                    className="aspect-[2/3] w-full object-cover transition duration-700 group-hover:scale-[1.035]"
                  />

                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
                </div>

                <div className="absolute -bottom-4 -right-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-gradient-to-br from-[#571d35] to-[#8b3452] shadow-xl shadow-black/40 sm:h-16 sm:w-16">
                  <Clapperboard size={27} />
                </div>
              </div>
            ) : (
              <div className="flex aspect-[2/3] items-center justify-center rounded-2xl border border-white/10 bg-[#0d1626]">
                <Film size={65} className="text-gray-500" />
              </div>
            )}

            <p className="mt-7 text-center text-[9px] font-bold uppercase tracking-[3px] text-white/40">
              CINPLEX MOVIE COLLECTION
            </p>
          </div>

          <div className="min-w-0 w-full max-w-none flex-1">
            <div className="mb-5 flex items-center gap-3">
              <Sparkles size={17} className="text-[#d78ba4]" />
              <p className="text-[10px] font-bold uppercase tracking-[3px] text-[#d78ba4] sm:text-xs sm:tracking-[4px]">
                Your Next Cinematic Experience
              </p>
            </div>

            <h1 className="max-w-5xl break-words text-4xl font-black leading-[1.08] tracking-[-1.5px] drop-shadow-2xl sm:text-5xl md:text-6xl lg:text-6xl xl:text-7xl">
              {movie.title}
              <span className="text-[#a94765]">.</span>
            </h1>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-gray-200">
              {releaseYear && (
                <span className="flex items-center gap-2">
                  <Calendar size={16} className="text-[#d78ba4]" />
                  {releaseYear}
                </span>
              )}

              {movie.duration != null && (
                <span className="flex items-center gap-2">
                  <Clock size={16} className="text-[#d78ba4]" />
                  {movie.duration} min
                </span>
              )}

              <span className="flex items-center gap-2">
                <Star size={17} className="fill-yellow-400 text-yellow-400" />

                <span className="font-bold text-white">
                  {movie.rating != null
                    ? Number(movie.rating).toFixed(1)
                    : "Not rated"}
                </span>
              </span>
            </div>

            <div className="my-7 h-px max-w-3xl bg-gradient-to-r from-[#a94765]/50 via-white/15 to-transparent" />

            {genres.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {genres.map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-white/15 bg-black/25 px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-gray-100 backdrop-blur-xl transition duration-300 hover:border-[#a94765]/70 hover:bg-[#35101f]/60"
                  >
                    {item}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-8 max-w-4xl">
              <div className="mb-3 flex items-center gap-3">
                <span className="h-6 w-1 rounded-full bg-[#a94765]" />
                <h2 className="text-lg font-black tracking-wide sm:text-xl">
                  About the Movie
                </h2>
              </div>

              <p className="text-sm leading-7 text-gray-200/85 sm:text-base sm:leading-8">
                {movie.description ||
                  "No description is currently available for this movie."}
              </p>
            </div>

            <div className="mt-6">
              <p className="text-[9px] font-bold uppercase tracking-[3px] text-gray-400">
                Release Date
              </p>

              <p className="mt-2 text-sm font-semibold text-gray-100">
                {formattedReleaseDate}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 sm:gap-4">
              <Link
                href="/movies"
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-5 text-sm font-bold text-white backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-[#a94765]/60 hover:bg-white/[0.12] sm:h-14 sm:px-7"
              >
                Explore More
                <ChevronRight size={17} />
              </Link>
            </div>

            <MovieActions movieId={movie.id} />
          </div>
        </div>

        <section className="relative z-20 w-full px-0 pb-16 sm:px-4 lg:px-8">
          <div className="mx-auto w-full min-w-0 max-w-none">
            <div className="mb-5 flex items-center gap-3">
              <span className="h-7 w-1 rounded-full bg-[#a94765]" />

              <div>
                <h2 className="text-lg font-black tracking-wide text-white sm:text-2xl">
                  Watch on CINPLEX
                </h2>

                <p className="mt-1 text-xs text-gray-400">
                  Enjoy your cinematic experience.
                </p>
              </div>
            </div>

            <div className="relative w-full min-w-0 overflow-hidden rounded-xl border border-white/10 bg-black shadow-2xl sm:rounded-2xl">
              <MovieVideoPlayer
                movieId={movie.id}
                videoUrl={movie.trailerUrl}
                previewUrl={movie.previewUrl}
                title={movie.title}
                genre={genres.join(", ")}
                releaseDate={movie.releaseDate}
                duration={movie.duration}
              />
            </div>
          </div>
        </section>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#050914] to-transparent" />
      </section>

      {/* RELATED MOVIES */}
      <RelatedMovies movies={relatedMovies} />

      {/* MOVIE REVIEWS */}
      <section className="bg-[#050914] px-5 pb-16 sm:px-8 md:px-12">
        <div className="mx-auto max-w-[1200px]">
          <MovieReviews movieId={movie.id} />
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/[0.08] bg-[#030711]">
        <div className="mx-auto flex max-w-[1700px] flex-col items-center justify-between gap-5 px-6 py-8 md:flex-row md:px-12">
          <Link href="/" className="text-2xl font-black tracking-[-1px]">
            CIN<span className="text-[#a94765]">PLEX</span>
          </Link>

          <p className="text-center text-[10px] tracking-wider text-white/35">
            CINPLEX · DISCOVER. WATCH. EXPERIENCE.
          </p>

          <Link
            href="/movies"
            className="text-xs font-bold uppercase tracking-widest text-gray-400 transition hover:text-white"
          >
            Explore Movies
          </Link>
        </div>
      </footer>

      <style>{`
        @keyframes cinemaZoom {
          from {
            transform: scale(1.10);
          }
          to {
            transform: scale(1.22);
          }
        }
      `}</style>
    </main>
  );
}

async function MoviePageContent({ params }: MovieDetailsPageProps) {
  const { id } = await params;

  try {
    const response = await getMovieById(id);

    if (!response.movie) {
      return <MovieUnavailable message="This movie could not be found." />;
    }

    const relatedResponse = await getRelatedMovies(id).catch(() => null);

    const relatedMovies = (relatedResponse?.movies ?? []).filter(
      (relatedMovie) => relatedMovie.id !== response.movie.id
    );

    return (
      <MovieInformation movie={response.movie} relatedMovies={relatedMovies} />
    );
  } catch (error) {
    return (
      <MovieUnavailable
        message={
          error instanceof Error
            ? error.message
            : "Unable to load movie details."
        }
      />
    );
  }
}

export default function MovieDetailsPage({ params }: MovieDetailsPageProps) {
  return (
    <Suspense fallback={<LoadingMovie />}>
      <MoviePageContent params={params} />
    </Suspense>
  );
}
