"use client";

import { Search, X, SlidersHorizontal } from "lucide-react";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onToggleFilters?: () => void;
  placeholder?: string;
}

export default function SearchBar({
  value,
  onChange,
  onToggleFilters,
  placeholder = "Search movies, titles and genres...",
}: SearchBarProps) {
  return (
    <div className="flex w-full items-center gap-3">
      <div className="group flex min-h-[58px] flex-1 items-center gap-3 rounded-2xl border border-white/10 bg-[#101827]/80 px-5 shadow-xl shadow-black/10 backdrop-blur-xl transition duration-300 focus-within:border-[#a94765]/60 focus-within:bg-[#111c2d]">
        <Search
          size={20}
          className="shrink-0 text-white/40 transition group-focus-within:text-[#d78ba4]"
        />

        <input
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-label="Search movies"
          className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/35"
        />

        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Clear search"
            className="rounded-full p-1.5 text-white/40 transition hover:bg-white/10 hover:text-white"
          >
            <X size={17} />
          </button>
        )}

        <span className="hidden rounded-md border border-white/10 px-2 py-1 text-[9px] font-semibold tracking-wider text-white/30 sm:block">
          SEARCH
        </span>
      </div>

      {onToggleFilters && (
        <button
          type="button"
          onClick={onToggleFilters}
          aria-label="Toggle movie filters"
          className="flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-2xl border border-[#a94765]/30 bg-gradient-to-br from-[#35101f] to-[#17101d] text-[#e3a1b6] shadow-lg shadow-black/20 transition duration-300 hover:-translate-y-0.5 hover:border-[#d78ba4]/60 hover:text-white"
        >
          <SlidersHorizontal size={21} />
        </button>
      )}
    </div>
  );
}