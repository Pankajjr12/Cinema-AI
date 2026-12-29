"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  Loader2,
  MailCheck,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { apiFetch } from "@/lib/api";

type VerificationStatus = "loading" | "success" | "error";

interface VerificationResponse {
  success: boolean;
  message: string;
}

interface VerificationRequest {
  token: string;
  promise: Promise<VerificationResponse>;
}

function VerificationContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState<VerificationStatus>("loading");
  const [message, setMessage] = useState("Verifying your email address...");

  // Share one request between React Strict Mode effect executions.
  const verificationRequest = useRef<VerificationRequest | null>(null);

  useEffect(() => {
    let active = true;

    if (!token) {
      const errorMessage =
        "The verification link is invalid or missing its token.";

      setStatus("error");
      setMessage(errorMessage);

      toast.error("Invalid verification link", {
        description: errorMessage,
      });

      return () => {
        active = false;
      };
    }

    setStatus("loading");
    setMessage("Verifying your email address...");

    let request: Promise<VerificationResponse>;

    const existingRequest = verificationRequest.current;

    if (existingRequest?.token === token) {
      // Reuse the request instead of accidentally skipping verification.
      request = existingRequest.promise;
    } else {
      request = apiFetch<VerificationResponse>("/auth/verify-email", {
        method: "POST",
        body: JSON.stringify({ token }),
      });

      verificationRequest.current = {
        token,
        promise: request,
      };
    }

    async function handleVerification() {
      try {
        const response = await request;

        if (!active) return;

        if (!response.success) {
          throw new Error(response.message || "Email verification failed.");
        }

        const successMessage =
          response.message ||
          "Your email address has been verified successfully.";

        setStatus("success");
        setMessage(successMessage);

        toast.success("Email verified successfully!", {
          description: "Your CINPLEX account is ready to use.",
        });
      } catch (error) {
        if (!active) return;

        const errorMessage =
          error instanceof Error
            ? error.message
            : "Email verification failed. Please try again.";

        setStatus("error");
        setMessage(errorMessage);

        toast.error("Email verification failed.", {
          description: errorMessage,
        });
      }
    }

    void handleVerification();

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div className="relative flex min-h-[65vh] items-center justify-center overflow-hidden px-4 py-24">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500/[0.08] blur-[130px]" />

      <div className="pointer-events-none absolute left-[15%] top-[20%] h-64 w-64 rounded-full bg-violet-500/[0.08] blur-[110px]" />

      <div className="relative w-full max-w-lg">
        <div className="rounded-[2rem] border border-white/10 bg-[#101522]/90 p-8 text-center shadow-2xl shadow-black/30 backdrop-blur-2xl sm:p-12">
          <div className="mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-3xl border border-white/10 bg-white/[0.04]">
            {status === "loading" && (
              <Loader2 className="h-9 w-9 animate-spin text-rose-400" />
            )}

            {status === "success" && (
              <CheckCircle2 className="h-10 w-10 text-emerald-400" />
            )}

            {status === "error" && (
              <XCircle className="h-10 w-10 text-rose-400" />
            )}
          </div>

          <div className="mb-3 flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-rose-300">
            <ShieldCheck className="h-4 w-4" />
            CINPLEX Account Security
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {status === "loading" && "Verifying Email"}
            {status === "success" && "You're Verified!"}
            {status === "error" && "Verification Failed"}
          </h1>

          <p className="mx-auto mt-4 max-w-sm text-sm leading-7 text-gray-400">
            {message}
          </p>

          {status === "loading" && (
            <p className="mt-7 text-xs text-gray-500">
              Please keep this page open while we verify your account.
            </p>
          )}

          {status === "success" && (
            <div className="mt-9">
              <div className="mb-6 flex items-center justify-center gap-2 rounded-xl border border-emerald-400/15 bg-emerald-400/[0.06] px-4 py-3 text-sm text-emerald-300">
                <MailCheck className="h-4 w-4 shrink-0" />
                Your account is ready to use.
              </div>

              <Link
                href="/login"
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 px-6 py-4 text-sm font-bold text-white shadow-lg shadow-rose-950/30 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-rose-500/20"
              >
                Continue to Login
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          )}

          {status === "error" && (
            <div className="mt-9 space-y-3">
              <Link
                href="/register"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 px-6 py-4 text-sm font-bold text-white transition-all duration-300 hover:-translate-y-0.5"
              >
                Create Account Again
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/login"
                className="block rounded-xl border border-white/10 px-6 py-4 text-sm font-semibold text-gray-300 transition hover:border-white/20 hover:bg-white/[0.04]"
              >
                Back to Login
              </Link>
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-gray-600">
          Secure streaming starts with a verified account.
        </p>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");

  return (
    <main className="min-h-screen overflow-hidden bg-[#080c14] text-white">
      <Navbar
        search={search}
        searchOpen={searchOpen}
        onSearchChange={setSearch}
        onToggleSearch={() => setSearchOpen((previous) => !previous)}
      />

      <Suspense
        fallback={
          <div className="flex min-h-[65vh] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-rose-400" />
          </div>
        }
      >
        <VerificationContent />
      </Suspense>

      <Footer />
    </main>
  );
}
