import { Tournament } from "@/domain/entities/Tournament";
import { MODALITY_ALLOWED_EVENTS } from "@/domain/entities/types";
import { IStatisticsStrategy, PlayerStatistics } from "./IStatisticsStrategy";

export class PlayerStatisticsStrategy implements IStatisticsStrategy<PlayerStatistics> {
  public readonly name = "Estadísticas Individuales por Modalidad";

  public calculate(tournament: Tournament): PlayerStatistics[] {
    const allowedEvents = new Set(MODALITY_ALLOWED_EVENTS[tournament.modality]);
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
        let aces = 0;
        let yellowCards = 0;
        let redCards = 0;
        let fouls = 0;

        for (const match of officialMatches) {
          if (match.homeParticipantId !== participant.id && match.awayParticipantId !== participant.id) {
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
              case "ACE":
                aces += ev.value;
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
              default:
                break;
            }
          }
        }

        results.push({
          playerId: player.id,
          playerName: player.name,
          participantId: participant.id,
          participantName: participant.name,
          matchesPlayed: teamMatchesPlayed,
          goals: hasData && allowedEvents.has("GOAL") ? goals : null,
          assists: hasData && allowedEvents.has("ASSIST") ? assists : null,
          pointsScored: hasData && allowedEvents.has("POINT") ? pointsScored : null,
          aces: hasData && allowedEvents.has("ACE") ? aces : null,
          yellowCards: hasData && allowedEvents.has("YELLOW_CARD") ? yellowCards : null,
          redCards: hasData && allowedEvents.has("RED_CARD") ? redCards : null,
          fouls: hasData && allowedEvents.has("FOUL") ? fouls : null,
        });
      }
    }

    return results;
  }
}
