"use client";

import { useCallback, useEffect, useState } from "react";
import type { UserRole } from "@/domain/entities/types";
import type { EffectiveTournamentRole } from "@/infrastructure/auth/permissions";
import type { SerializedTournament } from "@/infrastructure/repositories/InMemoryTournamentRepository";
import type { TournamentSummary } from "./types";

export const AUTH_CHANGED_EVENT = "mdgtyed:auth-changed";

export type AppSessionRole = "ADMIN" | "USER" | "SPECTATOR";

export interface AuthenticatedApiUser {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "USER";
  twoFactorEnabled: boolean;
  createdAt?: string;
}

export function notifyAuthChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(AUTH_CHANGED_EVENT));
}

function toUiRole(role?: string | null): UserRole {
  if (role === "ADMIN" || role === "USER") return "ORGANIZER";
  if (role === "SCOREKEEPER" || role === "REFEREE") return "REFEREE";
  return "SPECTATOR";
}

export function useAuthSession(): {
  user: AuthenticatedApiUser | null;
  session: {
    userId: string;
    role: UserRole;
    appRole: "ADMIN" | "USER";
    twoFactorVerified: boolean;
  } | null;
  role: UserRole;
  appRole: AppSessionRole;
  isAuthenticated: boolean;
  isAdmin: boolean;
  actorName: string;
  ready: boolean;
  refreshAuth: () => void;
  logout: () => Promise<void>;
} {
  const [user, setUser] = useState<AuthenticatedApiUser | null>(null);
  const [twoFactorVerified, setTwoFactorVerified] = useState(false);
  const [ready, setReady] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    const loadSession = async () => {
      try {
        const res = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        if (!res.ok) {
          if (active) {
            setUser(null);
            setTwoFactorVerified(false);
          }
          return;
        }
        const data = (await res.json()) as {
          authenticated?: boolean;
          twoFactorVerified?: boolean;
          user?: AuthenticatedApiUser | null;
        };
        if (active) {
          if (data.authenticated && data.user) {
            setUser(data.user);
            setTwoFactorVerified(Boolean(data.twoFactorVerified ?? true));
          } else {
            setUser(null);
            setTwoFactorVerified(false);
          }
        }
      } catch {
        if (active) {
          setUser(null);
          setTwoFactorVerified(false);
        }
      } finally {
        if (active) {
          setReady(true);
        }
      }
    };

    void loadSession();

    const onSync = () => setTick((t) => t + 1);
    window.addEventListener(AUTH_CHANGED_EVENT, onSync);
    return () => {
      active = false;
      window.removeEventListener(AUTH_CHANGED_EVENT, onSync);
    };
  }, [tick]);

  const refreshAuth = useCallback(() => {
    setTick((t) => t + 1);
    notifyAuthChanged();
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // Ignorar fallo de red al limpiar sesión local
    }
    setUser(null);
    setTwoFactorVerified(false);
    setTick((t) => t + 1);
    notifyAuthChanged();
  }, []);

  const appRole: AppSessionRole = user?.role ?? "SPECTATOR";
  const role: UserRole = toUiRole(appRole);
  const isAuthenticated = Boolean(user);
  const isAdmin = user?.role === "ADMIN";
  const actorName = user?.name ?? "Visitante";
  const session = user
    ? {
        userId: user.id,
        role,
        appRole: user.role,
        twoFactorVerified,
      }
    : null;

  return {
    user,
    session,
    role,
    appRole,
    isAuthenticated,
    isAdmin,
    actorName,
    ready,
    refreshAuth,
    logout,
  };
}

type FeedTournamentRecord = SerializedTournament & {
  ownerId?: string;
  isOwner?: boolean;
  effectiveRole?: EffectiveTournamentRole;
};

export function useTournamentsFeed(): {
  loading: boolean;
  tournaments: FeedTournamentRecord[];
  summaries: TournamentSummary[];
  refresh: () => void;
} {
  const [tournaments, setTournaments] = useState<FeedTournamentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/tournaments", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          tournaments?: FeedTournamentRecord[];
        };
        if (active && Array.isArray(data.tournaments)) {
          setTournaments(data.tournaments);
        }
      } catch {
        // Ignore gracefully
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    const onAuthChanged = () => setRevision((r) => r + 1);
    window.addEventListener(AUTH_CHANGED_EVENT, onAuthChanged);
    return () => {
      active = false;
      window.removeEventListener(AUTH_CHANGED_EVENT, onAuthChanged);
    };
  }, [revision]);

  const refresh = useCallback(() => {
    setRevision((r) => r + 1);
  }, []);

  const summaries: TournamentSummary[] = tournaments.map((t) => ({
    id: t.id,
    name: t.name,
    organizer: t.organizer,
    category: t.category,
    disciplineId: t.disciplineId,
    modality: t.modality,
    format: t.format,
    seriesFormat: t.seriesFormat,
    status: t.state,
    isPublished: t.isPublished,
    participantCount: t.participants.length,
    maxParticipants: t.capacity.max,
    dateRange: t.disciplineConfig?.dateRange,
    location: t.disciplineConfig?.location,
    prizePool: t.disciplineConfig?.prizePool,
    ownerId: t.ownerId,
    isOwner: t.isOwner,
    effectiveRole: t.effectiveRole,
  }));

  return { loading, tournaments, summaries, refresh };
}

export function useActiveRole(): [UserRole, (role: UserRole) => void] {
  const { role, refreshAuth } = useAuthSession();
  const setRole = useCallback(() => {
    refreshAuth();
  }, [refreshAuth]);
  return [role, setRole];
}
