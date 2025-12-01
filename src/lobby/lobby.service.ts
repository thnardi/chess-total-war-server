import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, DataSource } from "typeorm";
import { Game, GameStatus } from "../entities/Game";
import { GamePlayer } from "../entities/GamePlayer";
import { PlayerColor } from "../../shared/types";

export interface GameInfo {
  id: number;
  name: string;
  creator_socket_id: string | null;
  status: "waiting" | "waiting_start" | "in_progress" | "finished";
  turn_time_limit: number;
  max_turns: number;
  board_size: number;
  created_at: Date;
  player_count: number;
}

export interface GamePlayerInfo {
  id: number;
  game_id: number;
  socket_id: string;
  player_color: string;
  joined_at: Date;
}

@Injectable()
export class LobbyService {
  constructor(
    @InjectRepository(Game)
    private gameRepository: Repository<Game>,
    @InjectRepository(GamePlayer)
    private gamePlayerRepository: Repository<GamePlayer>,
    private dataSource: DataSource
  ) {}

  async listOpenGames(): Promise<GameInfo[]> {
    const games = await this.gameRepository.find({
      where: [
        { status: GameStatus.WAITING },
        { status: GameStatus.WAITING_START },
      ],
      order: { createdAt: "DESC" },
    });

    const gamesWithPlayerCount = await Promise.all(
      games.map(async (game) => {
        const playerCount = await this.gamePlayerRepository.count({
          where: { gameId: game.id },
        });

        return {
          id: game.id,
          name: game.name,
          creator_socket_id: game.creatorSocketId,
          status: game.status as "waiting" | "waiting_start" | "in_progress" | "finished",
          turn_time_limit: game.turnTimeLimit,
          max_turns: game.maxTurns,
          board_size: game.boardSize,
          created_at: game.createdAt,
          player_count: playerCount,
        };
      })
    );

    return gamesWithPlayerCount;
  }

  async createGame(
    name: string,
    creatorSocketId: string,
    turnTimeLimit: number,
    maxTurns: number
  ): Promise<GameInfo> {
    // Validações
    if (turnTimeLimit < 15 || turnTimeLimit > 90) {
      throw new Error("Tempo limite deve estar entre 15 e 90 segundos");
    }
    if (maxTurns < 50 || maxTurns > 200) {
      throw new Error("Número máximo de turnos deve estar entre 50 e 200");
    }

    const game = this.gameRepository.create({
      name,
      creatorSocketId,
      status: GameStatus.WAITING_START,
      turnTimeLimit,
      maxTurns,
      boardSize: 50,
    });

    const savedGame = await this.gameRepository.save(game);

    return {
      id: savedGame.id,
      name: savedGame.name,
      creator_socket_id: savedGame.creatorSocketId,
      status: savedGame.status as "waiting" | "waiting_start" | "in_progress" | "finished",
      turn_time_limit: savedGame.turnTimeLimit,
      max_turns: savedGame.maxTurns,
      board_size: savedGame.boardSize,
      created_at: savedGame.createdAt,
      player_count: 0,
    };
  }

  async getGameById(gameId: number): Promise<GameInfo | null> {
    const game = await this.gameRepository.findOne({ where: { id: gameId } });

    if (!game) {
      return null;
    }

    const playerCount = await this.gamePlayerRepository.count({
      where: { gameId: game.id },
    });

    return {
      id: game.id,
      name: game.name,
      creator_socket_id: game.creatorSocketId,
      status: game.status as "waiting" | "waiting_start" | "in_progress" | "finished",
      turn_time_limit: game.turnTimeLimit,
      max_turns: game.maxTurns,
      board_size: game.boardSize,
      created_at: game.createdAt,
      player_count: playerCount,
    };
  }

  async joinGame(
    gameId: number,
    socketId: string
  ): Promise<{
    success: boolean;
    playerColor?: PlayerColor;
    error?: string;
  }> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const gameRepository = queryRunner.manager.getRepository(Game);
      const gamePlayerRepository = queryRunner.manager.getRepository(GamePlayer);

