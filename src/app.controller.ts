import { Controller, Get } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiResponse } from "@nestjs/swagger";
import { Public } from "./auth/decorators/public.decorator";

@ApiTags("health")
@Controller()
export class AppController {
  @Public()
  @Get()
  @ApiOperation({ summary: "Health check" })
  @ApiResponse({ status: 200, description: "Servidor está funcionando" })
  getHealth() {
    return {
      status: "ok",
      message: "Chess Total War API está funcionando",
      timestamp: new Date().toISOString(),
    };
  }

  @Public()
  @Get("health")
  @ApiOperation({ summary: "Health check endpoint" })
  @ApiResponse({ status: 200, description: "Servidor está saudável" })
  health() {
    return {
      status: "healthy",
      service: "chess-total-war-server",
      version: "1.0.0",
    };
  }
}

