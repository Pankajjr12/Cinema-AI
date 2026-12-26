interface AdminErrorProps {
  message: string;
  onRetry?: () => void;
}

export default function AdminError({
  message,
  onRetry,
}: AdminErrorProps) {
  return (
    <div className="flex min-h-[250px] items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/[0.04] p-6">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10 text-red-400">
          <span className="text-xl font-bold">!</span>
        </div>

        <h3 className="text-lg font-semibold text-white">
          Something went wrong
        </h3>

        <p className="mt-2 text-sm leading-6 text-gray-400">
          {message}
        </p>

        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-5 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500"
          >
            Try again
          </button>
        )}
      </div>
    </div>
  );
}
