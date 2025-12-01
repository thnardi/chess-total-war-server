import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
} from "typeorm";
import { Turn } from "./Turn.js";
import { TurnState } from "./TurnState.js";
import { GamePlayer } from "./GamePlayer.js";

export enum GameStatus {
  WAITING = "waiting",
  WAITING_START = "waiting_start",
  IN_PROGRESS = "in_progress",
  FINISHED = "finished",
}

@Entity("games")
export class Game {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar", length: 255, default: "Partida Sem Nome" })
  name!: string;

  @Column({ type: "varchar", length: 255, nullable: true, name: "creator_socket_id" })
  @Index()
  creatorSocketId!: string | null;

  @Column({
    type: "enum",
    enum: GameStatus,
    default: GameStatus.WAITING,
  })
  @Index()
  status!: GameStatus;

  @Column({ type: "int", default: 50, name: "board_size" })
  boardSize!: number;

  @Column({ type: "int", name: "turn_time_limit", comment: "Tempo limite por turno em segundos" })
  turnTimeLimit!: number;

  @Column({ type: "int", name: "max_turns", comment: "Número máximo de turnos" })
  maxTurns!: number;

  @Column({ type: "varchar", length: 10, nullable: true })
  winner!: string | null;

  @CreateDateColumn({ name: "created_at" })
  @Index()
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt!: Date;

  @OneToMany(() => Turn, (turn) => turn.game)
  turns!: Turn[];

  @OneToMany(() => TurnState, (turnState) => turnState.game)
  turnStates!: TurnState[];

  @OneToMany(() => GamePlayer, (gamePlayer) => gamePlayer.game)
  players!: GamePlayer[];
}

