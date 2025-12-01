import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
} from "typeorm";
import { PlayerSession } from "./PlayerSession";

@Entity("players")
export class Player {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar", length: 255, unique: true })
  @Index({ unique: true })
  username!: string;

  @Column({ type: "varchar", length: 255 })
  password!: string; // Hash bcrypt

  @CreateDateColumn({ name: "created_at" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt!: Date;

  @OneToMany(() => PlayerSession, (session) => session.player)
  sessions!: PlayerSession[];
}

