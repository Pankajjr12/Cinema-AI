"use client";

import Link from "next/link";
import { Play, Plus, Star, Sparkles, ChevronRight } from "lucide-react";

import type { Movie } from "@/lib/movies";

type CinematicMovie = Movie & {
  backdropUrl?: string;
  releaseYear?: number;
};

interface HeroSectionProps {
  activeMovie: CinematicMovie | null;
  movies: CinematicMovie[];
  onSelectMovie: (movie: CinematicMovie) => void;
}

export default function HeroSection({
  activeMovie,
  movies,
  onSelectMovie,
}: HeroSectionProps) {
  if (!activeMovie) {
    return (
      <section className="relative flex min-h-[100svh] items-center justify-center bg-[#080808] px-6">
        <div className="text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]">
            <Sparkles className="h-7 w-7 text-violet-400" />
          </div>

          <h2 className="text-xl font-bold text-white">
            Discover your next favorite
          </h2>

          <p className="mt-2 text-sm text-white/45">
            Movies will appear here soon.
          </p>
        </div>
      </section>
    );
  }

  const backgroundImage =
    activeMovie.backdropUrl || activeMovie.posterUrl || "";

  const movieYear =
    activeMovie.releaseYear ||
    (activeMovie.releaseDate
      ? new Date(activeMovie.releaseDate).getFullYear()
      : null);

  const description =
    activeMovie.description ||
    "Discover an unforgettable cinematic experience. Explore the story, characters, and moments that make this movie worth watching.";

  return (
    <section className="relative min-h-[100svh] overflow-hidden bg-[#080808] pt-20 pb-5 sm:h-[700px] sm:min-h-0 sm:pt-0 sm:pb-0 lg:h-[740px]">
      {/* Background image */}
      <div className="absolute inset-0">
        {backgroundImage && (
          <div
            key={backgroundImage}
            className="absolute inset-0 animate-in fade-in duration-700"
          >
            <img
              src={backgroundImage}
              alt=""
              className="h-full w-full object-cover object-center"
            />
          </div>
        )}

        {/* Cinematic overlays */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#080808] via-[#080808]/85 to-[#080808]/25" />

        <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-[#080808]/35 to-black/20" />

        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-transparent" />
      </div>

      {/* Main content */}
      <div className="relative mx-auto flex min-h-[calc(100svh-6.25rem)] max-w-7xl flex-col justify-between gap-6 px-5 pt-7 pb-5 sm:h-full sm:min-h-0 sm:px-8 sm:pt-24 sm:pb-8 lg:px-12">
        {/* Movie information */}
        <div className="my-auto w-full max-w-4xl py-5 sm:py-0">
          {/* Featured badge */}
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-500/10 px-3.5 py-2 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-violet-300" />

            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-violet-200 sm:text-xs">
              Featured Selection
            </span>
          </div>

          {/* Fixed two-line title area */}
          <div
            className="
              flex w-full items-center overflow-hidden
              h-[calc(clamp(2rem,7vw,3.5rem)*2.16)]
              sm:h-[calc(clamp(3rem,5vw,5.5rem)*2.16)]
            "
          >
            <h1
              title={activeMovie.title}
              className="
                line-clamp-2 w-full
                break-words text-balance
                text-[clamp(2rem,7vw,3.5rem)]
                font-black leading-[1.08]
                tracking-[-0.045em] text-white
                sm:text-[clamp(3rem,5vw,5.5rem)]
              "
            >
              {activeMovie.title}
            </h1>
          </div>

          {/* Movie metadata */}
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-white/65 sm:text-sm">
            {movieYear && <span>{movieYear}</span>}

            {activeMovie.rating != null && (
              <span className="inline-flex items-center gap-1.5">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span className="text-white">
                  {Number(activeMovie.rating).toFixed(1)}
                </span>
              </span>
            )}

            {activeMovie.genre && <span>{activeMovie.genre}</span>}
          </div>

          {/* Fixed three-line description area */}
          <div
            className="
              mt-5 flex h-[84px] max-w-2xl items-center
              overflow-hidden sm:mt-6 sm:h-[96px]
            "
          >
            <p
              title={description}
              className="
                line-clamp-3 w-full
                text-sm leading-7 text-white/65
                sm:text-base sm:leading-8
              "
            >
              {description}
            </p>
          </div>

          {/* Action buttons */}
          <div className="mt-7 flex flex-wrap items-center gap-3 sm:mt-8">
            <Link
              href={`/movies/${activeMovie.id}`}
              className="
              inline-flex h-12 items-center justify-center gap-2.5
              rounded-xl border border-white/15
              bg-white/[0.07] px-6
              text-sm font-semibold text-white
              backdrop-blur-md
              transition-all duration-200
              hover:border-white/30 hover:bg-white/[0.12]
              active:scale-[0.98]
            "
            >
              <Play className="h-4 w-4 fill-current" />
              Explore Movie
            </Link>

            <Link
              href={`/movies/${activeMovie.id}`}
              className="
                inline-flex h-12 items-center justify-center gap-2.5
                rounded-xl border border-white/15
                bg-white/[0.07] px-6
                text-sm font-semibold text-white
                backdrop-blur-md
                transition-all duration-200
                hover:border-white/30 hover:bg-white/[0.12]
                active:scale-[0.98]
              "
            >
              <Plus className="h-4 w-4" />
              More Details
            </Link>
          </div>
        </div>

        {/* Featured movies - stays at the bottom */}
        {movies.length > 1 && (
          <div className="w-full shrink-0">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/40">
                  Explore Collection
                </p>

                <h3 className="mt-1 text-sm font-bold text-white sm:text-base">
                  Featured Movies
                </h3>
              </div>


            </div>

            <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
              {movies.slice(0, 7).map((movie) => {
                const isActive = movie.id === activeMovie.id;

                return (
                  <button
                    key={movie.id}
                    type="button"
                    onClick={() => onSelectMovie(movie)}
                    title={movie.title}
                    className={`
                      group relative h-[76px] w-[132px] shrink-0
                      overflow-hidden rounded-xl border
                      transition-all duration-200
                      sm:h-[88px] sm:w-[156px]
                      ${
                        isActive
                          ? "border-violet-400 ring-1 ring-violet-400/60"
                          : "border-white/10 opacity-65 hover:border-white/35 hover:opacity-100"
                      }
                    `}
                  >
                    <img
                      src={movie.backdropUrl || movie.posterUrl || ""}
                      alt={movie.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent" />

                    {isActive && (
                      <div className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-violet-500">
                        <Play className="h-2.5 w-2.5 fill-white text-white" />
                      </div>
                    )}

                    <span className="absolute inset-x-2 bottom-2 line-clamp-1 text-left text-[10px] font-bold text-white sm:text-xs">
                      {movie.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
