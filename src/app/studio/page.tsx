'use client';

export default function StudioPage() {
  return (
    <main className="h-screen w-screen flex items-center justify-center bg-studio-bg text-studio-text">
      <div className="text-center space-y-2">
        <h1 className="text-xl font-semibold">DraftSpace Studio</h1>
        <p className="text-sm text-studio-muted">
          Foundation ready. StudioShell will mount here via dynamic import (ssr: false).
        </p>
      </div>
    </main>
  );
}
