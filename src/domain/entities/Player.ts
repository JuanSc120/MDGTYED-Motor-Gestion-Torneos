import { ValidationError } from "@/domain/errors/DomainError";

export interface PlayerProps {
  id: string;
  name: string;
  participantId: string;
  number?: number;
  position?: string;
  ign?: string;
}

export class Player {
  public readonly id: string;
  public readonly name: string;
  public readonly participantId: string;
  public readonly number?: number;
  public readonly position?: string;
  public readonly ign?: string;

  constructor(props: PlayerProps) {
    if (!props.id.trim()) {
      throw new ValidationError("El identificador del jugador es obligatorio.");
    }
    if (!props.name.trim()) {
      throw new ValidationError("El nombre del jugador es obligatorio.");
    }
    if (!props.participantId.trim()) {
      throw new ValidationError("El participante asociado al jugador es obligatorio.");
    }
    this.id = props.id.trim();
    this.name = props.name.trim();
    this.participantId = props.participantId.trim();
    this.number = props.number;
    this.position = props.position?.trim();
    this.ign = props.ign?.trim();
  }
}
