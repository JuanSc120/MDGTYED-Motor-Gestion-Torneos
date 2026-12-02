import { CrestIcon, CrestStyle, Participant } from "@/domain/entities/Participant";
import { Player } from "@/domain/entities/Player";
import { Tournament } from "@/domain/entities/Tournament";
import { DISCIPLINE_CATALOG, TournamentFormat, UserRole } from "@/domain/entities/types";
import {
  AuthorizationError,
  InvalidStateTransitionError,
  ValidationError,
} from "@/domain/errors/DomainError";
import { DoubleEliminationGenerator } from "@/domain/fixture/DoubleEliminationGenerator";
import { GroupStagePlayoffsGenerator } from "@/domain/fixture/GroupStagePlayoffsGenerator";
import { IFixtureGenerator } from "@/domain/fixture/IFixtureGenerator";
import { RoundRobinGenerator } from "@/domain/fixture/RoundRobinGenerator";
import { SingleEliminationGenerator } from "@/domain/fixture/SingleEliminationGenerator";
import { SwissStageGenerator } from "@/domain/fixture/SwissStageGenerator";
import { ITournamentRepository } from "@/infrastructure/repositories/InMemoryTournamentRepository";
import { AuditLogService } from "./AuditLogService";

interface DemoRosterPreset {
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  crestStyle: CrestStyle;
  crestIcon: CrestIcon;
  players: string[];
}

const ESPORTS_DEMO_TEAMS: readonly DemoRosterPreset[] = [
  { name: "Leviatán", shortName: "LEV", primaryColor: "#0EA5E9", secondaryColor: "#0F172A", crestStyle: "wing", crestIcon: "dragon", players: ["kiNgg", "aspas", "Mazino", "tex", "C0M"] },
  { name: "KRÜ Esports", shortName: "KRU", primaryColor: "#EC4899", secondaryColor: "#1E1B4B", crestStyle: "hexagon", crestIcon: "bolt", players: ["keznit", "Melser", "Shyy", "heat", "mta"] },
  { name: "Sentinels", shortName: "SEN", primaryColor: "#EF4444", secondaryColor: "#18181B", crestStyle: "shield", crestIcon: "tiger", players: ["TenZ", "zekken", "johnqt", "Sacy", "Zellsis"] },
  { name: "LOUD", shortName: "LOUD", primaryColor: "#22C55E", secondaryColor: "#052E16", crestStyle: "hexagon", crestIcon: "bolt", players: ["Less", "Saadhak", "cauanzin", "tuyz", "pANcada"] },
  { name: "Fnatic", shortName: "FNC", primaryColor: "#F97316", secondaryColor: "#18181B", crestStyle: "crest", crestIcon: "phoenix", players: ["Boaster", "Derke", "Alfajer", "Chronicle", "Leo"] },
  { name: "Paper Rex", shortName: "PRX", primaryColor: "#F43F5E", secondaryColor: "#312E81", crestStyle: "wing", crestIcon: "dragon", players: ["f0rsakeN", "something", "Jinggg", "d4v41", "mindfreak"] },
  { name: "DRX", shortName: "DRX", primaryColor: "#3B82F6", secondaryColor: "#0F172A", crestStyle: "shield", crestIcon: "eagle", players: ["MaKo", "BuZz", "Foxy9", "BeYN", "Flashback"] },
  { name: "Team Heretics", shortName: "TH", primaryColor: "#A855F7", secondaryColor: "#171717", crestStyle: "crest", crestIcon: "skull", players: ["Boo", "MiniBoo", "benjyfishy", "RieNs", "Wo0t"] },
  { name: "G2 Esports", shortName: "G2", primaryColor: "#E11D48", secondaryColor: "#0F172A", crestStyle: "hexagon", crestIcon: "wolf", players: ["valyn", "trent", "JonahP", "leaf", "icy"] },
  { name: "NRG Esports", shortName: "NRG", primaryColor: "#06B6D4", secondaryColor: "#090D16", crestStyle: "shield", crestIcon: "star", players: ["FNS", "s0m", "Ethan", "crashies", "Victor"] },
  { name: "Gen.G", shortName: "GEN", primaryColor: "#EAB308", secondaryColor: "#111827", crestStyle: "crest", crestIcon: "tiger", players: ["Munchkin", "t3xture", "Meteor", "Lakia", "Karon"] },
  { name: "EDward Gaming", shortName: "EDG", primaryColor: "#DC2626", secondaryColor: "#0F172A", crestStyle: "wing", crestIcon: "lion", players: ["ZmjjKK", "CHICHOO", "nobody", "Smoggy", "S1Mon"] },
  { name: "Cloud9", shortName: "C9", primaryColor: "#38BDF8", secondaryColor: "#0C4A6E", crestStyle: "hexagon", crestIcon: "trident", players: ["OXY", "Xeppaa", "runi", "moose", "vanity"] },
  { name: "100 Thieves", shortName: "100T", primaryColor: "#EF4444", secondaryColor: "#09090B", crestStyle: "shield", crestIcon: "classic", players: ["Asuna", "Cryocells", "bang", "eeiu", "Boostio"] },
  { name: "NAVI", shortName: "NAVI", primaryColor: "#FACC15", secondaryColor: "#1E293B", crestStyle: "wing", crestIcon: "crown", players: ["ANGE1", "Shao", "Zyppan", "ardiis", "SUYGETSU"] },
  { name: "Team Liquid", shortName: "TL", primaryColor: "#2563EB", secondaryColor: "#0B1120", crestStyle: "crest", crestIcon: "trident", players: ["Jamppi", "nAts", "Enzo", "Keiko", "Mistic"] },
];

