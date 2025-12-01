import {
  WebSocketGateway as WSGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { GameService } from "../game/game.service";
import { LobbyService } from "../lobby/lobby.service";
import { PlayerColor } from "../../shared/types";

interface PlayerSession {
  gameId: number | null;
  playerColor: PlayerColor | null;
}

interface GameTurnData {
  currentTurnPlayer: PlayerColor;
  turnNumber: number;
  turnTimeLimitMs: number;
}

@WSGateway({
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true,
  },
})
export class WebSocketGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private playerSessions = new Map<string, PlayerSession>();
  private gameTurnData = new Map<number, GameTurnData>();
  private timeUpdateIntervals = new Map<number, NodeJS.Timeout>();

  constructor(
    private gameService: GameService,
    private lobbyService: LobbyService
  ) {}

  handleConnection(client: Socket) {
    console.log(`Cliente conectado: ${client.id}`);
    this.playerSessions.set(client.id, { gameId: null, playerColor: null });

    // Envia lista de partidas abertas
    this.lobbyService.listOpenGames().then((games) => {
      client.emit("lobbyGames", { games });
    });
  }

  async handleDisconnect(client: Socket) {
    console.log(`Cliente desconectado: ${client.id}`);
    const session = this.playerSessions.get(client.id);

    if (session?.gameId) {
      await this.lobbyService.leaveGame(session.gameId, client.id);
      // Notifica outros jogadores
      const players = await this.lobbyService.getGamePlayers(session.gameId);
      players.forEach((player) => {
        this.server.to(player.socket_id).emit("playerLeft", {
          socketId: client.id,
        });
      });
      // Atualiza lobby
      this.server.emit("lobbyGames", {
        games: await this.lobbyService.listOpenGames(),
      });
    }

    this.playerSessions.delete(client.id);
  }

  @SubscribeMessage("listGames")
  async handleListGames(@ConnectedSocket() client: Socket) {
    const games = await this.lobbyService.listOpenGames();
    client.emit("lobbyGames", { games });
  }

  @SubscribeMessage("createGame")
  async handleCreateGame(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    data: { name: string; turnTimeLimit: number; maxTurns: number }
  ) {
    try {
      const game = await this.lobbyService.createGame(
        data.name,
        client.id,
        data.turnTimeLimit,
        data.maxTurns
      );

      // Entra na partida criada
      const joinResult = await this.lobbyService.joinGame(game.id, client.id);
      if (joinResult.success && joinResult.playerColor) {
        this.playerSessions.set(client.id, {
          gameId: game.id,
          playerColor: joinResult.playerColor,
        });

        const players = await this.lobbyService.getGamePlayers(game.id);
        client.emit("gameCreated", { game });
        client.emit("joinedGame", {
          gameId: game.id,
          playerColor: joinResult.playerColor,
          players: players.map((p) => ({
            socketId: p.socket_id,
            playerColor: p.player_color,
          })),
        });

        // Notifica outros jogadores no lobby
        this.server.emit("lobbyGames", {
          games: await this.lobbyService.listOpenGames(),
        });
      }
    } catch (error: any) {
      client.emit("error", {
        message: error.message || "Erro ao criar partida",
      });
    }
  }

  @SubscribeMessage("joinGame")
  async handleJoinGame(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { gameId: number }
  ) {
    try {
      const joinResult = await this.lobbyService.joinGame(
        data.gameId,
        client.id
      );
      if (joinResult.success && joinResult.playerColor) {
        this.playerSessions.set(client.id, {
          gameId: data.gameId,
          playerColor: joinResult.playerColor,
        });

        const players = await this.lobbyService.getGamePlayers(data.gameId);
        const game = await this.lobbyService.getGameById(data.gameId);

        client.emit("joinedGame", {
          gameId: data.gameId,
          playerColor: joinResult.playerColor,
          players: players.map((p) => ({
            socketId: p.socket_id,
            playerColor: p.player_color,
          })),
          isCreator: game?.creator_socket_id === client.id,
        });

        // Notifica outros jogadores na partida
        players.forEach((player) => {
          if (player.socket_id !== client.id) {
            this.server.to(player.socket_id).emit("playerJoined", {
              socketId: client.id,
              playerColor: joinResult.playerColor,
            });
          }
        });

        // Notifica lobby
        this.server.emit("lobbyGames", {
          games: await this.lobbyService.listOpenGames(),
        });
      } else {
        client.emit("error", {
          message: joinResult.error || "Erro ao entrar na partida",
        });
      }
    } catch (error: any) {
      client.emit("error", {
        message: error.message || "Erro ao entrar na partida",
      });
    }
  }

  @SubscribeMessage("startGame")
  async handleStartGame(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { gameId: number }
  ) {
    try {
      const result = await this.lobbyService.startGame(data.gameId, client.id);
      if (result.success) {
        const game = await this.lobbyService.getGameById(data.gameId);
        const config = await this.lobbyService.getGameConfig(data.gameId);
        if (!config) {
          client.emit("error", {
            message: "Erro ao obter configuração da partida",
          });
          return;
        }

        // Inicializa controle de turnos
        this.gameTurnData.set(data.gameId, {
          currentTurnPlayer: PlayerColor.BLUE,
          turnNumber: 1,
          turnTimeLimitMs: config.turnTimeLimit * 1000,
        });

        // Inicia primeiro turno
        await this.startNewTurn(data.gameId);
        this.startTimeUpdateInterval(data.gameId);

        // Notifica todos os jogadores da partida
        const players = await this.lobbyService.getGamePlayers(data.gameId);
        const gameState = this.gameService.getGameState(data.gameId);

        players.forEach((player) => {
          this.server.to(player.socket_id).emit("gameStarted", {
            gameId: data.gameId,
            gameState: gameState.getGameState(),
          });
        });

        // Atualiza lobby
        this.server.emit("lobbyGames", {
          games: await this.lobbyService.listOpenGames(),
        });
      } else {
        client.emit("error", {
          message: result.error || "Erro ao iniciar partida",
        });
      }
    } catch (error: any) {
      client.emit("error", {
        message: error.message || "Erro ao iniciar partida",
      });
    }
  }

  @SubscribeMessage("selectUnit")
  async handleSelectUnit(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { unitId: string | null }
  ) {
    try {
      const session = this.playerSessions.get(client.id);
      if (!session?.gameId || !session.playerColor) {
        client.emit("error", { message: "Você não está em uma partida" });
        return;
      }

      if (!this.isPlayerTurn(session.gameId, session.playerColor)) {
        client.emit("error", { message: "Não é o seu turno" });
        return;
      }

      const gameState = this.gameService.getGameState(session.gameId);
      const { unit, changed } = gameState.selectUnit(
        data.unitId,
        session.playerColor
      );

      const players = await this.lobbyService.getGamePlayers(session.gameId);
      if (changed.length > 0) {
        players.forEach((player) => {
          this.server.to(player.socket_id).emit("unitsUpdated", {
            units: changed,
          });
        });
      }

      players.forEach((player) => {
        this.server.to(player.socket_id).emit("unitSelected", {
          unitId: data.unitId,
          playerId: session.playerColor,
        });
      });
    } catch (error) {
      console.error("Erro ao selecionar unidade:", error);
      client.emit("error", { message: "Erro ao selecionar unidade" });
    }
  }

  @SubscribeMessage("moveUnit")
  async handleMoveUnit(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    data: { unitId: string; position: { x: number; y: number } }
  ) {
    try {
      const session = this.playerSessions.get(client.id);
      if (!session?.gameId || !session.playerColor) {
        client.emit("error", { message: "Você não está em uma partida" });
        return;
      }

      if (!this.isPlayerTurn(session.gameId, session.playerColor)) {
        client.emit("error", { message: "Não é o seu turno" });
        return;
      }

      const gameState = this.gameService.getGameState(session.gameId);
      const result = gameState.moveUnit(
        data.unitId,
        data.position,
        session.playerColor
      );

      if (result.success && result.unit) {
        await this.gameService.saveTurnState(
          session.gameId,
          gameState.getGameState()
        );

        const players = await this.lobbyService.getGamePlayers(session.gameId);
        players.forEach((player) => {
          this.server.to(player.socket_id).emit("unitUpdated", {
            unit: result.unit,
          });
        });
      } else {
        client.emit("error", {
          message: result.error || "Erro ao mover unidade",
        });
      }
    } catch (error) {
      console.error("Erro ao mover unidade:", error);
      client.emit("error", { message: "Erro ao mover unidade" });
    }
  }

  @SubscribeMessage("endTurn")
  async handleEndTurn(@ConnectedSocket() client: Socket) {
    try {
      const session = this.playerSessions.get(client.id);
      if (!session?.gameId || !session.playerColor) {
        client.emit("error", { message: "Você não está em uma partida" });
        return;
      }

      if (!this.isPlayerTurn(session.gameId, session.playerColor)) {
        client.emit("error", { message: "Não é o seu turno" });
        return;
      }

      await this.endCurrentTurn(session.gameId);
    } catch (error) {
      console.error("Erro ao finalizar turno:", error);
      client.emit("error", { message: "Erro ao finalizar turno" });
    }
  }

  private isPlayerTurn(gameId: number, playerColor: string): boolean {
    const turnData = this.gameTurnData.get(gameId);
    if (!turnData) return false;
    return turnData.currentTurnPlayer === playerColor;
  }

  private async startNewTurn(gameId: number) {
    try {
      const turnData = this.gameTurnData.get(gameId);
      if (!turnData) return;

      const game = await this.gameService.getGame(gameId);
      if (!game) return;

      const turn = await this.gameService.startTurn(
        gameId,
        turnData.currentTurnPlayer,
        turnData.turnNumber,
        turnData.turnTimeLimitMs
      );

      const gameState = this.gameService.getGameState(gameId);
      await this.gameService.saveTurnState(gameId, gameState.getGameState());

      // Notifica jogadores da partida
      const players = await this.lobbyService.getGamePlayers(gameId);
      players.forEach((player) => {
        this.server.to(player.socket_id).emit("turnStarted", {
          turnNumber: turnData.turnNumber,
          playerColor: turnData.currentTurnPlayer,
          timeRemaining: Math.floor(turnData.turnTimeLimitMs / 1000),
        });
      });

      console.log(
        `Partida ${gameId} - Turno ${turnData.turnNumber} iniciado para jogador ${turnData.currentTurnPlayer}`
      );
    } catch (error) {
      console.error("Erro ao iniciar turno:", error);
    }
  }

  private async endCurrentTurn(gameId: number) {
    try {
      const turnData = this.gameTurnData.get(gameId);
      if (!turnData) return;

      const endedTurn = await this.gameService.endTurn(gameId);

      if (endedTurn) {
        const gameState = this.gameService.getGameState(gameId);
        await this.gameService.saveTurnState(gameId, gameState.getGameState());

        // Notifica jogadores da partida
        const players = await this.lobbyService.getGamePlayers(gameId);
        players.forEach((player) => {
          this.server.to(player.socket_id).emit("turnEnded", {
            turnNumber: turnData.turnNumber,
            playerColor: turnData.currentTurnPlayer,
          });
        });
      }

      // Alterna o jogador
      turnData.currentTurnPlayer =
        turnData.currentTurnPlayer === PlayerColor.BLUE
          ? PlayerColor.RED
          : PlayerColor.BLUE;
      turnData.turnNumber++;

      // Inicia o próximo turno
      await this.startNewTurn(gameId);
    } catch (error) {
      console.error("Erro ao finalizar turno:", error);
    }
  }

  private startTimeUpdateInterval(gameId: number) {
    // Remove intervalo anterior se existir
    const existing = this.timeUpdateIntervals.get(gameId);
    if (existing) {
      clearInterval(existing);
    }

    const interval = setInterval(async () => {
      const turnData = this.gameTurnData.get(gameId);
      if (!turnData) {
        clearInterval(interval);
        this.timeUpdateIntervals.delete(gameId);
        return;
      }

      const timeRemaining = this.gameService.getTimeRemaining(
        gameId,
        turnData.turnTimeLimitMs
      );
      const turnNumber = this.gameService.getTurnNumber(gameId);

      // Notifica jogadores da partida
      const players = await this.lobbyService.getGamePlayers(gameId);
      players.forEach((player) => {
        this.server.to(player.socket_id).emit("timeUpdate", {
          turnNumber: turnNumber,
          timeRemaining: timeRemaining,
          playerColor: turnData.currentTurnPlayer,
        });
      });

      // Se o tempo acabou, finaliza o turno
      if (timeRemaining <= 0) {
        await this.endCurrentTurn(gameId);
      }
    }, 1000);

    this.timeUpdateIntervals.set(gameId, interval);
  }
}

