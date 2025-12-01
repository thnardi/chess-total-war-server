import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Index,
} from "typeorm";
import { Game } from "./Game.js";
import { Turn } from "./Turn.js";

@Entity("turn_states")
export class TurnState {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "int", name: "turn_id" })
  @Index()
  turnId!: number;

  @ManyToOne(() => Turn, (turn) => turn.turnStates, { onDelete: "CASCADE" })
  @JoinColumn({ name: "turn_id" })
  turn!: Turn;

  @Column({ type: "int", name: "game_id" })
  @Index()
  gameId!: number;

  @ManyToOne(() => Game, (game) => game.turnStates, { onDelete: "CASCADE" })
  @JoinColumn({ name: "game_id" })
  game!: Game;

  @Column({ type: "json", name: "state_data" })
  stateData!: any;

  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;
}

