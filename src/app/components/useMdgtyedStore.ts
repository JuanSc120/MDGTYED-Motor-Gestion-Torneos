"use client";

import { useCallback, useEffect, useState } from "react";
import type { AuthSession, SafeUser } from "@/domain/auth";
import { UserRole } from "@/domain/entities/types";
import { getClientMdgtyedContainer, MdgtyedContainer } from "@/infrastructure/MdgtyedContainer";
import { InMemoryTournamentRepository } from "@/infrastructure/repositories/InMemoryTournamentRepository";
import {
  SESSION_STORAGE_KEY,
  USERS_STORAGE_KEY,
} from "@/infrastructure/repositories/LocalStorageAuthRepository";
import type { TournamentSummary } from "./types";

export const AUTH_CHANGED_EVENT = "mdgtyed:auth-changed";

export function notifyAuthChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(AUTH_CHANGED_EVENT));
}

export function useMdgtyedContainer(): {
  container: MdgtyedContainer | null;
  revision: number;
  refresh: () => void;
  listSummaries: (viewerRole: UserRole) => TournamentSummary[];
  getSerialized: (id: string) => ReturnType<typeof InMemoryTournamentRepository.serialize> | null;
} {
  const [container, setContainer] = useState<MdgtyedContainer | null>(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    setContainer(getClientMdgtyedContainer());

    const onSync = () => setRevision((r) => r + 1);
    const onStorage = (e: StorageEvent) => {
      if (
        e.key === SESSION_STORAGE_KEY ||
        e.key === USERS_STORAGE_KEY ||
        e.key === "mdgtyed_tournaments_v4" ||
        e.key === "mdgtyed_audit_v4"
      ) {
        setRevision((r) => r + 1);
      }
    };

    window.addEventListener(AUTH_CHANGED_EVENT, onSync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, onSync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const refresh = useCallback(() => {
    setRevision((r) => r + 1);
  }, []);

  const listSummaries = useCallback(
    (viewerRole: UserRole): TournamentSummary[] => {
      if (!container) return [];
      return container.tournamentService
        .listTournaments({ viewerRole })
        .map((t) => ({
          id: t.id,
          name: t.name,
          organizer: t.organizer,
          category: t.category,
          disciplineId: t.disciplineId,
          modality: t.modality,
          format: t.format,
          seriesFormat: t.seriesFormat,
          status: t.getStatus(),
          isPublished: t.getIsPublished(),
          participantCount: t.getParticipants().length,
          maxParticipants: t.capacity.max,
          dateRange: t.disciplineConfig?.dateRange,
          location: t.disciplineConfig?.location,
          prizePool: t.disciplineConfig?.prizePool,
        }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [container, revision]
  );

  const getSerialized = useCallback(
    (id: string) => {
      if (!container) return null;
      const found = container.tournamentRepo.findById(id);
      return found ? InMemoryTournamentRepository.serialize(found) : null;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [container, revision]
  );

  return { container, revision, refresh, listSummaries, getSerialized };
}

export function useAuthSession(): {
  container: MdgtyedContainer | null;
  session: AuthSession | null;
  user: SafeUser | null;
  role: UserRole;
  actorName: string;
  ready: boolean;
  refreshAuth: () => void;
  logout: () => void;
} {
  const { container, revision, refresh } = useMdgtyedContainer();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [user, setUser] = useState<SafeUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!container) return;
    const active = container.authService.getActiveSession();
    if (active) {
      setSession(active.session);
      setUser(active.user);
    } else {
      setSession(null);
      setUser(null);
    }
    setReady(true);
  }, [container, revision]);

  const refreshAuth = useCallback(() => {
    refresh();
    notifyAuthChanged();
  }, [refresh]);

  const logout = useCallback(() => {
    if (!container) return;
    container.authService.logout();
    setSession(null);
    setUser(null);
    refresh();
    notifyAuthChanged();
  }, [container, refresh]);

  const role: UserRole = session?.role ?? "SPECTATOR";
  const actorName = user?.name ?? "Visitante";

  return {
    container,
    session,
    user,
    role,
    actorName,
    ready,
    refreshAuth,
    logout,
  };
}

export function useActiveRole(): [UserRole, (role: UserRole) => void] {
  const { role, refreshAuth } = useAuthSession();
  const setRole = useCallback(() => {
    refreshAuth();
  }, [refreshAuth]);
  return [role, setRole];
}
