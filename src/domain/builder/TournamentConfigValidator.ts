import {
  DISCIPLINE_CATALOG,
  SERIES_FORMAT_LABELS,
  TournamentPhaseConfig,
} from "@/domain/entities/types";
import { TournamentConfigurationError } from "@/domain/errors/DomainError";
import { TournamentBuildDraft } from "./ITournamentBuilder";

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  fieldErrors: Record<string, string>;
}

export class TournamentConfigValidator {
  public validate(draft: TournamentBuildDraft): ValidationResult {
    const fieldErrors: Record<string, string> = {};
    const errors: string[] = [];

    const addError = (field: string, msg: string) => {
      errors.push(msg);
      if (!fieldErrors[field]) {
        fieldErrors[field] = msg;
      }
    };

    if (!draft.name || !draft.name.trim()) {
      addError("name", "El nombre del torneo es obligatorio.");
    }

    if (draft.organizer !== undefined && !draft.organizer.trim()) {
      addError("organizer", "El nombre del organizador es obligatorio.");
    }

    if (!draft.disciplineId) {
      addError("discipline", "La disciplina deportiva o Esport es obligatoria.");
    } else {
      const meta = DISCIPLINE_CATALOG[draft.disciplineId];
      if (draft.category && meta.category !== draft.category) {
        addError(
          "discipline",
          `La disciplina ${meta.name} no pertenece a la categoría ${draft.category}.`
        );
      }
    }

    if (!draft.format) {
      addError("format", "El formato de competición es obligatorio.");
    }

    if (
      draft.minParticipants === undefined ||
      draft.maxParticipants === undefined ||
      !Number.isInteger(draft.minParticipants) ||
      !Number.isInteger(draft.maxParticipants)
    ) {
      addError(
        "capacity",
        "La capacidad mínima y máxima deben definirse con números enteros."
      );
    } else {
      if (draft.minParticipants < 2) {
        addError("capacity", "La capacidad mínima debe ser de al menos 2 participantes.");
      }
      if (draft.maxParticipants < draft.minParticipants) {
        addError("capacity", "La capacidad máxima no puede ser menor que la mínima.");
      }
      if (
        (draft.format === "ROUND_ROBIN" || draft.format === "SWISS_STAGE") &&
        draft.maxParticipants < 3
      ) {
        addError(
          "capacity",
          "Los formatos Liga (Round Robin) y Suizo requieren al menos 3 participantes."
        );
      }
    }

    if (draft.disciplineId && draft.seriesFormat) {
      const meta = DISCIPLINE_CATALOG[draft.disciplineId];
      if (!meta.allowedSeriesFormats.includes(draft.seriesFormat)) {
        addError(
          "seriesFormat",
          `El formato de encuentro "${SERIES_FORMAT_LABELS[draft.seriesFormat]}" no es coherente con ${meta.name}.`
        );
      }
      if (
        (draft.format === "SINGLE_ELIMINATION" || draft.format === "DOUBLE_ELIMINATION") &&
        draft.seriesFormat === "HOME_AND_AWAY" &&
        meta.category === "ESPORTS"
      ) {
        addError(
          "seriesFormat",
          "Las llaves de Esports deben usar Bo1, Bo3 o Bo5 en lugar de ida y vuelta."
        );
      }
    }

    if (!draft.phases || draft.phases.length === 0) {
      addError("phases", "Debe configurarse al menos una fase de competición.");
    } else if (draft.format) {
      this.validatePhasesForFormat(draft, addError);
    }

    if (!draft.scoringStrategyKey) {
      addError("scoringStrategy", "Debe seleccionar una estrategia de puntuación.");
    } else if (draft.disciplineId) {
      const meta = DISCIPLINE_CATALOG[draft.disciplineId];
      if (!meta.allowedScoringKeys.includes(draft.scoringStrategyKey)) {
        addError(
          "scoringStrategy",
          `La estrategia de puntuación ${draft.scoringStrategyKey} no es compatible con ${meta.name}.`
        );
      }
    }

    if (!draft.tieBreakOrder || draft.tieBreakOrder.length === 0) {
      addError("tieBreakOrder", "Debe definir al menos un criterio de desempate.");
    } else {
      const unique = new Set(draft.tieBreakOrder);
      if (unique.size !== draft.tieBreakOrder.length) {
        addError("tieBreakOrder", "Los criterios de desempate no pueden estar duplicados.");
      }
      if (draft.disciplineId) {
        const meta = DISCIPLINE_CATALOG[draft.disciplineId];
        if (
          meta.category === "TRADITIONAL_SPORT" &&
          draft.tieBreakOrder.includes("ROUND_DIFFERENTIAL")
        ) {
          addError(
            "tieBreakOrder",
            `El criterio Diferencia de Rondas solo aplica a Esports tácticos, no a ${meta.name}.`
          );
        }
      }
    }

    if (draft.disciplineId === "VOLLEYBALL_SETS" && draft.bestOfSets !== undefined) {
      if (draft.bestOfSets < 1 || draft.bestOfSets % 2 === 0) {
        addError(
          "seriesFormat",
          "El número máximo de sets debe ser un entero impar positivo (ej. 3 o 5)."
        );
      }
    }

    if (
      draft.maxParticipants !== undefined &&
      draft.initialParticipants.length > draft.maxParticipants
    ) {
      addError(
        "participants",
        `Los participantes iniciales (${draft.initialParticipants.length}) superan la capacidad máxima (${draft.maxParticipants}).`
      );
    }

    return { valid: errors.length === 0, errors, fieldErrors };
  }

