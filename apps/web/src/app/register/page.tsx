"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Film,
  LockKeyhole,
  Mail,
  UserRound,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Clapperboard,
} from "lucide-react";
import { toast } from "sonner";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { apiFetch } from "@/lib/api";

interface RegisterResponse {
  success: boolean;
  message: string;
  user: {
    id: string;
    email: string;
    name: string;
    emailVerified: boolean;
  };
}

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");

  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  const passwordChecks = [
    {
      label: "At least 12 characters",
      valid: password.length >= 12 && password.length <= 128,
    },
    {
      label: "One uppercase letter",
      valid: /[A-Z]/.test(password),
    },
    {
      label: "One lowercase letter",
      valid: /[a-z]/.test(password),
    },
    {
      label: "One number",
      valid: /[0-9]/.test(password),
    },
    {
      label: "One special character",
      valid: /[^A-Za-z0-9]/.test(password),
    },
  ];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (normalizedName.length < 2 || normalizedName.length > 50) {
      toast.warning("Your name must contain between 2 and 50 characters.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      toast.warning("Please enter a valid email address.");
      return;
    }

    if (passwordChecks.some((check) => !check.valid)) {
      toast.warning("Please meet all password requirements before continuing.");
      return;
    }

    if (password !== confirmPassword) {
      toast.warning("Your passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      await apiFetch<RegisterResponse>("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: normalizedName,
          email: normalizedEmail,
          password,
        }),
      });

      setRegisteredEmail(normalizedEmail);
      setRegistered(true);

      toast.success("Your CINPLEX account has been created!", {
        description: "Check your email to verify your account.",
      });
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to create your account. Please try again."
      );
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

      <section className="relative mx-auto flex min-h-[900px] max-w-7xl items-center justify-center px-4 pb-20 pt-32 sm:px-8">
        <div className="grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-white/[0.09] bg-[#101827]/85 shadow-[0_30px_100px_rgba(0,0,0,0.45)] backdrop-blur-2xl lg:grid-cols-2">
          {/* Branding panel */}
          <div className="relative hidden min-h-[700px] flex-col justify-between overflow-hidden border-r border-white/[0.07] p-10 lg:flex xl:p-12">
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
                Join the experience
              </div>

              <h1 className="max-w-md text-5xl font-black leading-[1.12] tracking-[-0.05em] xl:text-[56px]">
                Your next
                <span className="mt-1 block bg-gradient-to-r from-rose-300 via-pink-400 to-violet-300 bg-clip-text text-transparent">
                  favourite story
                </span>
                starts here.
              </h1>

              <p className="mt-6 max-w-sm text-sm leading-7 text-slate-400">
                Create your CINPLEX account and discover a world of movies,
                stories, and unforgettable entertainment.
              </p>

              <div className="mt-10 space-y-5">
                {[
                  "Discover movies you'll love",
                  "Build your personal watchlist",
                  "Keep your cinematic journey organized",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-3">
                    <CheckCircle2
                      size={18}
                      className="shrink-0 text-rose-300"
                    />
                    <span className="text-sm text-slate-300">{item}</span>
                  </div>
                ))}

                <div className="mt-8 flex items-center gap-3 border-t border-white/[0.08] pt-7">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05]">
                    <ShieldCheck size={19} className="text-violet-300" />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-white">
                      Secure registration
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Your account starts with verified access.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <p className="relative text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">
              Experience entertainment differently
            </p>
          </div>

          {/* Registration panel */}
          <div className="flex items-center justify-center p-6 py-12 sm:p-10 lg:p-12">
            <div className="w-full max-w-md">
              {/* Mobile brand */}
              <Link
                href="/"
                className="mb-9 inline-flex items-center gap-3 lg:hidden"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 shadow-lg shadow-rose-950/30">
                  <Film size={21} />
                </div>

                <span className="text-xl font-black tracking-[0.15em]">
                  CINPLEX
                </span>
              </Link>

              {registered ? (
                /* Verification success */
                <div className="py-6 text-center">
                  <div className="mx-auto mb-7 flex h-24 w-24 items-center justify-center rounded-[28px] border border-emerald-300/20 bg-emerald-400/[0.08] shadow-[0_0_50px_rgba(52,211,153,0.08)]">
                    <Mail size={38} className="text-emerald-300" />
                  </div>

                  <div className="mb-4 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Almost there
                  </div>

                  <h2 className="text-3xl font-black tracking-[-0.04em] sm:text-4xl">
                    Verify your email
                  </h2>

                  <p className="mx-auto mt-4 max-w-sm text-sm leading-7 text-slate-400">
                    Your account has been created. We've sent a verification
                    link to:
                  </p>

                  <div className="mt-5 rounded-xl border border-emerald-300/15 bg-emerald-400/[0.05] px-4 py-4">
                    <p className="break-all text-sm font-semibold text-emerald-200">
                      {registeredEmail}
                    </p>
                  </div>

                  <div className="mt-6 rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 text-left">
                    <div className="flex items-start gap-3">
                      <ShieldCheck
                        size={19}
                        className="mt-0.5 shrink-0 text-emerald-300"
                      />

                      <div>
                        <p className="text-xs font-semibold text-white">
                          One more step
                        </p>

                        <p className="mt-1 text-xs leading-6 text-slate-400">
                          Open your inbox and click the verification link. You
                          must verify your email before signing in. The link
                          expires after 24 hours.
                        </p>
                      </div>
                    </div>
                  </div>

                  <Link
                    href="/login"
                    className="group mt-8 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 text-sm font-bold text-white shadow-[0_8px_30px_rgba(225,29,72,0.20)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_35px_rgba(225,29,72,0.35)]"
                  >
                    Go to sign in
                    <ArrowRight
                      size={17}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </Link>

                  <p className="mt-7 text-xs text-slate-500">
                    Didn't receive the email?{" "}
                    <Link
                      href="/resend-verification"
                      className="font-semibold text-rose-300 transition hover:text-rose-200"
                    >
                      Resend verification
                    </Link>
                  </p>

                  <Link
                    href="/"
                    className="mt-5 inline-block text-xs font-medium text-slate-500 transition hover:text-white"
                  >
                    Return to homepage
                  </Link>
                </div>
              ) : (
                <>
                  {/* Heading */}
                  <div className="mb-8">
                    <div className="mb-4 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-rose-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-400 shadow-[0_0_10px_rgba(251,113,133,0.8)]" />
                      Create your account
                    </div>

                    <h2 className="text-3xl font-black tracking-[-0.04em] sm:text-4xl">
                      Join{" "}
                      <span className="bg-gradient-to-r from-rose-300 to-pink-400 bg-clip-text text-transparent">
                        CINPLEX
                      </span>
                    </h2>

                    <p className="mt-3 text-sm leading-6 text-slate-400">
                      Create an account and start your cinematic journey.
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-5">
                    {/* Full name */}
                    <div>
                      <label
                        htmlFor="name"
                        className="mb-2.5 block text-xs font-semibold text-slate-300"
                      >
                        Full name
                      </label>

                      <div className="group relative">
                        <UserRound
                          size={18}
                          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 transition group-focus-within:text-rose-300"
                        />

                        <input
                          id="name"
                          name="name"
                          type="text"
                          autoComplete="name"
                          maxLength={50}
                          required
                          disabled={loading}
                          value={name}
                          onChange={(event) => setName(event.target.value)}
                          placeholder="Your full name"
                          className="h-14 w-full rounded-xl border border-white/[0.09] bg-[#090f1b]/90 pl-12 pr-4 text-sm text-white outline-none transition-all duration-300 placeholder:text-slate-600 hover:border-white/20 focus:border-rose-400/60 focus:bg-[#0b1220] focus:ring-4 focus:ring-rose-500/[0.08] disabled:cursor-not-allowed disabled:opacity-60"
                        />
                      </div>
                    </div>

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
                          required
                          disabled={loading}
                          value={email}
                          onChange={(event) => setEmail(event.target.value)}
                          placeholder="you@example.com"
                          className="h-14 w-full rounded-xl border border-white/[0.09] bg-[#090f1b]/90 pl-12 pr-4 text-sm text-white outline-none transition-all duration-300 placeholder:text-slate-600 hover:border-white/20 focus:border-rose-400/60 focus:bg-[#0b1220] focus:ring-4 focus:ring-rose-500/[0.08] disabled:cursor-not-allowed disabled:opacity-60"
                        />
                      </div>
                    </div>

                    {/* Password */}
                    <div>
                      <label
                        htmlFor="password"
                        className="mb-2.5 block text-xs font-semibold text-slate-300"
                      >
                        Password
                      </label>

                      <div className="group relative">
                        <LockKeyhole
                          size={18}
                          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 transition group-focus-within:text-rose-300"
                        />

                        <input
                          id="password"
                          name="password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="new-password"
                          required
                          disabled={loading}
                          value={password}
                          onChange={(event) => setPassword(event.target.value)}
                          placeholder="Create a strong password"
                          className="h-14 w-full rounded-xl border border-white/[0.09] bg-[#090f1b]/90 pl-12 pr-12 text-sm text-white outline-none transition-all duration-300 placeholder:text-slate-600 hover:border-white/20 focus:border-rose-400/60 focus:bg-[#0b1220] focus:ring-4 focus:ring-rose-500/[0.08] disabled:cursor-not-allowed disabled:opacity-60"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setShowPassword((previous) => !previous)
                          }
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                          aria-pressed={showPassword}
                          disabled={loading}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-rose-300 disabled:opacity-50"
                        >
                          {showPassword ? (
                            <EyeOff size={18} />
                          ) : (
                            <Eye size={18} />
                          )}
                        </button>
                      </div>

                      {/* Password checklist */}
                      <div className="mt-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
                        <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Password requirements
                        </p>

                        <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                          {passwordChecks.map((check) => (
                            <div
                              key={check.label}
                              className="flex items-center gap-2"
                            >
                              <CheckCircle2
                                size={13}
                                className={
                                  check.valid
                                    ? "shrink-0 text-emerald-400"
                                    : "shrink-0 text-slate-600"
                                }
                              />

                              <span
                                className={`text-[10px] ${
                                  check.valid
                                    ? "text-emerald-300"
                                    : "text-slate-500"
                                }`}
                              >
                                {check.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Confirm password */}
                    <div>
                      <label
                        htmlFor="confirmPassword"
                        className="mb-2.5 block text-xs font-semibold text-slate-300"
                      >
                        Confirm password
                      </label>

                      <div className="group relative">
                        <LockKeyhole
                          size={18}
                          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 transition group-focus-within:text-rose-300"
                        />

                        <input
                          id="confirmPassword"
                          name="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          autoComplete="new-password"
                          required
                          disabled={loading}
                          value={confirmPassword}
                          onChange={(event) =>
                            setConfirmPassword(event.target.value)
                          }
                          placeholder="Confirm your password"
                          className="h-14 w-full rounded-xl border border-white/[0.09] bg-[#090f1b]/90 pl-12 pr-12 text-sm text-white outline-none transition-all duration-300 placeholder:text-slate-600 hover:border-white/20 focus:border-rose-400/60 focus:bg-[#0b1220] focus:ring-4 focus:ring-rose-500/[0.08] disabled:cursor-not-allowed disabled:opacity-60"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setShowConfirmPassword((previous) => !previous)
                          }
                          aria-label={
                            showConfirmPassword
                              ? "Hide password"
                              : "Show password"
                          }
                          aria-pressed={showConfirmPassword}
                          disabled={loading}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-rose-300 disabled:opacity-50"
                        >
                          {showConfirmPassword ? (
                            <EyeOff size={18} />
                          ) : (
                            <Eye size={18} />
                          )}
                        </button>
                      </div>

                      {confirmPassword.length > 0 && (
                        <p
                          className={`mt-2 text-[10px] ${
                            password === confirmPassword
                              ? "text-emerald-400"
                              : "text-rose-300"
                          }`}
                        >
                          {password === confirmPassword
                            ? "Passwords match"
                            : "Passwords do not match"}
                        </p>
                      )}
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
                            Creating account...
                          </>
                        ) : (
                          <>
                            Create your account
                            <ArrowRight
                              size={17}
                              className="transition-transform group-hover:translate-x-1"
                            />
                          </>
                        )}
                      </span>
                    </button>
                  </form>

                  {/* Login link */}
                  <div className="my-7 flex items-center gap-4">
                    <div className="h-px flex-1 bg-white/[0.08]" />

                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-600">
                      Already a member?
                    </span>

                    <div className="h-px flex-1 bg-white/[0.08]" />
                  </div>

                  <Link
                    href="/login"
                    className="group flex h-13 w-full items-center justify-center gap-2 rounded-xl border border-white/[0.10] bg-white/[0.025] text-sm font-semibold text-slate-200 transition-all duration-300 hover:border-rose-300/30 hover:bg-rose-400/[0.06] hover:text-white"
                  >
                    Sign in to your account
                    <ArrowRight
                      size={16}
                      className="text-rose-300 transition-transform group-hover:translate-x-1"
                    />
                  </Link>

                  <div className="mt-7 flex items-start justify-center gap-2 text-center">
                    <ShieldCheck
                      size={14}
                      className="mt-0.5 shrink-0 text-slate-600"
                    />

                    <p className="max-w-xs text-[10px] leading-5 text-slate-600">
                      Your information is used to create and secure your CINPLEX
                      account.
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
