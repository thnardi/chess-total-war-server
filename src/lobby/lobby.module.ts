import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { LobbyService } from "./lobby.service";
import { Game } from "../entities/Game";
import { GamePlayer } from "../entities/GamePlayer";

@Module({
  imports: [TypeOrmModule.forFeature([Game, GamePlayer])],
  providers: [LobbyService],
  exports: [LobbyService],
})
export class LobbyModule {}

