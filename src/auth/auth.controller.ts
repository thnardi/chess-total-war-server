import {
  Controller,
  Post,
  Body,
  Res,
  HttpCode,
  HttpStatus,
  UseGuards,
  Get,
  Req,
} from "@nestjs/common";
import { Response, Request } from "express";
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from "@nestjs/swagger";
import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { Public } from "./decorators/public.decorator";
import { LoginDto } from "./dto/login.dto";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post("login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Autenticar jogador" })
  @ApiBody({ type: LoginDto })
  @ApiResponse({ status: 200, description: "Login realizado com sucesso" })
  @ApiResponse({ status: 401, description: "Credenciais inválidas" })
  async login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) response: Response
  ) {
    const result = await this.authService.login(
      loginDto.username,
      loginDto.password
    );

    // Define cookie com o sessionToken
    response.cookie("sessionToken", result.sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 dias
      path: "/",
    });

    return {
      accessToken: result.accessToken,
      player: result.player,
    };
  }

  @Post("logout")
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Fazer logout" })
  @ApiResponse({ status: 200, description: "Logout realizado com sucesso" })
  @ApiResponse({ status: 401, description: "Não autenticado" })
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response
  ) {
    const sessionToken = request.cookies?.sessionToken;
    if (sessionToken) {
      await this.authService.logout(sessionToken);
    }

    // Remove cookie
    response.clearCookie("sessionToken");

    return { message: "Logout realizado com sucesso" };
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Obter informações do jogador autenticado" })
  @ApiResponse({ status: 200, description: "Informações do jogador" })
  @ApiResponse({ status: 401, description: "Não autenticado" })
  async getMe(@Req() request: any) {
    return {
      player: request.user,
    };
  }
}
