import { describe, expect, it } from "vitest";
import { TournamentBuilder } from "@/domain/builder/TournamentBuilder";
import { Participant } from "@/domain/entities/Participant";
import { ValidationError } from "@/domain/errors/DomainError";
import { GroupStageGenerator } from "@/domain/fixture/GroupStageGenerator";
import { KnockoutGenerator } from "@/domain/fixture/KnockoutGenerator";
import { RoundRobinGenerator } from "@/domain/fixture/RoundRobinGenerator";

describe("Patrón Builder y Generación de Fixtures (CP-01 a CP-04)", () => {
  it("CP-01: Construcción válida crea el torneo en estado Borrador (DRAFT)", () => {
    const builder = new TournamentBuilder();
    const tournament = builder
      .setId("trn_cp01")
      .setName("Copa Universitaria 2026")
      .setModality("FOOTBALL")
      .setFormat("LEAGUE")
      .setCapacity(4, 8)
      .setPhases([{ id: "p1", name: "Liga Regular", type: "LEAGUE" }])
      .setScoringStrategy("FOOTBALL_3_1_0")
      .setTieBreakOrder(["GOAL_DIFFERENCE", "HEAD_TO_HEAD", "GOALS_FOR"])
      .build();

    expect(tournament.id).toBe("trn_cp01");
    expect(tournament.getStatus()).toBe("DRAFT");
    expect(tournament.rules.version).toBe(1);
    expect(tournament.rules.scoringStrategyKey).toBe("FOOTBALL_3_1_0");
  });

  it("CP-02: Parámetros obligatorios faltantes o incompatibles rechazan la construcción", () => {
    const builder = new TournamentBuilder();
    expect(() =>
      builder
        .setName("")
        .setModality("FOOTBALL")
        .setFormat("LEAGUE")
        .setCapacity(1, 4)
        .setScoringStrategy("BASKETBALL_2_1")
        .build()
    ).toThrow(ValidationError);
  });

  it("CP-03: Participante duplicado es rechazado en inscripciones abiertas", () => {
    const tournament = new TournamentBuilder()
      .setName("Liga Pruebas")
      .setModality("FOOTBALL")
      .setFormat("LEAGUE")
      .setCapacity(2, 4)
      .setPhases([{ id: "p1", name: "Liga", type: "LEAGUE" }])
      .setScoringStrategy("FOOTBALL_3_1_0")
      .setTieBreakOrder(["GOAL_DIFFERENCE"])
      .build();

    tournament.openRegistration();
    tournament.registerParticipant(new Participant({ id: "eq_1", name: "Ingeniería FC" }));

    expect(() =>
      tournament.registerParticipant(new Participant({ id: "eq_1", name: "Otro Nombre" }))
    ).toThrow(ValidationError);

    expect(() =>
      tournament.registerParticipant(new Participant({ id: "eq_2", name: "Ingeniería FC" }))
    ).toThrow(ValidationError);
  });

  it("CP-04: Liga de cuatro participantes genera seis encuentros únicos en tres jornadas", () => {
    const participants = ["A", "B", "C", "D"].map(
      (id) => new Participant({ id: `eq_${id}`, name: `Equipo ${id}` })
    );
    const generator = new RoundRobinGenerator();
    const matches = generator.generate({
      tournamentId: "trn_cp04",
      participants,
      phases: [{ id: "p1", name: "Liga", type: "LEAGUE", doubleRoundRobin: false }],
    });

    expect(matches).toHaveLength(6);

    const pairs = new Set<string>();
    for (const m of matches) {
      expect(m.homeParticipantId).not.toBe(m.awayParticipantId);
      const sortedPair = [m.homeParticipantId, m.awayParticipantId].sort().join("-");
      pairs.add(sortedPair);
    }
    expect(pairs.size).toBe(6);
  });

  it("Eliminación directa con 3 participantes asigna pase automático (BYE) y grupos distribuye correctamente", () => {
    const participants3 = ["A", "B", "C"].map(
      (id) => new Participant({ id: `eq_${id}`, name: `Equipo ${id}` })
    );
    const koMatches = new KnockoutGenerator().generate({
      tournamentId: "trn_ko",
      participants: participants3,
      phases: [{ id: "ko", name: "Playoff", type: "PLAYOFF" }],
    });
    expect(koMatches.some((m) => m.isBye)).toBe(true);

    const participants4 = ["A", "B", "C", "D"].map(
      (id) => new Participant({ id: `eq_${id}`, name: `Equipo ${id}` })
    );
    const groupMatches = new GroupStageGenerator().generate({
      tournamentId: "trn_grp",
      participants: participants4,
      phases: [
        { id: "g", name: "Grupos", type: "GROUP", groupCount: 2, qualifiersPerGroup: 1 },
        { id: "po", name: "Playoffs", type: "PLAYOFF" },
      ],
    });
    expect(groupMatches.filter((m) => m.groupName === "Grupo A")).toHaveLength(1);
    expect(groupMatches.filter((m) => m.groupName === "Grupo B")).toHaveLength(1);
    expect(groupMatches.filter((m) => m.isKnockoutMatch)).toHaveLength(1);
  });
});
