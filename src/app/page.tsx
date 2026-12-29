import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 py-16 bg-studio-bg text-studio-text">
      <div className="max-w-xl text-center space-y-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-studio-border bg-studio-panel px-3 py-1 text-xs font-medium text-studio-accent">
          DraftSpace Studio
        </div>
        <h1 className="text-4xl font-semibold tracking-tight">
          Beginner-Friendly 2D &amp; 3D House Designer
        </h1>
        <p className="text-base text-studio-muted">
          Sketch exact millimeter floor plans, preview them live in 3D, and plan multi-story homes
          with open rooftop decks right in your browser.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link
            href="/studio"
            className="inline-flex items-center justify-center rounded-lg bg-studio-accent px-5 py-2.5 text-sm font-medium text-white shadow-panel transition-colors hover:bg-studio-accent-hover"
          >
            Open Studio
          </Link>
        </div>
      </div>
    </main>
  );
}
