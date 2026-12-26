interface MovieSkeletonProps {
  landscape?: boolean;
}

export default function MovieSkeleton({
  landscape = false,
}: MovieSkeletonProps) {
  return (
    <div className="min-w-0 animate-pulse">
      <div
        className={`relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#151d2c] ${
          landscape ? "aspect-video" : "aspect-[2/3]"
        }`}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-white/[0.04] via-transparent to-white/[0.02]" />

        <div className="absolute bottom-4 left-4 right-4">
          <div className="mb-2 h-3 w-1/3 rounded-full bg-white/10" />
          <div className="h-5 w-3/4 rounded-full bg-white/10" />
        </div>
      </div>

      <div className="mt-3 space-y-2">
        <div className="h-4 w-3/4 rounded-full bg-white/10" />
        <div className="h-3 w-1/2 rounded-full bg-white/[0.06]" />
      </div>
    </div>
  );
}
