export default function MoviesLoading() {
    return (
      <main className="min-h-screen bg-[#080808] px-6 py-12 text-white">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 h-10 w-56 animate-pulse rounded-lg bg-white/10" />
  
          <div className="mb-8 h-8 w-72 animate-pulse rounded bg-white/10" />
  
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, index) => (
              <div key={index} className="animate-pulse">
                <div className="aspect-[2/3] rounded-xl bg-white/10" />
                <div className="mt-4 h-4 w-3/4 rounded bg-white/10" />
                <div className="mt-2 h-3 w-1/2 rounded bg-white/10" />
              </div>
            ))}
          </div>
        </div>
      </main>
    );
  }