const SPORTS_DEMO_TEAMS: readonly DemoRosterPreset[] = [
  { name: "Ingeniería FC", shortName: "ING", primaryColor: "#10B981", secondaryColor: "#064E3B", crestStyle: "shield", crestIcon: "trident", players: ["Carlos Ruiz", "Mateo Díaz", "Juan Torres"] },
  { name: "Arquitectura SC", shortName: "ARQ", primaryColor: "#38BDF8", secondaryColor: "#0C4A6E", crestStyle: "crest", crestIcon: "crown", players: ["Luis Mora", "Sofía Gómez", "Daniel Cruz"] },
  { name: "Derecho United", shortName: "DER", primaryColor: "#F59E0B", secondaryColor: "#451A03", crestStyle: "shield", crestIcon: "lion", players: ["Andrés Pérez", "Julián Vega", "Tomás Gil"] },
  { name: "Administración Athletic", shortName: "ADM", primaryColor: "#EF4444", secondaryColor: "#450A0A", crestStyle: "crest", crestIcon: "eagle", players: ["Camila Rojas", "David León", "Nicolás Paz"] },
  { name: "Medicina Atlético", shortName: "MED", primaryColor: "#14B8A6", secondaryColor: "#134E4A", crestStyle: "hexagon", crestIcon: "phoenix", players: ["Valentina Soto", "Sebastián Cano", "Gabriel Ortiz"] },
  { name: "Psicología Club", shortName: "PSI", primaryColor: "#A855F7", secondaryColor: "#3B0764", crestStyle: "wing", crestIcon: "wolf", players: ["Mariana Silva", "Felipe Reyes", "Diego Castro"] },
  { name: "Contaduría Real", shortName: "CON", primaryColor: "#3B82F6", secondaryColor: "#172554", crestStyle: "crest", crestIcon: "crown", players: ["Paula Méndez", "Esteban Lara", "Simón Vargas"] },
  { name: "Sistemas Deportivo", shortName: "SIS", primaryColor: "#06B6D4", secondaryColor: "#083344", crestStyle: "hexagon", crestIcon: "bolt", players: ["Laura Navarro", "Alejandro Peña", "Iván Ríos"] },
  { name: "Economía Sporting", shortName: "ECO", primaryColor: "#84CC16", secondaryColor: "#1A2E05", crestStyle: "shield", crestIcon: "classic", players: ["Lucía Pardo", "Samuel Nieto", "Oscar Mejía"] },
  { name: "Comunicación CF", shortName: "COM", primaryColor: "#EC4899", secondaryColor: "#500724", crestStyle: "wing", crestIcon: "star", players: ["Sara Morales", "Kevin Suárez", "Bruno Arias"] },
  { name: "Diseño Titanes", shortName: "DIS", primaryColor: "#F97316", secondaryColor: "#431407", crestStyle: "hexagon", crestIcon: "dragon", players: ["Elena Quintero", "Martín Hoyos", "César Acosta"] },
  { name: "Industrial Halcones", shortName: "IND", primaryColor: "#6366F1", secondaryColor: "#1E1B4B", crestStyle: "wing", crestIcon: "eagle", players: ["Natalia Ibáñez", "Fabián Ochoa", "Hugo Blanco"] },
  { name: "Ciencias Unión", shortName: "CIE", primaryColor: "#22C55E", secondaryColor: "#052E16", crestStyle: "crest", crestIcon: "tiger", players: ["Valeria Franco", "Cristian Mora", "Emilio Cárdenas"] },
  { name: "Educación FC", shortName: "EDU", primaryColor: "#EAB308", secondaryColor: "#422006", crestStyle: "shield", crestIcon: "star", players: ["Andrea Lozano", "Pablo Parra", "Raúl Cortés"] },
  { name: "Posgrados AC", shortName: "POS", primaryColor: "#8B5CF6", secondaryColor: "#2E1065", crestStyle: "hexagon", crestIcon: "phoenix", players: ["Diana Correa", "Jorge Serrano", "Ivonne Rincón"] },
  { name: "Egresados Star", shortName: "EGR", primaryColor: "#F43F5E", secondaryColor: "#4C0519", crestStyle: "crest", crestIcon: "skull", players: ["Tatiana Arias", "Héctor Bernal", "Mauricio Salazar"] },
];