      // Verifica se a partida existe e está aberta
      const game = await gameRepository.findOne({
        where: {
          id: gameId,
          status: GameStatus.WAITING_START,
        },
      });

      if (!game) {
        return {
          success: false,
          error: "Partida não encontrada ou já iniciada",
        };
      }

      // Verifica se o jogador já está na partida
      const existing = await gamePlayerRepository.findOne({
        where: { gameId, socketId },
      });

      if (existing) {
        const playerColor = existing.playerColor as PlayerColor;
        await queryRunner.commitTransaction();
        return { success: true, playerColor };
      }

      // Verifica quantos jogadores já estão na partida
      const players = await gamePlayerRepository.find({
        where: { gameId },
      });

      if (players.length >= 2) {
        await queryRunner.rollbackTransaction();
        return { success: false, error: "Partida já está cheia" };
      }

      // Atribui cor ao jogador
      const playerColor =
        players.length === 0 ? PlayerColor.BLUE : PlayerColor.RED;

      // Adiciona jogador à partida
      const gamePlayer = gamePlayerRepository.create({
        gameId,
        socketId,
        playerColor,
      });

      await gamePlayerRepository.save(gamePlayer);

      await queryRunner.commitTransaction();
      return { success: true, playerColor };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      console.error("Erro ao entrar na partida:", error);
      return { success: false, error: "Erro ao entrar na partida" };
    } finally {
      await queryRunner.release();
    }
  }

  async leaveGame(gameId: number, socketId: string): Promise<void> {
    await this.gamePlayerRepository.delete({ gameId, socketId });
  }

  async getGamePlayers(gameId: number): Promise<GamePlayerInfo[]> {
    const players = await this.gamePlayerRepository.find({
      where: { gameId },
      order: { joinedAt: "ASC" },
    });

    return players.map((p) => ({
      id: p.id,
      game_id: p.gameId,
      socket_id: p.socketId,
      player_color: p.playerColor,
      joined_at: p.joinedAt,
    }));
  }

  async isCreator(gameId: number, socketId: string): Promise<boolean> {
    const game = await this.gameRepository.findOne({
      where: { id: gameId },
      select: ["creatorSocketId"],
    });

    if (!game) {
      return false;
    }

    return game.creatorSocketId === socketId;
  }

  async startGame(
    gameId: number,
    creatorSocketId: string
  ): Promise<{ success: boolean; error?: string }> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const gameRepository = queryRunner.manager.getRepository(Game);
      const gamePlayerRepository = queryRunner.manager.getRepository(GamePlayer);

      // Verifica se é o criador
      const game = await gameRepository.findOne({
        where: { id: gameId },
        select: ["creatorSocketId"],
      });

      if (!game || game.creatorSocketId !== creatorSocketId) {
        await queryRunner.rollbackTransaction();
        return {
          success: false,
          error: "Apenas o criador pode iniciar a partida",
        };
      }

      // Verifica se há pelo menos 2 jogadores
      const playerCount = await gamePlayerRepository.count({
        where: { gameId },
      });

      if (playerCount < 2) {
        await queryRunner.rollbackTransaction();
        return {
          success: false,
          error: "É necessário pelo menos 2 jogadores para iniciar",
        };
      }

      // Atualiza status da partida
      await gameRepository.update(gameId, {
        status: GameStatus.IN_PROGRESS,
      });

      await queryRunner.commitTransaction();
      return { success: true };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      console.error("Erro ao iniciar partida:", error);
      return { success: false, error: "Erro ao iniciar partida" };
    } finally {
      await queryRunner.release();
    }
  }

  async getGameConfig(
    gameId: number
  ): Promise<{ turnTimeLimit: number; maxTurns: number } | null> {
    const game = await this.gameRepository.findOne({
      where: { id: gameId },
      select: ["turnTimeLimit", "maxTurns"],
    });

    if (!game) {
      return null;
    }

    return {
      turnTimeLimit: game.turnTimeLimit,
      maxTurns: game.maxTurns,
    };
  }
}

