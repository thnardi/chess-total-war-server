import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { AuthService } from "./auth.service";
import { AuthController } from "./auth.controller";
import { JwtStrategy } from "./jwt.strategy";
import { Player } from "../entities/Player";
import { PlayerSession } from "../entities/PlayerSession";

@Module({
  imports: [
    TypeOrmModule.forFeature([Player, PlayerSession]),
    PassportModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || "chess-total-war-secret-key",
      signOptions: { expiresIn: "7d" },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService],
})
export class AuthModule {}

