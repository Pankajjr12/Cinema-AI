import { AlertCircle, RefreshCw } from "lucide-react";

interface ErrorMessageProps {
  message: string;
  onRetry?: () => void;
}

export default function ErrorMessage({
  message,
  onRetry,
}: ErrorMessageProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-red-400/15 bg-gradient-to-br from-red-500/[0.08] via-[#111827] to-[#0c1220] p-5 shadow-lg shadow-black/10">
      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-red-500/[0.07] blur-3xl" />

      <div className="relative flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-400/15 bg-red-400/10 text-red-400">
          <AlertCircle size={19} />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-white">
            Something went wrong
          </h3>

          <p className="mt-1 text-sm leading-relaxed text-slate-400">
            {message}
          </p>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-red-400/20 bg-red-400/[0.08] px-3.5 py-2 text-sm font-semibold text-red-300 transition duration-300 hover:border-red-400/40 hover:bg-red-400/15 hover:text-red-200"
            >
              <RefreshCw size={15} />
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}