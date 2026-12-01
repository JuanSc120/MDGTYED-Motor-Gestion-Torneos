import { ValidationError } from "@/domain/errors/DomainError";
import { Player } from "./Player";

export interface ParticipantProps {
  id: string;
  name: string;
  shortName?: string;
  players?: Player[];
  seed?: number;
  region?: string;
}

export class Participant {
  public readonly id: string;
  public readonly name: string;
  public readonly shortName: string;
  public readonly seed?: number;
  public readonly region?: string;
  private readonly players: Player[];

  constructor(props: ParticipantProps) {
    if (!props.id.trim()) {
      throw new ValidationError("El identificador del participante es obligatorio.");
    }
    if (!props.name.trim()) {
      throw new ValidationError("El nombre del participante es obligatorio.");
    }
    this.id = props.id.trim();
    this.name = props.name.trim();
    this.shortName =
      props.shortName?.trim() ||
      this.name
        .split(/\s+/)
        .map((w) => w[0]?.toUpperCase() ?? "")
        .join("")
        .slice(0, 4) ||
      this.name.slice(0, 3).toUpperCase();
    this.seed = props.seed;
    this.region = props.region?.trim();
    this.players = [];

    if (props.players) {
      for (const player of props.players) {
        this.addPlayer(player);
      }
    }
  }

  public addPlayer(player: Player): void {
    if (player.participantId !== this.id) {
      throw new ValidationError(
        `El jugador ${player.name} no pertenece al participante ${this.name}.`
      );
    }
    if (this.players.some((p) => p.id === player.id)) {
      throw new ValidationError(`El jugador con ID ${player.id} ya está registrado.`);
    }
    this.players.push(player);
  }

  public getPlayers(): readonly Player[] {
    return [...this.players];
  }

  public hasPlayer(playerId: string): boolean {
    return this.players.some((p) => p.id === playerId);
  }
}
