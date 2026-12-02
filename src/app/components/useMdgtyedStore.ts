"use client";

import { useCallback, useEffect, useState } from "react";
import { UserRole } from "@/domain/entities/types";
import { getClientMdgtyedContainer, MdgtyedContainer } from "@/infrastructure/MdgtyedContainer";
import { InMemoryTournamentRepository } from "@/infrastructure/repositories/InMemoryTournamentRepository";
import type { TournamentSummary } from "./types";

const ROLE_STORAGE_KEY = "mdgtyed_active_role";

export function useActiveRole(): [UserRole, (role: UserRole) => void] {
  const [role, setRoleState] = useState<UserRole>("ORGANIZER");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(ROLE_STORAGE_KEY) as UserRole | null;
      if (saved === "ORGANIZER" || saved === "REFEREE" || saved === "SPECTATOR") {
        setRoleState(saved);
      }
    } catch {
      // Ignore
    }
  }, []);

  const setRole = useCallback((next: UserRole) => {
    setRoleState(next);
    try {
      window.localStorage.setItem(ROLE_STORAGE_KEY, next);
    } catch {
      // Ignore
    }
  }, []);

  return [role, setRole];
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
