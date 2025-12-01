import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Index,
  Unique,
} from "typeorm";
import { Game } from "./Game.js";

@Entity("game_players")
@Unique(["gameId", "socketId"])
export class GamePlayer {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "int", name: "game_id" })
  @Index()
  gameId!: number;

  @ManyToOne(() => Game, (game) => game.players, { onDelete: "CASCADE" })
  @JoinColumn({ name: "game_id" })
  game!: Game;

  @Column({ type: "varchar", length: 255, name: "socket_id" })
  @Index()
  socketId!: string;

  @Column({ type: "varchar", length: 10, name: "player_color" })
  playerColor!: string;

  @CreateDateColumn({ name: "joined_at" })
  joinedAt!: Date;
}

