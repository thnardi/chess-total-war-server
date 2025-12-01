import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
} from "typeorm";
import { Game } from "./Game.js";
import { TurnState } from "./TurnState.js";

@Entity("turns")
export class Turn {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "int", name: "game_id" })
  @Index()
  gameId!: number;

  @ManyToOne(() => Game, (game) => game.turns, { onDelete: "CASCADE" })
  @JoinColumn({ name: "game_id" })
  game!: Game;

  @Column({ type: "int", name: "turn_number" })
  @Index()
  turnNumber!: number;

  @Column({ type: "varchar", length: 10, name: "player_color" })
  playerColor!: string;

  @Column({ type: "timestamp", name: "started_at" })
  @Index()
  startedAt!: Date;

  @Column({ type: "timestamp", name: "ended_at", nullable: true })
  endedAt!: Date | null;

  @Column({ type: "int", name: "duration_seconds", nullable: true })
  durationSeconds!: number | null;

  @OneToMany(() => TurnState, (turnState) => turnState.turn)
  turnStates!: TurnState[];
}

