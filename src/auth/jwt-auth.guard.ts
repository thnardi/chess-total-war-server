import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
} from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { Reflector } from "@nestjs/core";
import { Observable } from "rxjs";
import { IS_PUBLIC_KEY } from "./decorators/public.decorator";
import { AuthService } from "./auth.service";

@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {
  constructor(
    private reflector: Reflector,
    private authService: AuthService,
  ) {
    super();
  }

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    // Verifica se o endpoint é público
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    // Tenta autenticação via JWT Bearer token
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      return super.canActivate(context) as Promise<boolean>;
    }

    // Tenta autenticação via cookie (sessionToken)
    const sessionToken = request.cookies?.sessionToken;
    if (sessionToken) {
      return this.validateSession(sessionToken, request);
    }

    throw new UnauthorizedException("Token de autenticação não fornecido");
  }

  private async validateSession(
    sessionToken: string,
    request: any,
  ): Promise<boolean> {
    const session = await this.authService.validateSession(sessionToken);
    if (!session || !session.player) {
      throw new UnauthorizedException("Sessão inválida ou expirada");
    }

    request.user = {
      id: session.player.id,
      username: session.player.username,
    };

    return true;
  }
}

