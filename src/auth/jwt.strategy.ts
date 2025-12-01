import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { AuthService } from "./auth.service";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || "chess-total-war-secret-key",
    });
  }

  async validate(payload: any) {
    const player = await this.authService.findPlayerById(payload.sub);
    if (!player) {
      throw new UnauthorizedException();
    }
    return { id: player.id, username: player.username };
  }
}

