import { Tournament } from "@/domain/entities/Tournament";
import { IStatisticsStrategy, TeamStatistics } from "./IStatisticsStrategy";

export class TeamStatisticsStrategy implements IStatisticsStrategy<TeamStatistics> {
  public readonly name = "Estadísticas Colectivas por Modalidad";

  public calculate(tournament: Tournament): TeamStatistics[] {
    const participants = tournament.getParticipants();
    const officialMatches = tournament
      .getMatches()
      .filter((m) => m.isFinished() && !m.isBye && m.getScore().isOfficial);

    const isFootball = tournament.modality === "FOOTBALL";
    const allowsDraw = tournament.rules.allowsDraw;

    return participants.map((participant) => {
      let played = 0;
      let won = 0;
      let drawn = 0;
      let lost = 0;
      let scored = 0;
      let conceded = 0;
      let cleanSheets = 0;

      for (const match of officialMatches) {
        const isHome = match.homeParticipantId === participant.id;
        const isAway = match.awayParticipantId === participant.id;
        if (!isHome && !isAway) continue;

        const score = match.getScore();
        const gf = isHome ? score.home : score.away;
        const ga = isHome ? score.away : score.home;

        played += 1;
        scored += gf;
        conceded += ga;
        if (ga === 0) cleanSheets += 1;

        if (gf > ga) {
          won += 1;
        } else if (gf < ga) {
          lost += 1;
        } else {
          drawn += 1;
        }
      }

      return {
        participantId: participant.id,
        participantName: participant.name,
        played,
        won,
        drawn: allowsDraw ? drawn : null,
        lost,
        scored,
        conceded,
        difference: scored - conceded,
        winPercentage: played > 0 ? Number(((won / played) * 100).toFixed(2)) : null,
        cleanSheets: isFootball && played > 0 ? cleanSheets : null,
      };
    });
  }
}
