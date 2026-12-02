import { ValidationError } from "@/domain/errors/DomainError";
import { MatchEventType } from "./types";

export interface MatchEventProps {
  id: string;
  matchId: string;
  participantId: string;
  playerId?: string;
  type: MatchEventType;
  minuteOrPeriod: number;
  value?: number;
  note?: string;
  createdAt?: Date;
}

export class MatchEvent {
  public readonly id: string;
  public readonly matchId: string;
  public readonly participantId: string;
  public readonly playerId?: string;
  public readonly type: MatchEventType;
  public readonly minuteOrPeriod: number;
  public readonly value: number;
  public readonly note?: string;
  public readonly createdAt: Date;

  constructor(props: MatchEventProps) {
    if (!props.id.trim()) {
      throw new ValidationError("El ID del evento es obligatorio.");
    }
    if (props.minuteOrPeriod < 0) {
      throw new ValidationError("El minuto o periodo del evento no puede ser negativo.");
    }
    const val = props.value ?? 1;
    if (val <= 0) {
      throw new ValidationError("El valor del evento debe ser mayor a cero.");
    }
    this.id = props.id.trim();
    this.matchId = props.matchId;
    this.participantId = props.participantId;
    this.playerId = props.playerId;
    this.type = props.type;
    this.minuteOrPeriod = props.minuteOrPeriod;
    this.value = val;
    this.note = props.note?.trim();
    this.createdAt = props.createdAt ?? new Date();
  }
}
