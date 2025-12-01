import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConfigModule } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { GameModule } from "./game/game.module";
import { LobbyModule } from "./lobby/lobby.module";
import { WebSocketModule } from "./websocket/websocket.module";
import { AuthModule } from "./auth/auth.module";
import { AppController } from "./app.controller";
import { JwtAuthGuard } from "./auth/jwt-auth.guard";
import { Game } from "./entities/Game";
import { Turn } from "./entities/Turn";
import { TurnState } from "./entities/TurnState";
import { GamePlayer } from "./entities/GamePlayer";
import { Player } from "./entities/Player";
import { PlayerSession } from "./entities/PlayerSession";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRoot({
      type: "mysql",
      host: process.env.DB_HOST || "localhost",
      port: parseInt(process.env.DB_PORT || "3306"),
      username: process.env.DB_USER || "chess_user",
      password: process.env.DB_PASSWORD || "chess_password",
      database: process.env.DB_NAME || "chess_total_war",
      entities: [Game, Turn, TurnState, GamePlayer, Player, PlayerSession],
      synchronize: false, // Nunca usar synchronize em produção
      logging: process.env.NODE_ENV === "development",
      migrations: ["dist/migrations/*.js"],
      migrationsRun: false, // Desabilitado temporariamente - executar manualmente
      retryAttempts: 10,
      retryDelay: 3000, // Aguarda 3 segundos entre tentativas
    }),
    AuthModule, // Carregar primeiro para garantir que AuthService esteja disponível
    GameModule,
    LobbyModule,
    WebSocketModule,
  ],
  controllers: [AppController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
