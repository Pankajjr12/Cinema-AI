
"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { apiFetch } from "@/lib/api";

interface ResetPasswordResponse {
  success: boolean;
  message: string;
}

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#111116] px-4 py-3.5 pr-12 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-violet-500/70 focus:ring-2 focus:ring-violet-500/10";

  const labelClass = "mb-2 block text-sm font-medium text-zinc-300";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!token) {
      toast.error("Invalid reset link", {
        description: "This password reset link is missing or invalid.",
      });
      return;
    }

    if (!password || !confirmPassword) {
      toast.warning("Missing information", {
        description: "Please complete both password fields.",
      });
      return;
    }

    if (password.length < 12 || password.length > 128) {
      toast.warning("Invalid password length", {
        description: "Your password must contain between 12 and 128 characters.",
      });
      return;
    }

    const strongPassword =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/;

    if (!strongPassword.test(password)) {
      toast.warning("Password requirements not met", {
        description:
          "Use uppercase, lowercase, a number and a special character.",
      });
      return;
    }

    if (password !== confirmPassword) {
      toast.warning("Passwords do not match", {
        description: "Please make sure both passwords are identical.",
      });
      return;
    }

    setLoading(true);

    try {
      const response = await apiFetch<ResetPasswordResponse>(
        "/auth/reset-password",
        {
          method: "POST",
          body: JSON.stringify({
            token,
            newPassword: password,
          }),
        }
      );

      if (!response.success) {
        throw new Error(response.message || "Unable to reset your password.");
      }

      setSuccess(true);
      setPassword("");
      setConfirmPassword("");

      toast.success("Password reset successfully!", {
        description: "You can now sign in using your new password.",
      });
    } catch (error) {
      toast.error("Password reset failed", {
        description:
          error instanceof Error
            ? error.message
            : "Something went wrong. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center px-4 py-16">
        <div className="w-full max-w-md rounded-3xl border border-white/[0.08] bg-[#111116] p-7 text-center sm:p-9">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/10 text-red-400">
            <KeyRound size={28} />
          </div>

          <h1 className="mt-6 text-2xl font-bold">Invalid reset link</h1>

          <p className="mt-3 text-sm leading-6 text-zinc-400">
            This password reset link is missing or invalid. Please request a
            new password reset link.
          </p>

          <Link
            href="/forgot-password"
            className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-violet-500"
          >
            Request a new link
          </Link>

          <Link
            href="/login"
            className="mt-4 inline-flex items-center gap-2 text-sm text-zinc-500 transition hover:text-white"
          >
            <ArrowLeft size={15} />
            Back to login
          </Link>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center px-4 py-16">
        <div className="w-full max-w-md rounded-3xl border border-white/[0.08] bg-[#111116] p-7 text-center sm:p-9">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400">
            <CheckCircle2 size={30} />
          </div>

          <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
            <ShieldCheck size={14} />
            PASSWORD UPDATED
          </div>

          <h1 className="mt-5 text-3xl font-bold">All Set!</h1>

          <p className="mt-3 text-sm leading-6 text-zinc-400">
            Your password has been changed successfully. You can now sign in
            with your new password.
          </p>

          <button
            type="button"
            onClick={() => router.replace("/login")}
            className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-violet-500"
          >
            Continue to login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-[65vh] items-center justify-center overflow-hidden px-4 py-16">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-700/10 blur-[120px]" />

      <div className="relative w-full max-w-md rounded-3xl border border-white/[0.08] bg-[#111116] p-7 shadow-2xl shadow-black/20 sm:p-9">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-300">
          <LockKeyhole size={28} />
        </div>

        <div className="mt-6 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1.5 text-xs font-semibold text-violet-300">
            <ShieldCheck size={14} />
            ACCOUNT SECURITY
          </div>

          <h1 className="text-3xl font-bold tracking-tight">
            Reset Password
          </h1>

          <p className="mt-3 text-sm leading-6 text-zinc-500">
            Create a new secure password for your CINPLEX account.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label htmlFor="new-password" className={labelClass}>
              New password
            </label>

            <div className="relative">
              <input
                id="new-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={12}
                maxLength={128}
                autoComplete="new-password"
                placeholder="Enter your new password"
                className={inputClass}
                required
                disabled={loading}
              />

              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 transition hover:text-white"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="confirm-password" className={labelClass}>
              Confirm new password
            </label>

            <div className="relative">
              <input
                id="confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                maxLength={128}
                autoComplete="new-password"
                placeholder="Confirm your new password"
                className={inputClass}
                required
                disabled={loading}
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword((value) => !value)
                }
                aria-label={
                  showConfirmPassword
                    ? "Hide confirmation password"
                    : "Show confirmation password"
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 transition hover:text-white"
              >
                {showConfirmPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-4">
            <p className="text-xs font-semibold text-zinc-300">
              Password requirements
            </p>

            <ul className="mt-2 space-y-1.5 text-xs leading-5 text-zinc-500">
              <li>• 12–128 characters</li>
              <li>• At least one uppercase letter</li>
              <li>• At least one lowercase letter</li>
              <li>• At least one number</li>
              <li>• At least one special character</li>
            </ul>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Resetting password...
              </>
            ) : (
              <>
                <LockKeyhole size={18} />
                Reset password
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 text-sm text-zinc-500 transition hover:text-white"
          >
            <ArrowLeft size={15} />
            Back to login
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <main className="min-h-screen overflow-hidden bg-[#08080c] text-white">
      <Navbar
        search={search}
        searchOpen={searchOpen}
        onSearchChange={setSearch}
        onToggleSearch={() => setSearchOpen((value) => !value)}
      />

      <Suspense
        fallback={
          <div className="flex min-h-[65vh] items-center justify-center">
            <Loader2 size={32} className="animate-spin text-violet-400" />
          </div>
        }
      >
        <ResetPasswordContent />
      </Suspense>

      <Footer />
    </main>
  );
}
