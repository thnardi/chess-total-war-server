import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { ValidationPipe } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import cookieParser from "cookie-parser";

async function bootstrap() {
  try {
    const app = await NestFactory.create(AppModule);

    // Habilita CORS
    app.enableCors({
      origin: process.env.CLIENT_URL || "http://localhost:5173",
      methods: ["GET", "POST"],
      credentials: true,
    });

    // Cookie parser
    app.use(cookieParser());

    // Validação global
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      })
    );

    // Configuração do Swagger
    const config = new DocumentBuilder()
      .setTitle("Chess Total War API")
      .setDescription("API para o jogo Chess Total War - Sistema de turnos e lobby")
      .setVersion("1.0")
      .addTag("games", "Operações relacionadas a partidas")
      .addTag("lobby", "Operações relacionadas ao lobby")
      .addTag("turns", "Operações relacionadas a turnos")
      .addServer(`http://localhost:${process.env.PORT || 3000}`, "Servidor local")
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup("api", app, document, {
      customSiteTitle: "Chess Total War API",
      customfavIcon: "https://nestjs.com/img/logo_text.svg",
      customCss: ".swagger-ui .topbar { display: none }",
    });

    const port = process.env.PORT || 3000;
    await app.listen(port);
    console.log(`Servidor NestJS rodando na porta ${port}`);
    console.log(`WebSocket disponível em ws://localhost:${port}`);
    console.log(`Swagger disponível em http://localhost:${port}/api`);
  } catch (error) {
    console.error("Erro ao iniciar servidor:", error);
    if (error instanceof Error) {
      console.error("Stack trace:", error.stack);
    }
    process.exit(1);
  }
}

bootstrap();

