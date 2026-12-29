'use client';

import { useEffect, useRef, useState } from 'react';
import { Cloud, LogOut } from 'lucide-react';
import type { CloudProjectUser } from '@/services/cloudStorage';

interface UserMenuProps {
  user: CloudProjectUser;
  syncLabel?: string;
}

function getInitials(user: CloudProjectUser): string {
  const source = user.fullName?.trim() || user.email?.trim() || 'U';
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function UserMenu({ user, syncLabel = 'Synced to cloud' }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const showAvatar = Boolean(user.avatarUrl) && !imgFailed;
  const initials = getInitials(user);

  return (
    <div className="relative shrink-0" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title={user.email ?? user.fullName ?? 'Account'}
        className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-blue-50 text-[10.5px] font-semibold text-blue-700 hover:border-blue-400 transition-colors"
        aria-label="Account menu"
      >
        {showAvatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.avatarUrl!}
            alt={user.fullName ?? 'User avatar'}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          initials
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-popover z-50 text-xs">
          <div className="px-2.5 py-2 space-y-0.5">
            <div className="truncate font-semibold text-slate-900">
              {user.fullName || 'DraftSpace Account'}
            </div>
            {user.email && (
              <div className="truncate text-[11px] text-slate-500">{user.email}</div>
            )}
            <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
              <Cloud className="h-3 w-3" />
              {syncLabel}
            </div>
          </div>

          <div className="my-1 h-px bg-slate-100" />

          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-rose-700 hover:bg-rose-50 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
