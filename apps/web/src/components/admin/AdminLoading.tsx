interface AdminLoadingProps {
  message?: string;
  fullScreen?: boolean;
}

export default function AdminLoading({
  message = "Loading admin data...",
  fullScreen = false,
}: AdminLoadingProps) {
  return (
    <div
      className={`flex items-center justify-center ${
        fullScreen ? "min-h-screen" : "min-h-[300px]"
      }`}
    >
      <div className="text-center">
        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-red-500" />

        <p className="text-sm text-gray-400">{message}</p>
      </div>
    </div>
  );
}
