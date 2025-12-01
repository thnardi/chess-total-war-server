import { Module } from "@nestjs/common";
import { WebSocketGateway } from "./websocket.gateway";
import { GameModule } from "../game/game.module";
import { LobbyModule } from "../lobby/lobby.module";

@Module({
  imports: [GameModule, LobbyModule],
  providers: [WebSocketGateway],
})
export class WebSocketModule {}

