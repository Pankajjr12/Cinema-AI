"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Clapperboard,
  Search,
  X,
  Film,
  Heart,
  Bookmark,
  Home,
  ChevronRight,
  UserRound,
  LogOut,
} from "lucide-react";

import { getAccessToken, getCurrentUser, logout } from "@/lib/auth";

interface NavbarProps {
  search: string;
  searchOpen: boolean;
  onSearchChange: (value: string) => void;
  onToggleSearch: () => void;
}

const navigationLinks = [
  { label: "Home", href: "/", icon: Home },
  { label: "Discover", href: "/movies", icon: Film },
  { label: "Favorites", href: "/favorites", icon: Heart },
  { label: "Watchlist", href: "/watchlist", icon: Bookmark },
];

export default function Navbar({
  search,
  searchOpen,
  onSearchChange,
  onToggleSearch,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [userRole, setUserRole] = useState<"user" | "admin" | null>(null);
  const [userName, setUserName] = useState("");
  const pathname = usePathname();
  const router = useRouter();

  const isRegularUser = authenticated && userRole === "user";
  const displayName = userName.trim().split(/\s+/)[0] || "My Account";

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const updateAuth = () => {
      const token = getAccessToken();
      const user = getCurrentUser();

      setAuthenticated(Boolean(token && user));
      setUserRole(token ? user?.role ?? null : null);
      setUserName(token && user ? user.name : "");
    };

    updateAuth();

    window.addEventListener("cinplex-auth-changed", updateAuth);

    return () => {
      window.removeEventListener("cinplex-auth-changed", updateAuth);
    };
  }, []);

  const isActive = (href: string) => {
    // Keep server and initial client rendering identical.
    if (!mounted || !pathname) return false;

    const path = href.split("?")[0];

    if (path === "/") return pathname === "/";
    if (path === "/movies") return pathname === "/movies";

    return pathname === path || pathname.startsWith(`${path}/`);
  };

  const menuLinks = [
    ...navigationLinks.slice(0, 3),
    ...(isRegularUser
      ? [{ label: "Watchlist", href: "/watchlist", icon: Bookmark }]
      : []),
  ];

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);

        if (searchOpen) {
          onToggleSearch();
        }
      }
    };

    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [searchOpen, onToggleSearch]);

  useEffect(() => {
    if (!menuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  async function handleLogout(): Promise<void> {
    setMenuOpen(false);
    setAuthenticated(false);
    setUserRole(null);
    setUserName("");

    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      router.replace("/login");
    }
  }

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 px-4 pt-3 transition-all duration-300 sm:px-6 lg:px-10">
        <nav
          aria-label="Main navigation"
          className="
            relative mx-auto flex h-[72px] max-w-[1600px]
            items-center justify-between overflow-hidden
            rounded-2xl border border-white/[0.09]
            bg-[#090d18]/75 px-4
            shadow-[0_12px_50px_rgba(0,0,0,0.22)]
            backdrop-blur-2xl sm:px-7
          "
        >
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-rose-500/[0.045] via-transparent to-violet-500/[0.06]" />

          {/* Logo */}
          <Link
            href="/"
            onClick={() => setMenuOpen(false)}
            aria-label="CINPLEX home"
            className="group relative z-10 flex shrink-0 items-center gap-2.5"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-300/20 bg-gradient-to-br from-rose-500/20 to-violet-500/20 text-rose-200 transition duration-300 group-hover:scale-105 group-hover:border-rose-300/40">
              <Clapperboard size={21} />
            </span>

            <span className="text-lg font-black tracking-[0.12em] text-white sm:text-xl">
              CIN<span className="text-rose-400">PLEX</span>
            </span>
          </Link>

          {/* Desktop navigation */}
          <div className="relative z-10 hidden items-center gap-8 lg:flex">
            {navigationLinks.slice(0, 3).map((item) => {
              const active = isActive(item.href);

              return (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`
                    group relative py-2 text-[13px]
                    font-medium tracking-wide transition
                    ${active ? "text-white" : "text-slate-300 hover:text-white"}
                  `}
                >
                  {item.label}

                  <span
                    className={`
                      absolute -bottom-1 left-0 h-[2px]
                      rounded-full bg-gradient-to-r
                      from-rose-400 to-violet-400
                      transition-all duration-300
                      ${active ? "w-full" : "w-0 group-hover:w-full"}
                    `}
                  />
                </Link>
              );
            })}
          </div>

          {/* Navbar actions */}
          <div className="relative z-10 flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onToggleSearch}
              aria-label={searchOpen ? "Close search" : "Open search"}
              aria-expanded={searchOpen}
              aria-controls="navbar-search"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.035] text-slate-300 transition duration-300 hover:border-rose-300/30 hover:bg-rose-400/10 hover:text-white"
            >
              {searchOpen ? <X size={18} /> : <Search size={18} />}
            </button>

            {/* Watchlist - regular users only */}
            {isRegularUser && (
              <Link
                href="/watchlist"
                className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-rose-300/30 hover:bg-rose-400/10 hover:text-white sm:flex"
              >
                <Bookmark size={15} />
                Watchlist
              </Link>
            )}

            {/* Login / Account - based on authentication */}
            {!authenticated ? (
              <Link
                href="/login"
                className="hidden items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-rose-500/20 transition hover:scale-105 hover:from-rose-400 hover:to-pink-400 sm:flex"
              >
                <UserRound size={16} />
                Login
              </Link>
            ) : (
              <Link
                href={userRole === "admin" ? "/admin" : "/profile"}
                aria-label="My account"
                className="hidden items-center gap-2.5 rounded-xl border border-rose-300/20 bg-rose-400/[0.08] px-3.5 py-2 text-sm font-semibold text-white transition hover:border-rose-300/40 hover:bg-rose-400/[0.15] sm:flex"
              >
                <UserRound size={19} className="text-rose-300" />
                <span className="max-w-[120px] truncate">{displayName}</span>
              </Link>
            )}

            {/* Explore menu */}
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              className={`
                group flex h-10 items-center gap-2
                rounded-xl border px-3.5 text-xs
                font-semibold transition-all duration-300
                ${
                  menuOpen
                    ? "border-rose-300/30 bg-rose-400/10 text-white"
                    : "border-white/10 bg-white/[0.045] text-slate-200 hover:border-rose-300/30 hover:bg-white/[0.08]"
                }
              `}
            >
              <span className="hidden sm:inline">
                {menuOpen ? "Close" : "Explore"}
              </span>

              <span className="relative flex h-5 w-5 items-center justify-center">
                <span
                  className={`absolute h-[1.5px] w-5 rounded-full bg-current transition-all duration-300 ${
                    menuOpen ? "translate-y-0 rotate-45" : "-translate-y-[4px]"
                  }`}
                />

                <span
                  className={`absolute h-[1.5px] w-5 rounded-full bg-current transition-all duration-300 ${
                    menuOpen ? "translate-y-0 -rotate-45" : "translate-y-[4px]"
                  }`}
                />
              </span>
            </button>
          </div>
        </nav>

        {/* Search panel */}
        {searchOpen && (
          <div
            id="navbar-search"
            className="mx-auto mt-2 max-w-[1600px] animate-in fade-in slide-in-from-top-2 duration-200"
          >
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#111827]/95 px-4 py-3 shadow-2xl backdrop-blur-2xl">
              <Search size={18} className="shrink-0 text-rose-300" />

              <input
                type="search"
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="Search movies, genres and more..."
                aria-label="Search movies"
                className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
              />

              <button
                type="button"
                onClick={onToggleSearch}
                aria-label="Close search"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X size={17} />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Navigation overlay */}
      <div
        className={`
          fixed inset-0 z-[60] bg-black/60
          backdrop-blur-sm transition-all duration-500
          ${
            menuOpen
              ? "pointer-events-auto visible opacity-100"
              : "pointer-events-none invisible opacity-0"
          }
        `}
        onClick={() => setMenuOpen(false)}
        aria-hidden={!menuOpen}
      >
        <aside
          id="mobile-navigation"
          role="dialog"
          aria-modal="true"
          aria-label="Main navigation"
          onClick={(event) => event.stopPropagation()}
          className={`
            absolute right-4 top-4 flex
            h-[calc(100%-2rem)]
            w-[min(390px,calc(100%-2rem))]
            flex-col overflow-hidden rounded-[28px]
            border border-white/70 bg-[#f5f5f8]
            text-slate-900
            shadow-[0_30px_100px_rgba(0,0,0,0.4)]
            transition-all duration-500
            ease-[cubic-bezier(0.22,1,0.36,1)]
            sm:right-6 sm:top-6 sm:h-[calc(100%-3rem)]
            ${
              menuOpen
                ? "translate-x-0 scale-100 opacity-100"
                : "translate-x-12 scale-[0.97] opacity-0"
            }
          `}
        >
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-rose-300/40 blur-[75px]" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-violet-300/40 blur-[75px]" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/70 via-transparent to-violet-100/30" />

          {/* Menu header */}
          <div className="relative flex items-center justify-between border-b border-slate-200/80 px-6 py-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-rose-300 shadow-lg">
                <Clapperboard size={21} />
              </div>

              <div>
                <p className="text-lg font-black tracking-[0.1em]">
                  CIN<span className="text-rose-500">PLEX</span>
                </p>

                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                  Your cinematic world
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close navigation"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white/70 text-slate-600 transition duration-300 hover:rotate-90 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-500"
            >
              <X size={19} />
            </button>
          </div>

          {/* Menu links */}
          <div className="relative flex-1 overflow-y-auto px-5 py-8">
            {/* User account / Login */}
            {authenticated ? (
              <Link
                href={userRole === "admin" ? "/admin" : "/profile"}
                onClick={() => setMenuOpen(false)}
                className="mb-8 flex items-center gap-3 rounded-2xl border border-rose-100 bg-white/90 p-4 shadow-sm transition hover:border-rose-200 hover:shadow-md"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-100 to-violet-100 text-rose-500">
                  <UserRound size={23} />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-slate-900">
                    {displayName}
                  </span>

                  <span className="mt-1 block text-xs text-slate-500">
                    {userRole === "admin" ? "Administrator" : "My Profile"}
                  </span>
                </span>

                <ChevronRight size={17} className="text-rose-400" />
              </Link>
            ) : (
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="mb-8 flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 to-pink-500 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-rose-500/20 transition hover:from-rose-400 hover:to-pink-400"
              >
                <UserRound size={19} />
                Login to CINPLEX
                <ChevronRight size={17} />
              </Link>
            )}
            <p className="mb-5 px-2 text-[10px] font-bold uppercase tracking-[0.24em] text-slate-400">
              Navigation
            </p>

            <div className="space-y-2">
              {menuLinks.map((item, index) => {
                const Icon = item.icon;
                const active = isActive(item.href);

                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    style={{
                      transitionDelay: menuOpen ? `${index * 55}ms` : "0ms",
                    }}
                    aria-current={active ? "page" : undefined}
                    className={`
                      group flex items-center justify-between
                      rounded-2xl border px-4 py-4
                      transition-all duration-300
                      ${
                        active
                          ? "border-rose-100 bg-white/90 shadow-[0_8px_30px_rgba(30,41,59,0.07)]"
                          : "border-transparent hover:translate-x-1 hover:border-white hover:bg-white/85 hover:shadow-[0_8px_30px_rgba(30,41,59,0.07)]"
                      }
                      ${
                        menuOpen
                          ? "translate-x-0 opacity-100"
                          : "translate-x-5 opacity-0"
                      }
                    `}
                  >
                    <span className="flex items-center gap-4">
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-xl transition duration-300 ${
                          active
                            ? "bg-rose-100 text-rose-500"
                            : "bg-slate-200/70 text-slate-600 group-hover:bg-rose-100 group-hover:text-rose-500"
                        }`}
                      >
                        <Icon size={18} />
                      </span>

                      <span
                        className={`text-[15px] font-semibold transition ${
                          active
                            ? "text-slate-950"
                            : "text-slate-700 group-hover:text-slate-950"
                        }`}
                      >
                        {item.label}
                      </span>
                    </span>

                    <ChevronRight
                      size={17}
                      className={`transition duration-300 ${
                        active
                          ? "text-rose-400"
                          : "text-slate-300 group-hover:translate-x-1 group-hover:text-rose-400"
                      }`}
                    />
                  </Link>
                );
              })}
            </div>

            {/* Logout - regular users only */}
            {isRegularUser && (
              <button
                type="button"
                onClick={handleLogout}
                className="mt-4 flex w-full items-center gap-4 rounded-2xl border border-rose-100 bg-rose-50 px-4 py-4 text-left font-semibold text-rose-600 transition hover:border-rose-200 hover:bg-rose-100"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100">
                  <LogOut size={18} />
                </span>

                <span className="text-[15px] font-semibold">Logout</span>
              </button>
            )}

            {/* Promotional panel */}
            <div className="mt-10 overflow-hidden rounded-2xl border border-white/80 bg-gradient-to-br from-white/90 to-rose-50/70 p-5 shadow-sm">
              <div className="mb-3 flex items-center gap-2 text-rose-500">
                <Heart size={16} />
                <span className="text-[10px] font-bold uppercase tracking-[0.2em]">
                  CINPLEX experience
                </span>
              </div>

              <p className="text-xl font-bold leading-tight text-slate-800">
                Find your next
                <span className="text-rose-500"> favourite story.</span>
              </p>

              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Explore movies, discover trending titles and build your
                watchlist.
              </p>
            </div>
          </div>

          {/* Menu footer */}
          <div className="relative border-t border-slate-200/80 px-6 py-5">
            <p className="text-center text-[10px] font-medium tracking-wide text-slate-400">
              MADE FOR MOVIE LOVERS Â· CINPLEX
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}


