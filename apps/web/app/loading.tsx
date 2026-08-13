export default function Loading() {
  return (
    <div className="mx-auto min-h-[70vh] max-w-7xl animate-pulse px-5 py-16 lg:px-8">
      <div className="h-5 w-28 rounded bg-muted" />
      <div className="mt-5 h-12 max-w-2xl rounded bg-muted" />
      <div className="mt-4 h-6 max-w-xl rounded bg-muted" />
      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-52 rounded-2xl border bg-card" />
        ))}
      </div>
    </div>
  )
}
