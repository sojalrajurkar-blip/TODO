export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center px-6 py-12 text-center">
      <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-medium text-slate-700">
        Phase 0 · Foundation
      </span>
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">AI Agent TODO</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        Foundation skeleton is running. Check{" "}
        <code className="rounded bg-slate-200 px-1.5 py-0.5 text-xs">/api/health</code> for app and
        database status.
      </p>
    </main>
  );
}