export class ParticipantService {
  private readonly swissGenerator = new SwissStageGenerator();
  private readonly generators: Record<TournamentFormat, IFixtureGenerator> = {
    ROUND_ROBIN: new RoundRobinGenerator(),
    SINGLE_ELIMINATION: new SingleEliminationGenerator(),
    DOUBLE_ELIMINATION: new DoubleEliminationGenerator(),
    SWISS_STAGE: this.swissGenerator,
    GROUPS_PLAYOFFS: new GroupStagePlayoffsGenerator(),
  };

  constructor(
    private readonly tournamentRepo: ITournamentRepository,
    private readonly auditService: AuditLogService
  ) {}

  public openRegistration(
    tournamentId: string,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    const prev = tournament.getStatus();
    tournament.openRegistration(expectedVersion);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "TOURNAMENT",
      entityId: tournamentId,
      action: "OPEN_REGISTRATION",
      actor,
      role,
      reason: "Apertura de inscripciones",
      previousValue: prev,
      newValue: tournament.getStatus(),
    });
    return tournament;
  }

  public registerParticipant(
    tournamentId: string,
    participant: Participant,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    tournament.registerParticipant(participant, expectedVersion);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "PARTICIPANT",
      entityId: participant.id,
      action: "REGISTER_PARTICIPANT",
      actor,
      role,
      reason: `Inscripción de ${participant.name}`,
      newValue: { id: participant.id, name: participant.name },
    });
    return tournament;
  }

  public editParticipant(
    tournamentId: string,
    participant: Participant,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    tournament.assertVersion(expectedVersion);
    if (tournament.getStatus() === "FINALIZED") {
      throw new InvalidStateTransitionError(
        "No se pueden editar participantes en un torneo Finalizado."
      );
    }
    const duplicateName = tournament
      .getParticipants()
      .some(
        (p) =>
          p.id !== participant.id &&
          p.name.toLowerCase() === participant.name.toLowerCase()
      );
    if (duplicateName) {
      throw new ValidationError(
        `Ya existe otro participante llamado "${participant.name}".`
      );
    }
    const prev = tournament.getParticipantById(participant.id);
    tournament.replaceInternalParticipant(participant);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "PARTICIPANT",
      entityId: participant.id,
      action: "EDIT_PARTICIPANT",
      actor,
      role,
      reason: `Actualización de ${participant.name}`,
      previousValue: prev ? { id: prev.id, name: prev.name } : undefined,
      newValue: { id: participant.id, name: participant.name },
    });
    return tournament;
  }

  public removeParticipant(
    tournamentId: string,
    participantId: string,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    tournament.removeParticipant(participantId, expectedVersion);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "PARTICIPANT",
      entityId: participantId,
      action: "REMOVE_PARTICIPANT",
      actor,
      role,
      reason: `Retiro de participante ${participantId}`,
    });
    return tournament;
  }

  public seedDemoParticipants(
    tournamentId: string,
    actor = "Organizador MDGTYED",
    role: UserRole = "ORGANIZER"
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    if (tournament.getStatus() === "DRAFT") {
      tournament.openRegistration();
    }
    if (tournament.getStatus() !== "REGISTRATION_OPEN" || tournament.isRegistrationClosed()) {
      throw new InvalidStateTransitionError(
        "Solo se pueden generar participantes de prueba con inscripciones abiertas."
      );
    }

    const meta = DISCIPLINE_CATALOG[tournament.disciplineId];
    const presets = meta.category === "ESPORTS" ? ESPORTS_DEMO_TEAMS : SPORTS_DEMO_TEAMS;
    const existingNames = new Set(
      tournament.getParticipants().map((p) => p.name.toLowerCase())
    );
    const remainingSlots = tournament.capacity.max - tournament.getParticipants().length;
    if (remainingSlots <= 0) {
      throw new ValidationError("El torneo ya alcanzó su capacidad máxima de participantes.");
    }

    let added = 0;
    for (let i = 0; i < remainingSlots; i++) {
      const preset = presets[i % presets.length]!;
      const suffix = i >= presets.length ? ` #${Math.floor(i / presets.length) + 1}` : "";
      const candidateName = `${preset.name}${suffix}`;
      if (existingNames.has(candidateName.toLowerCase())) {
        continue;
      }
      const pId = `prt_${Date.now().toString(36)}_${i}_${Math.random().toString(36).slice(2, 5)}`;
      const players = preset.players.map(
        (plName, idx) =>
          new Player({
            id: `${pId}_p${idx + 1}`,
            name: plName,
            participantId: pId,
            number: idx + 1,
            ign: meta.category === "ESPORTS" ? plName : undefined,
          })
      );
      const participant = new Participant({
        id: pId,
        name: candidateName,
        shortName: preset.shortName,
        tag: preset.shortName,
        primaryColor: preset.primaryColor,
        secondaryColor: preset.secondaryColor,
        crestStyle: preset.crestStyle,
        crestIcon: preset.crestIcon,
        seed: tournament.getParticipants().length + 1,
        players,
      });
      tournament.registerParticipant(participant);
      existingNames.add(candidateName.toLowerCase());
      added += 1;
    }

    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "PARTICIPANT",
      entityId: tournamentId,
      action: "SEED_DEMO_PARTICIPANTS",
      actor,
      role,
      reason: `Carga rápida de ${added} participantes de demostración (${meta.name})`,
      newValue: { added, total: tournament.getParticipants().length },
    });
    return tournament;
  }

  public closeRegistration(
    tournamentId: string,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    tournament.closeRegistration(expectedVersion);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "TOURNAMENT",
      entityId: tournamentId,
      action: "CLOSE_REGISTRATION",
      actor,
      role,
      reason: "Cierre de inscripciones",
    });
    return tournament;
  }

  public reopenRegistration(
    tournamentId: string,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    tournament.reopenRegistration(expectedVersion);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "TOURNAMENT",
      entityId: tournamentId,
      action: "REOPEN_REGISTRATION",
      actor,
      role,
      reason: "Reapertura de inscripciones",
    });
    return tournament;
  }

  public generateFixture(
    tournamentId: string,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    const generator = this.generators[tournament.format];
    const matches = generator.generate({
      tournamentId: tournament.id,
      participants: tournament.getParticipants(),
      phases: tournament.phases,
      seriesFormat: tournament.seriesFormat,
    });
    tournament.setMatches(matches, expectedVersion);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "TOURNAMENT",
      entityId: tournamentId,
      action: "GENERATE_FIXTURE",
      actor,
      role,
      reason: `Generación automática de fixture (${tournament.format})`,
      newValue: { matchCount: matches.length },
    });
    return tournament;
  }

  public generateSwissNextRound(
    tournamentId: string,
    actor: string,
    role: UserRole
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    if (tournament.format !== "SWISS_STAGE") {
      throw new ValidationError("Solo los torneos en Formato Suizo admiten rondas dinámicas.");
    }
    if (tournament.getStatus() !== "IN_PROGRESS") {
      throw new InvalidStateTransitionError(
        "El torneo debe estar En Curso para generar la siguiente ronda suiza."
      );
    }
    const existing = tournament.getMatches();
    if (existing.some((m) => !m.isFinished())) {
      throw new InvalidStateTransitionError(
        "Debes finalizar todos los encuentros de la ronda actual antes de emparejar la siguiente."
      );
    }
    const nextRoundMatches = this.swissGenerator.generateNextRound(tournament);
    tournament.setInternalMatches([...existing, ...nextRoundMatches]);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "TOURNAMENT",
      entityId: tournamentId,
      action: "GENERATE_SWISS_ROUND",
      actor,
      role,
      reason: `Emparejamiento de nueva ronda suiza (+${nextRoundMatches.length} encuentros)`,
    });
    return tournament;
  }

  public startTournament(
    tournamentId: string,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    const prev = tournament.getStatus();
    tournament.startTournament(expectedVersion);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "TOURNAMENT",
      entityId: tournamentId,
      action: "START_TOURNAMENT",
      actor,
      role,
      reason: "Inicio oficial del torneo",
      previousValue: prev,
      newValue: tournament.getStatus(),
    });
    return tournament;
  }

  public pauseTournament(
    tournamentId: string,
    actor: string,
    role: UserRole,
    reason: string,
    expectedVersion?: number
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    const prev = tournament.getStatus();
    tournament.pauseTournament(expectedVersion);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "TOURNAMENT",
      entityId: tournamentId,
      action: "PAUSE_TOURNAMENT",
      actor,
      role,
      reason: reason || "Pausa administrativa del torneo",
      previousValue: prev,
      newValue: tournament.getStatus(),
    });
    return tournament;
  }

  public resumeTournament(
    tournamentId: string,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    const prev = tournament.getStatus();
    tournament.resumeTournament(expectedVersion);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "TOURNAMENT",
      entityId: tournamentId,
      action: "RESUME_TOURNAMENT",
      actor,
      role,
      reason: "Reanudación del torneo",
      previousValue: prev,
      newValue: tournament.getStatus(),
    });
    return tournament;
  }

  public finalizeTournament(
    tournamentId: string,
    actor: string,
    role: UserRole,
    expectedVersion?: number
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    const prev = tournament.getStatus();
    tournament.finalizeTournament(expectedVersion);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "TOURNAMENT",
      entityId: tournamentId,
      action: "FINALIZE_TOURNAMENT",
      actor,
      role,
      reason: "Cierre definitivo del torneo",
      previousValue: prev,
      newValue: tournament.getStatus(),
    });
    return tournament;
  }

  public setPublished(
    tournamentId: string,
    published: boolean,
    actor: string,
    role: UserRole
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    const prev = tournament.getIsPublished();
    tournament.setPublished(published);
    this.tournamentRepo.save(tournament);
    this.auditService.record({
      tournamentId,
      entityType: "TOURNAMENT",
      entityId: tournamentId,
      action: published ? "PUBLISH_TOURNAMENT" : "UNPUBLISH_TOURNAMENT",
      actor,
      role,
      reason: published ? "Publicación en portal público" : "Ocultar del portal público",
      previousValue: prev,
      newValue: published,
    });
    return tournament;
  }

  public addOrUpdateRosterPlayer(
    tournamentId: string,
    participantId: string,
    playerInput: {
      id?: string;
      name: string;
      ign?: string;
      number?: number;
      position?: string;
    },
    actor: string,
    role: UserRole
  ): Tournament {
    this.assertOrganizer(role);
    const tournament = this.getOrThrow(tournamentId);
    if (tournament.getStatus() === "FINALIZED") {
      throw new InvalidStateTransitionError(
        "No se puede modificar el roster de un torneo Finalizado."
      );
    }
    const existingParticipant = tournament.getParticipantById(participantId);
    if (!existingParticipant) {
      throw new ValidationError(`No se encontró al participante ${participantId}.`);
    }

    const updatedPlayers = [...existingParticipant.getPlayers()];
    const playerId =
      playerInput.id?.trim() ||
      `${participantId}_p${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 4)}`;

    const nextPlayer = new Player({
      id: playerId,
      name: playerInput.name,
      participantId,
      ign: playerInput.ign?.trim() || undefined,
      number: playerInput.number,
      position: playerInput.position?.trim() || undefined,
    });

    const existingIdx = updatedPlayers.findIndex((pl) => pl.id === playerId);
    if (existingIdx >= 0) {
      updatedPlayers[existingIdx] = nextPlayer;
    } else {
      updatedPlayers.push(nextPlayer);
    }

    const updatedParticipant = new Participant({
      id: existingParticipant.id,
      name: existingParticipant.name,
      shortName: existingParticipant.shortName,
      tag: existingParticipant.tag,
      primaryColor: existingParticipant.primaryColor,
      secondaryColor: existingParticipant.secondaryColor,
      crestStyle: existingParticipant.crestStyle,
      crestIcon: existingParticipant.crestIcon,
      customLogoUrl: existingParticipant.customLogoUrl,
      seed: existingParticipant.seed,
      region: existingParticipant.region,
      players: updatedPlayers,
    });

    tournament.replaceInternalParticipant(updatedParticipant);
    this.tournamentRepo.save(tournament);

    this.auditService.record({
      tournamentId,
      entityType: "PARTICIPANT",
      entityId: participantId,
      action: existingIdx >= 0 ? "UPDATE_ROSTER_PLAYER" : "ADD_ROSTER_PLAYER",
      actor,
      role,
      reason: `${existingIdx >= 0 ? "Edición" : "Incorporación"} de jugador ${nextPlayer.name} en ${existingParticipant.name}`,
      newValue: {
        playerId: nextPlayer.id,
        name: nextPlayer.name,
        ign: nextPlayer.ign,
        number: nextPlayer.number,
        position: nextPlayer.position,
      },
    });
    return tournament;
  }

  private getOrThrow(id: string): Tournament {
    const t = this.tournamentRepo.findById(id);
    if (!t) {
      throw new ValidationError(`No existe el torneo ${id}.`);
    }
    return t;
  }

  private assertOrganizer(role: UserRole): void {
    if (role !== "ORGANIZER") {
      throw new AuthorizationError(
        "Solo un Organizador / Administrador autorizado puede ejecutar esta operación."
      );
    }
  }
}