  public assertValid(draft: TournamentBuildDraft): void {
    const result = this.validate(draft);
    if (!result.valid) {
      throw new TournamentConfigurationError(
        `Configuración de torneo inválida: ${result.errors.join(" ")}`,
        result.fieldErrors,
        result.errors
      );
    }
  }

  private validatePhasesForFormat(
    draft: TournamentBuildDraft,
    addError: (field: string, msg: string) => void
  ): void {
    const phases: TournamentPhaseConfig[] = draft.phases;
    if (draft.format === "ROUND_ROBIN" && !phases.some((p) => p.type === "LEAGUE")) {
      addError("phases", "El formato Liga requiere una fase de tipo LEAGUE.");
    }
    if (
      (draft.format === "SINGLE_ELIMINATION" || draft.format === "DOUBLE_ELIMINATION") &&
      !phases.some((p) => p.type === "PLAYOFF")
    ) {
      addError("phases", "El formato Eliminación requiere una fase de tipo PLAYOFF.");
    }
    if (draft.format === "SWISS_STAGE" && !phases.some((p) => p.type === "SWISS")) {
      addError("phases", "El formato Suizo requiere una fase de tipo SWISS.");
    }
    if (draft.format === "GROUPS_PLAYOFFS") {
      const groupPhase = phases.find((p) => p.type === "GROUP");
      const playoffPhase = phases.find((p) => p.type === "PLAYOFF");
      if (!groupPhase || !playoffPhase) {
        addError(
          "phases",
          "El formato Grupos y Playoffs requiere fases de tipo GROUP y PLAYOFF."
        );
      } else {
        const groupCount = draft.groupsCount ?? groupPhase.groupCount ?? 2;
        const qualifiers = groupPhase.qualifiersPerGroup ?? 2;
        if (groupCount < 2) {
          addError("groupsCount", "La fase de grupos requiere al menos 2 grupos.");
        }
        if (qualifiers < 1) {
          addError("groupsCount", "Debe clasificar al menos 1 participante por grupo.");
        }
        if (
          draft.maxParticipants !== undefined &&
          draft.maxParticipants < groupCount * 2
        ) {
          addError(
            "capacity",
            `Con ${groupCount} grupos, la capacidad máxima debe ser al menos ${groupCount * 2} participantes.`
          );
        }
        if (
          draft.groupsCount !== undefined &&
          draft.maxParticipants !== undefined &&
          draft.maxParticipants % groupCount !== 0
        ) {
          addError(
            "capacity",
            `Para ${groupCount} grupos balanceados, el cupo (${draft.maxParticipants}) debe ser múltiplo de ${groupCount}.`
          );
        }
      }
    }
  }
}
