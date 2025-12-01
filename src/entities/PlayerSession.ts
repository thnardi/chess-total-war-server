import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Index,
} from "typeorm";
import { Player } from "./Player";

@Entity("player_sessions")
export class PlayerSession {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "int", name: "player_id" })
  @Index()
  playerId!: number;

  @ManyToOne(() => Player, (player) => player.sessions, { onDelete: "CASCADE" })
  @JoinColumn({ name: "player_id" })
  player!: Player;

  @Column({ type: "varchar", length: 255, name: "session_token", unique: true })
  @Index({ unique: true })
  sessionToken!: string;

  @Column({ type: "timestamp", name: "expires_at" })
  @Index()
  expiresAt!: Date;

  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;
}

