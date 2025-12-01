import "reflect-metadata";
import { DataSource } from "typeorm";
import { Game } from "./entities/Game";
import { Turn } from "./entities/Turn";
import { TurnState } from "./entities/TurnState";
import { GamePlayer } from "./entities/GamePlayer";
import { Player } from "./entities/Player";
import { PlayerSession } from "./entities/PlayerSession";

export const AppDataSource = new DataSource({
  type: "mysql",
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "3306"),
  username: process.env.DB_USER || "chess_user",
  password: process.env.DB_PASSWORD || "chess_password",
  database: process.env.DB_NAME || "chess_total_war",
  synchronize: false,
  logging: process.env.NODE_ENV === "development",
  entities: [Game, Turn, TurnState, GamePlayer, Player, PlayerSession],
  migrations: ["src/migrations/*.ts"],
  subscribers: [],
});

