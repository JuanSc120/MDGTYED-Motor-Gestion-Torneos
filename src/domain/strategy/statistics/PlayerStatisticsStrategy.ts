import { Tournament } from "@/domain/entities/Tournament";
import { DISCIPLINE_CATALOG } from "@/domain/entities/types";
import { IStatisticsStrategy, PlayerStatistics } from "./IStatisticsStrategy";

export class PlayerStatisticsStrategy implements IStatisticsStrategy<PlayerStatistics> {
  public readonly name = "Estadísticas Individuales por Disciplina";

  public calculate(tournament: Tournament): PlayerStatistics[] {
    const meta = DISCIPLINE_CATALOG[tournament.disciplineId];
    const allowedEvents = new Set(meta.allowedEvents);
    const officialMatches = tournament
      .getMatches()
      .filter((m) => m.isFinished() && !m.isBye && m.getScore().isOfficial);

    const results: PlayerStatistics[] = [];

    for (const participant of tournament.getParticipants()) {
      const teamMatchesPlayed = officialMatches.filter(
        (m) => m.homeParticipantId === participant.id || m.awayParticipantId === participant.id
      ).length;

      for (const player of participant.getPlayers()) {
        const hasData = teamMatchesPlayed > 0;
        let goals = 0;
        let assists = 0;
        let pointsScored = 0;
        let points2 = 0;
        let points3 = 0;
        let freeThrows = 0;
        let rebounds = 0;
        let aces = 0;
        let blocks = 0;
        let yellowCards = 0;
        let redCards = 0;
        let fouls = 0;
        let kills = 0;
        let deaths = 0;
        let mvpRounds = 0;

        for (const match of officialMatches) {
          if (
            match.homeParticipantId !== participant.id &&
            match.awayParticipantId !== participant.id
          ) {
            continue;
          }
          for (const ev of match.getEvents()) {
            if (ev.playerId !== player.id) continue;
            switch (ev.type) {
              case "GOAL":
                goals += ev.value;
                break;
              case "ASSIST":
                assists += ev.value;
                break;
              case "POINT":
                pointsScored += ev.value;
                break;
              case "POINTS_2":
                points2 += ev.value;
                pointsScored += ev.value * 2;
                break;
              case "POINTS_3":
                points3 += ev.value;
                pointsScored += ev.value * 3;
                break;
              case "FREE_THROW":
                freeThrows += ev.value;
                pointsScored += ev.value;
                break;
              case "REBOUND":
                rebounds += ev.value;
                break;
              case "ACE":
                aces += ev.value;
                break;
              case "BLOCK":
                blocks += ev.value;
                break;
              case "YELLOW_CARD":
                yellowCards += ev.value;
                break;
              case "RED_CARD":
                redCards += ev.value;
                break;
              case "FOUL":
                fouls += ev.value;
                break;
              case "KILL":
                kills += ev.value;
                break;
              case "DEATH":
                deaths += ev.value;
                break;
              case "MVP_ROUND":
                mvpRounds += ev.value;
                break;
              default:
                break;
            }
          }
        }

        const isBasketball = tournament.disciplineId === "BASKETBALL";
        const supportsKda =
          allowedEvents.has("KILL") || allowedEvents.has("DEATH");

        const kda =
          hasData && supportsKda
            ? Number(((kills + assists) / Math.max(1, deaths)).toFixed(2))
            : null;

        results.push({
          playerId: player.id,
          playerName: player.name,
          participantId: participant.id,
          participantName: participant.name,
          matchesPlayed: teamMatchesPlayed,
          goals: hasData && allowedEvents.has("GOAL") ? goals : null,
          assists: hasData && allowedEvents.has("ASSIST") ? assists : null,
          pointsScored: hasData && isBasketball ? pointsScored : null,
          points2: hasData && allowedEvents.has("POINTS_2") ? points2 : null,
          points3: hasData && allowedEvents.has("POINTS_3") ? points3 : null,
          freeThrows: hasData && allowedEvents.has("FREE_THROW") ? freeThrows : null,
          rebounds: hasData && allowedEvents.has("REBOUND") ? rebounds : null,
          aces: hasData && allowedEvents.has("ACE") ? aces : null,
          blocks: hasData && allowedEvents.has("BLOCK") ? blocks : null,
          yellowCards: hasData && allowedEvents.has("YELLOW_CARD") ? yellowCards : null,
          redCards: hasData && allowedEvents.has("RED_CARD") ? redCards : null,
          fouls: hasData && allowedEvents.has("FOUL") ? fouls : null,
          kills: hasData && allowedEvents.has("KILL") ? kills : null,
          deaths: hasData && allowedEvents.has("DEATH") ? deaths : null,
          mvpRounds: hasData && allowedEvents.has("MVP_ROUND") ? mvpRounds : null,
          kda,
        });
      }
    }

    return results;
  }
}
