import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { GameService } from "./game.service";
import { GameState } from "../GameState";
import { Game } from "../entities/Game";
import { Turn } from "../entities/Turn";
import { TurnState } from "../entities/TurnState";

@Module({
  imports: [TypeOrmModule.forFeature([Game, Turn, TurnState])],
  providers: [GameService, GameState],
  exports: [GameService],
})
export class GameModule {}

