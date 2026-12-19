"use client";

import { useAuth } from "@/lib/context/AuthContext";

export default function AuthButton() {
  const { user, loading, isAdmin, isConfigured, signInWithGoogle, signOut } =
    useAuth();

  if (!isConfigured) {
    return null;
  }

  if (loading) {
    return (
      <div className="h-8 w-16 animate-pulse rounded-lg border border-hairline bg-surface-muted" />
    );
  }

  if (!user) {
    return (
      <button
        type="button"
        onClick={signInWithGoogle}
        className="rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-hairline-strong hover:text-ink"
      >
        Admin
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {isAdmin && (
        <span className="hidden rounded-md bg-accent-soft px-2 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-accent sm:inline-flex">
          Admin
        </span>
      )}
      <button
        type="button"
        onClick={signOut}
        className="flex items-center gap-1.5 rounded-lg border border-hairline bg-surface py-1 pl-1 pr-2.5 text-xs font-medium text-ink-secondary transition-colors hover:border-hairline-strong hover:text-ink"
      >
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt={user.displayName || "User"}
            className="h-5 w-5 rounded-md object-cover"
          />
        ) : (
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-accent-soft text-[10px] font-semibold text-accent">
            {user.displayName?.charAt(0) || "U"}
          </span>
        )}
        <span className="hidden sm:inline">Sign out</span>
      </button>
    </div>
  );
}
