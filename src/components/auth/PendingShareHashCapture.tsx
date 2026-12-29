'use client';

import { useEffect } from 'react';
import { MAX_SHARE_HASH_CHARS } from '@/services/urlShare';

export const PENDING_SHARE_HASH_KEY = 'draftspace:pending-share-hash';

export function capturePendingShareHash(): void {
  if (typeof window === 'undefined') return;
  const hash = window.location.hash;
  if (hash && hash.startsWith('#plan=') && hash.length <= MAX_SHARE_HASH_CHARS + 16) {
    try {
      window.sessionStorage.setItem(PENDING_SHARE_HASH_KEY, hash);
    } catch {
      // sessionStorage may be blocked in restricted contexts
    }
  }
}

export function consumePendingShareHash(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const hash = window.sessionStorage.getItem(PENDING_SHARE_HASH_KEY);
    if (hash) {
      window.sessionStorage.removeItem(PENDING_SHARE_HASH_KEY);
    }
    return hash;
  } catch {
    return null;
  }
}

export function PendingShareHashCapture() {
  useEffect(() => {
    capturePendingShareHash();
  }, []);

  return null;
}
