import { ValidationError } from "@/domain/errors/DomainError";
import { Player } from "./Player";

export type CrestStyle = "shield" | "hexagon" | "wing" | "crest";

export type CrestIcon =
  | "phoenix"
  | "wolf"
  | "dragon"
  | "crown"
  | "bolt"
  | "star"
  | "eagle"
  | "skull"
  | "tiger"
  | "classic"
  | "trident"
  | "lion";

export interface ParticipantProps {
  id: string;
  name: string;
  shortName?: string;
  tag?: string;
  primaryColor?: string;
  secondaryColor?: string;
  crestStyle?: CrestStyle;
  crestIcon?: CrestIcon;
  customLogoUrl?: string;
  players?: Player[];
  seed?: number;
  region?: string;
}

export class Participant {
  public readonly id: string;
  public readonly name: string;
  public readonly shortName: string;
  public readonly tag: string;
  public readonly primaryColor: string;
  public readonly secondaryColor: string;
  public readonly crestStyle: CrestStyle;
  public readonly crestIcon?: CrestIcon;
  public readonly customLogoUrl?: string;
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
    const computedTag =
      props.tag?.trim().toUpperCase() ||
      props.shortName?.trim().toUpperCase() ||
      this.name
        .split(/\s+/)
        .map((w) => w[0]?.toUpperCase() ?? "")
        .join("")
        .slice(0, 4) ||
      this.name.slice(0, 3).toUpperCase();

    this.shortName = props.shortName?.trim() || computedTag;
    this.tag = computedTag.slice(0, 4);
    this.primaryColor = props.primaryColor?.trim() || "#10B981";
    this.secondaryColor = props.secondaryColor?.trim() || "#0F172A";
    this.crestStyle = props.crestStyle ?? "shield";
    this.crestIcon = props.crestIcon;
    this.customLogoUrl = props.customLogoUrl?.trim() || undefined;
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

  public replacePlayer(player: Player): void {
    if (player.participantId !== this.id) {
      throw new ValidationError(
        `El jugador ${player.name} no pertenece al participante ${this.name}.`
      );
    }
    const idx = this.players.findIndex((p) => p.id === player.id);
    if (idx === -1) {
      throw new ValidationError(`No se encontró al jugador ${player.id}.`);
    }
    this.players[idx] = player;
  }

  public getPlayers(): readonly Player[] {
    return [...this.players];
  }

  public hasPlayer(playerId: string): boolean {
    return this.players.some((p) => p.id === playerId);
  }
}
