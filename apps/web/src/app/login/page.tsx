"use client";

import { useEffect, useRef, useState, type FormEvent, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Eye,
  EyeOff,
  Film,
  LockKeyhole,
  Mail,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Clapperboard,
} from "lucide-react";
import { toast } from "sonner";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { login } from "@/lib/auth";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const notificationHandled = useRef(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    if (notificationHandled.current) return;

    const passwordChanged = searchParams.get("passwordChanged");
    const accountDeleted = searchParams.get("accountDeleted");

    if (passwordChanged === "true") {
      notificationHandled.current = true;

      toast.success("Password changed successfully!", {
        description: "You can now sign in using your new password.",
      });

      router.replace("/login", { scroll: false });
      return;
    }

    if (accountDeleted === "true") {
      notificationHandled.current = true;

      toast.success("Account deleted successfully!", {
        description: "Your CINPLEX account has been permanently deleted.",
      });

      router.replace("/login", { scroll: false });
    }
  }, [searchParams, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      toast.warning("Please enter your email address and password.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      toast.warning("Please enter a valid email address.");
      return;
    }

    try {
      setLoading(true);

      await login(normalizedEmail, password);

      toast.success("Welcome back! You have signed in successfully.");

      const returnUrl = searchParams.get("returnUrl");

      const destination =
        returnUrl &&
        returnUrl.startsWith("/") &&
        !returnUrl.startsWith("//") &&
        !returnUrl.includes("\\")
          ? returnUrl
          : "/";

      router.replace(destination);
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to sign in. Please try again.";

      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#070b14] text-white">
      <Navbar
        search={search}
        searchOpen={searchOpen}
        onSearchChange={setSearch}
        onToggleSearch={() => setSearchOpen((previous) => !previous)}
      />

      {/* Cinematic background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 top-20 h-[420px] w-[420px] rounded-full bg-rose-600/[0.12] blur-[150px]" />
        <div className="absolute -right-40 top-40 h-[460px] w-[460px] rounded-full bg-violet-600/[0.12] blur-[160px]" />
        <div className="absolute bottom-0 left-1/2 h-[350px] w-[650px] -translate-x-1/2 rounded-full bg-pink-600/[0.07] blur-[150px]" />

        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#070b14_80%)]" />

        <div className="absolute inset-0 opacity-[0.025] [background-image:linear-gradient(rgba(255,255,255,0.5)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.5)_1px,transparent_1px)] [background-size:60px_60px]" />
      </div>

      <section className="relative mx-auto flex min-h-[850px] max-w-7xl items-center justify-center px-4 pb-20 pt-32 sm:px-8">
        <div className="grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-white/[0.09] bg-[#101827]/85 shadow-[0_30px_100px_rgba(0,0,0,0.45)] backdrop-blur-2xl lg:grid-cols-2">
          {/* Branding panel */}
          <div className="relative hidden min-h-[650px] flex-col justify-between overflow-hidden border-r border-white/[0.07] p-10 lg:flex xl:p-12">
            <div className="absolute inset-0 bg-gradient-to-br from-rose-500/[0.13] via-transparent to-violet-500/[0.14]" />

            <div className="absolute -right-24 top-20 h-72 w-72 rounded-full bg-rose-500/[0.13] blur-[100px]" />

            <div className="absolute bottom-10 left-10 h-56 w-56 rounded-full bg-violet-500/[0.10] blur-[100px]" />

            <div className="relative">
              <Link href="/" className="inline-flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 shadow-lg shadow-rose-950/40">
                  <Film size={23} />
                </div>

                <span className="text-xl font-black tracking-[0.17em]">
                  CINPLEX
                </span>
              </Link>
            </div>

            <div className="relative">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-rose-300/20 bg-rose-400/[0.08] px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-rose-200">
                <Sparkles size={13} />
                Your cinematic universe
              </div>

              <h1 className="max-w-md text-5xl font-black leading-[1.12] tracking-[-0.05em] xl:text-[56px]">
                Every story.
                <span className="mt-1 block bg-gradient-to-r from-rose-300 via-pink-400 to-violet-300 bg-clip-text text-transparent">
                  One destination.
                </span>
              </h1>

              <p className="mt-6 max-w-sm text-sm leading-7 text-slate-400">
                Discover incredible movies, explore new worlds, and keep your
                favourite cinematic experiences close.
              </p>

              <div className="mt-10 space-y-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05]">
                    <ShieldCheck size={19} className="text-rose-300" />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-white">
                      Secure account access
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Your account, your cinematic world.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05]">
                    <Clapperboard size={19} className="text-violet-300" />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-white">
                      Your movies in one place
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Save, discover and enjoy your favourites.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <p className="relative text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">
              Experience entertainment differently
            </p>
          </div>

          {/* Login form */}
          <div className="flex items-center justify-center p-6 py-12 sm:p-10 lg:p-12">
            <div className="w-full max-w-md">
              {/* Mobile brand */}
              <Link
                href="/"
                className="mb-10 inline-flex items-center gap-3 lg:hidden"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 shadow-lg shadow-rose-950/30">
                  <Film size={21} />
                </div>

                <span className="text-xl font-black tracking-[0.15em]">
                  CINPLEX
                </span>
              </Link>

              {/* Heading */}
              <div className="mb-9">
                <div className="mb-4 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-rose-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-400 shadow-[0_0_10px_rgba(251,113,133,0.8)]" />
                  Welcome back
                </div>

                <h2 className="text-3xl font-black tracking-[-0.04em] sm:text-4xl">
                  Sign in to{" "}
                  <span className="bg-gradient-to-r from-rose-300 to-pink-400 bg-clip-text text-transparent">
                    CINPLEX
                  </span>
                </h2>

                <p className="mt-3 text-sm leading-6 text-slate-400">
                  Enter your account details to continue your cinematic
                  experience.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Email */}
                <div>
                  <label
                    htmlFor="email"
                    className="mb-2.5 block text-xs font-semibold text-slate-300"
                  >
                    Email address
                  </label>

                  <div className="group relative">
                    <Mail
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 transition group-focus-within:text-rose-300"
                    />

                    <input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="you@example.com"
                      required
                      disabled={loading}
                      className="h-14 w-full rounded-xl border border-white/[0.09] bg-[#090f1b]/90 pl-12 pr-4 text-sm text-white outline-none transition-all duration-300 placeholder:text-slate-600 hover:border-white/20 focus:border-rose-400/60 focus:bg-[#0b1220] focus:ring-4 focus:ring-rose-500/[0.08] disabled:cursor-not-allowed disabled:opacity-60"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <div className="mb-2.5 flex items-center justify-between gap-3">
                    <label
                      htmlFor="password"
                      className="text-xs font-semibold text-slate-300"
                    >
                      Password
                    </label>

                    <Link
                      href="/forgot-password"
                      className="text-xs font-semibold text-rose-300 transition hover:text-rose-200"
                    >
                      Forgot password?
                    </Link>
                  </div>

                  <div className="group relative">
                    <LockKeyhole
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 transition group-focus-within:text-rose-300"
                    />

                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Enter your password"
                      required
                      disabled={loading}
                      className="h-14 w-full rounded-xl border border-white/[0.09] bg-[#090f1b]/90 pl-12 pr-12 text-sm text-white outline-none transition-all duration-300 placeholder:text-slate-600 hover:border-white/20 focus:border-rose-400/60 focus:bg-[#0b1220] focus:ring-4 focus:ring-rose-500/[0.08] disabled:cursor-not-allowed disabled:opacity-60"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((previous) => !previous)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      aria-pressed={showPassword}
                      disabled={loading}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-rose-300 disabled:opacity-50"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>

                  <div className="mt-3 flex justify-end">
                    <Link
                      href="/resend-verification"
                      className="text-[11px] font-medium text-slate-500 transition hover:text-rose-300"
                    >
                      Didn't receive a verification email?
                    </Link>
                  </div>
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={loading}
                  className="group relative flex h-14 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 px-5 text-sm font-bold text-white shadow-[0_8px_30px_rgba(225,29,72,0.20)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_35px_rgba(225,29,72,0.35)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span className="absolute inset-0 translate-x-[-120%] bg-gradient-to-r from-transparent via-white/[0.12] to-transparent transition-transform duration-700 group-hover:translate-x-[120%]" />

                  <span className="relative flex items-center gap-2">
                    {loading ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        Signing in...
                      </>
                    ) : (
                      <>
                        Sign in to your account
                        <ArrowRight
                          size={17}
                          className="transition-transform group-hover:translate-x-1"
                        />
                      </>
                    )}
                  </span>
                </button>
              </form>

              {/* Register */}
              <div className="my-8 flex items-center gap-4">
                <div className="h-px flex-1 bg-white/[0.08]" />

                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-600">
                  New to CINPLEX?
                </span>

                <div className="h-px flex-1 bg-white/[0.08]" />
              </div>

              <Link
                href="/register"
                className="group flex h-13 w-full items-center justify-center gap-2 rounded-xl border border-white/[0.10] bg-white/[0.025] text-sm font-semibold text-slate-200 transition-all duration-300 hover:border-rose-300/30 hover:bg-rose-400/[0.06] hover:text-white"
              >
                Create an account
                <ArrowRight
                  size={16}
                  className="text-rose-300 transition-transform group-hover:translate-x-1"
                />
              </Link>

              {/* Security note */}
              <div className="mt-8 flex items-start justify-center gap-2 text-center">
                <ShieldCheck
                  size={14}
                  className="mt-0.5 shrink-0 text-slate-600"
                />

                <p className="max-w-xs text-[10px] leading-5 text-slate-600">
                  Your account security matters. Keep your login credentials
                  private and secure.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#070b14] text-white">
          <div className="flex flex-col items-center gap-4">
            <div className="h-9 w-9 animate-spin rounded-full border-2 border-rose-400/20 border-t-rose-400" />
            <p className="text-sm text-slate-400">Loading CINPLEX...</p>
          </div>
        </main>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
