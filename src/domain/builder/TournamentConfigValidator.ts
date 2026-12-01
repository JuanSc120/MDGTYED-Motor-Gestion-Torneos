import {
  MODALITY_ALLOWED_SCORING,
  TournamentPhaseConfig,
} from "@/domain/entities/types";
import { ValidationError } from "@/domain/errors/DomainError";
import { TournamentBuildDraft } from "./ITournamentBuilder";

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export class TournamentConfigValidator {
  public validate(draft: TournamentBuildDraft): ValidationResult {
    const errors: string[] = [];

    if (!draft.name || !draft.name.trim()) {
      errors.push("El nombre del torneo es obligatorio.");
    }

    if (!draft.modality) {
      errors.push("La modalidad deportiva es obligatoria.");
    }

    if (!draft.format) {
      errors.push("El formato de competición es obligatorio.");
    }

    if (
      draft.minParticipants === undefined ||
      draft.maxParticipants === undefined ||
      !Number.isInteger(draft.minParticipants) ||
      !Number.isInteger(draft.maxParticipants)
    ) {
      errors.push("La capacidad mínima y máxima deben definirse con números enteros.");
    } else {
      if (draft.minParticipants < 2) {
        errors.push("La capacidad mínima debe ser de al menos 2 participantes.");
      }
      if (draft.maxParticipants < draft.minParticipants) {
        errors.push("La capacidad máxima no puede ser menor que la mínima.");
      }
    }

    if (!draft.phases || draft.phases.length === 0) {
      errors.push("Debe configurarse al menos una fase de competición.");
    } else if (draft.format) {
      this.validatePhasesForFormat(draft, errors);
    }

    if (!draft.scoringStrategyKey) {
      errors.push("Debe seleccionar una estrategia de puntuación.");
    } else if (draft.modality) {
      const allowed = MODALITY_ALLOWED_SCORING[draft.modality];
      if (!allowed.includes(draft.scoringStrategyKey)) {
        errors.push(
          `La estrategia de puntuación ${draft.scoringStrategyKey} no es compatible con la modalidad ${draft.modality}.`
        );
      }
    }

    if (!draft.tieBreakOrder || draft.tieBreakOrder.length === 0) {
      errors.push("Debe definir al menos un criterio de desempate.");
    } else {
      const unique = new Set(draft.tieBreakOrder);
      if (unique.size !== draft.tieBreakOrder.length) {
        errors.push("Los criterios de desempate no pueden estar duplicados.");
      }
    }

    if (draft.modality === "SETS" && draft.bestOfSets !== undefined) {
      if (draft.bestOfSets < 1 || draft.bestOfSets % 2 === 0) {
        errors.push("El número máximo de sets debe ser un entero impar positivo (ej. 3 o 5).");
      }
    }

    return { valid: errors.length === 0, errors };
  }

  public assertValid(draft: TournamentBuildDraft): void {
    const result = this.validate(draft);
    if (!result.valid) {
      throw new ValidationError(
        `Configuración de torneo inválida: ${result.errors.join(" ")}`,
        result.errors
      );
    }
  }

  private validatePhasesForFormat(draft: TournamentBuildDraft, errors: string[]): void {
    const phases: TournamentPhaseConfig[] = draft.phases;
    if (draft.format === "LEAGUE" && !phases.some((p) => p.type === "LEAGUE")) {
      errors.push("El formato Liga requiere una fase de tipo LEAGUE.");
    }
    if (draft.format === "KNOCKOUT" && !phases.some((p) => p.type === "PLAYOFF")) {
      errors.push("El formato Eliminación Directa requiere una fase de tipo PLAYOFF.");
    }
    if (draft.format === "GROUPS_PLAYOFFS") {
      const groupPhase = phases.find((p) => p.type === "GROUP");
      const playoffPhase = phases.find((p) => p.type === "PLAYOFF");
      if (!groupPhase || !playoffPhase) {
        errors.push(
          "El formato Grupos y Playoffs requiere fases de tipo GROUP y PLAYOFF."
        );
      } else {
        const groupCount = groupPhase.groupCount ?? 2;
        const qualifiers = groupPhase.qualifiersPerGroup ?? 2;
        if (groupCount < 2) {
          errors.push("La fase de grupos requiere al menos 2 grupos.");
        }
        if (qualifiers < 1) {
          errors.push("Debe clasificar al menos 1 participante por grupo.");
        }
        if (
          draft.minParticipants !== undefined &&
          draft.minParticipants < groupCount * 2
        ) {
          errors.push(
            `Con ${groupCount} grupos, la capacidad mínima debe ser al menos ${groupCount * 2} participantes.`
          );
        }
      }
    }
  }
}
