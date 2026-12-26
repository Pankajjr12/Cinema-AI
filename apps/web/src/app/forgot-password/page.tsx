
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { apiFetch } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      toast.warning("Email address required", {
        description: "Please enter your registered email address.",
      });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      toast.warning("Invalid email address", {
        description: "Please enter a valid email address.",
      });
      return;
    }

    try {
      setLoading(true);

      await apiFetch<{ success: boolean; message: string }>(
        "/auth/forgot-password",
        {
          method: "POST",
          body: JSON.stringify({ email: normalizedEmail }),
        }
      );

      setEmail(normalizedEmail);
      setSubmitted(true);

      toast.success("Password reset request submitted", {
        description:
          "If an account exists, reset instructions will be sent to your email.",
      });
    } catch (err) {
      toast.error("Unable to process your request", {
        description:
          err instanceof Error
            ? err.message
            : "Please try again in a moment.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#080c14] text-white">
      <Navbar
        search={search}
        searchOpen={searchOpen}
        onSearchChange={setSearch}
        onToggleSearch={() => setSearchOpen((previous) => !previous)}
      />

      <section className="relative flex min-h-[75vh] items-center justify-center overflow-hidden px-4 pb-20 pt-32">
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500/[0.08] blur-[140px]" />

        <div className="pointer-events-none absolute -left-20 top-20 h-72 w-72 rounded-full bg-violet-500/[0.08] blur-[120px]" />

        <div className="relative w-full max-w-lg">
          <div className="rounded-[2rem] border border-white/10 bg-[#101522]/90 p-7 shadow-2xl shadow-black/30 backdrop-blur-2xl sm:p-10">
            <Link
              href="/login"
              className="mb-9 inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to login
            </Link>

            <div className="mb-7 flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-400/20 bg-rose-500/10">
              {submitted ? (
                <CheckCircle2 className="h-8 w-8 text-emerald-400" />
              ) : (
                <Mail className="h-8 w-8 text-rose-400" />
              )}
            </div>

            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.24em] text-rose-300">
              <Sparkles className="h-4 w-4" />
              Account Recovery
            </div>

            {submitted ? (
              <>
                <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  Check Your Inbox
                </h1>

                <p className="mt-4 text-sm leading-7 text-gray-400">
                  If an account exists for this email address, password reset
                  instructions will be sent to your inbox.
                </p>

                <div className="mt-7 rounded-xl border border-emerald-400/15 bg-emerald-400/[0.06] p-4">
                  <p className="break-all text-sm font-medium text-emerald-300">
                    {email}
                  </p>
                  <p className="mt-2 text-xs leading-5 text-gray-400">
                    Check your inbox and spam folder for the password reset
                    email.
                  </p>
                </div>

                <Link
                  href="/login"
                  className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 px-6 py-4 text-sm font-bold text-white transition hover:-translate-y-0.5"
                >
                  Return to Login
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            ) : (
              <>
                <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  Forgot Password?
                </h1>

                <p className="mt-4 text-sm leading-7 text-gray-400">
                  Enter the email address associated with your CINPLEX account.
                  We&apos;ll send you instructions to reset your password.
                </p>

                <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                  <div>
                    <label
                      htmlFor="email"
                      className="mb-2 block text-sm font-medium text-gray-300"
                    >
                      Email Address
                    </label>

                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" />

                      <input
                        id="email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="you@example.com"
                        required
                        disabled={loading}
                        className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-4 pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-rose-400/50 focus:bg-white/[0.06] disabled:opacity-60"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 px-6 py-4 text-sm font-bold text-white shadow-lg shadow-rose-950/30 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-rose-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Sending Instructions...
                      </>
                    ) : (
                      <>
                        Send Reset Instructions
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>
              </>
            )}

            <div className="mt-8 flex items-center justify-center gap-2 border-t border-white/[0.06] pt-6 text-xs text-gray-500">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Your account security matters to us.
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
