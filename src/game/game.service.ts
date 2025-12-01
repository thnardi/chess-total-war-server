import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { GameState } from "../GameState";
import { Game } from "../entities/Game";
import { Turn } from "../entities/Turn";
import { TurnState } from "../entities/TurnState";
import { PlayerColor } from "../../shared/types";

export interface GameInfo {
  id: number;
  created_at: Date;
  updated_at: Date;
  status: "waiting" | "waiting_start" | "in_progress" | "finished";
  winner: string | null;
  board_size: number;
  turn_time_limit: number;
  max_turns: number;
}

export interface TurnInfo {
  id: number;
  game_id: number;
  turn_number: number;
  player_color: string;
  started_at: Date;
  ended_at: Date | null;
  duration_seconds: number | null;
}

@Injectable()
export class GameService {
  private gameStates: Map<number, GameState> = new Map();
  private gameTurns: Map<
    number,
    { turn: Turn | null; startTime: Date | null }
  > = new Map();

  constructor(
    @InjectRepository(Game)
    private gameRepository: Repository<Game>,
    @InjectRepository(Turn)
    private turnRepository: Repository<Turn>,
    @InjectRepository(TurnState)
    private turnStateRepository: Repository<TurnState>
  ) {}

  getGameState(gameId: number): GameState {
    if (!this.gameStates.has(gameId)) {
      this.gameStates.set(gameId, new GameState());
    }
    return this.gameStates.get(gameId)!;
  }

  async getGame(gameId: number): Promise<GameInfo | null> {
    const game = await this.gameRepository.findOne({ where: { id: gameId } });

    if (!game) {
      return null;
    }

    return {
      id: game.id,
      created_at: game.createdAt,
      updated_at: game.updatedAt,
      status: game.status as "waiting" | "waiting_start" | "in_progress" | "finished",
      winner: game.winner,
      board_size: game.boardSize,
      turn_time_limit: game.turnTimeLimit,
      max_turns: game.maxTurns,
    };
  }

  async startTurn(
    gameId: number,
    playerColor: PlayerColor,
    turnNumber: number,
    turnTimeLimitMs: number
  ): Promise<TurnInfo> {
    const game = await this.getGame(gameId);
    if (!game) {
      throw new Error("Nenhum jogo encontrado");
    }

    const gameTurn = this.gameTurns.get(gameId);

    // Finaliza o turno anterior se existir
    if (gameTurn?.turn && !gameTurn.turn.endedAt) {
      await this.endTurn(gameId);
    }

    const startedAt = new Date();

    const turn = this.turnRepository.create({
      gameId,
      turnNumber,
      playerColor: playerColor as string,
      startedAt,
    });

    const savedTurn = await this.turnRepository.save(turn);
    this.gameTurns.set(gameId, { turn: savedTurn, startTime: startedAt });

    return {
      id: savedTurn.id,
      game_id: savedTurn.gameId,
      turn_number: savedTurn.turnNumber,
      player_color: savedTurn.playerColor,
      started_at: savedTurn.startedAt,
      ended_at: savedTurn.endedAt,
      duration_seconds: savedTurn.durationSeconds,
    };
  }

  async endTurn(gameId: number): Promise<TurnInfo | null> {
    const gameTurn = this.gameTurns.get(gameId);
    if (!gameTurn?.turn || !gameTurn.startTime) {
      return null;
    }

    const endedAt = new Date();
    const durationSeconds = Math.floor(
      (endedAt.getTime() - gameTurn.startTime.getTime()) / 1000
    );

    await this.turnRepository.update(gameTurn.turn.id, {
      endedAt,
      durationSeconds,
    });

    const updatedTurn = await this.turnRepository.findOne({
      where: { id: gameTurn.turn.id },
    });

    if (!updatedTurn) {
      return null;
    }

    this.gameTurns.set(gameId, { turn: null, startTime: null });

    return {
      id: updatedTurn.id,
      game_id: updatedTurn.gameId,
      turn_number: updatedTurn.turnNumber,
      player_color: updatedTurn.playerColor,
      started_at: updatedTurn.startedAt,
      ended_at: updatedTurn.endedAt,
      duration_seconds: updatedTurn.durationSeconds,
    };
  }

  async saveTurnState(gameId: number, gameState: any): Promise<void> {
    const gameTurn = this.gameTurns.get(gameId);
    if (!gameTurn?.turn) {
      return;
    }

    const turnState = this.turnStateRepository.create({
      turnId: gameTurn.turn.id,
      gameId,
      stateData: gameState,
    });

    await this.turnStateRepository.save(turnState);
  }

  getCurrentTurn(gameId: number): TurnInfo | null {
    const gameTurn = this.gameTurns.get(gameId);
    if (!gameTurn?.turn) {
      return null;
    }

    const turn = gameTurn.turn;
    return {
      id: turn.id,
      game_id: turn.gameId,
      turn_number: turn.turnNumber,
      player_color: turn.playerColor,
      started_at: turn.startedAt,
      ended_at: turn.endedAt,
      duration_seconds: turn.durationSeconds,
    };
  }

  getTimeRemaining(gameId: number, turnTimeLimitMs: number): number {
    const gameTurn = this.gameTurns.get(gameId);
    if (!gameTurn?.startTime) {
      return 0;
    }

    const elapsed = Date.now() - gameTurn.startTime.getTime();
    const remaining = turnTimeLimitMs - elapsed;
    return Math.max(0, Math.floor(remaining / 1000)); // retorna em segundos
  }

  getTurnNumber(gameId: number): number {
    return this.gameTurns.get(gameId)?.turn?.turnNumber || 0;
  }
}

