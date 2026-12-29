import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'DraftSpace — Beginner-Friendly 2D/3D House Designer',
  description:
    'Design accurate floor plans and live 3D homes right in your browser. Exact millimeter measurements, multi-story & open rooftop decks, procedural furniture, and instant sharing with zero signup.',
  openGraph: {
    title: 'DraftSpace — 2D/3D House Designer',
    description:
      'Drag-and-drop architectural space planner with exact real-world measurements, live 3D walkthrough, and open rooftop deck support.',
    type: 'website',
    siteName: 'DraftSpace',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'DraftSpace — 2D/3D House Designer',
    description:
      'Beginner-friendly 2D blueprint & live 3D house designer with exact millimeter precision.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased bg-studio-bg text-studio-text overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
