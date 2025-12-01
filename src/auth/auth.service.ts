import { Injectable, UnauthorizedException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, MoreThan } from "typeorm";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import { v4 as uuidv4 } from "uuid";
import { Player } from "../entities/Player";
import { PlayerSession } from "../entities/PlayerSession";

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Player)
    private playerRepository: Repository<Player>,
    @InjectRepository(PlayerSession)
    private sessionRepository: Repository<PlayerSession>,
    private jwtService: JwtService,
  ) {}

  async validateUser(username: string, password: string): Promise<Player | null> {
    const player = await this.playerRepository.findOne({
      where: { username },
    });

    if (!player) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, player.password);
    if (!isPasswordValid) {
      return null;
    }

    return player;
  }

  async login(username: string, password: string) {
    const player = await this.validateUser(username, password);
    if (!player) {
      throw new UnauthorizedException("Credenciais inválidas");
    }

    // Gera token JWT
    const payload = { sub: player.id, username: player.username };
    const accessToken = this.jwtService.sign(payload);

    // Cria sessão no banco
    const sessionToken = uuidv4();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 dias

    const session = this.sessionRepository.create({
      playerId: player.id,
      sessionToken,
      expiresAt,
    });
    await this.sessionRepository.save(session);

    return {
      accessToken,
      sessionToken,
      player: {
        id: player.id,
        username: player.username,
      },
    };
  }

  async logout(sessionToken: string): Promise<void> {
    await this.sessionRepository.delete({ sessionToken });
  }

  async validateSession(sessionToken: string): Promise<PlayerSession | null> {
    const session = await this.sessionRepository.findOne({
      where: {
        sessionToken,
        expiresAt: MoreThan(new Date()),
      },
      relations: ["player"],
    });

    return session;
  }

  async findPlayerById(id: number): Promise<Player | null> {
    return this.playerRepository.findOne({ where: { id } });
  }
}

