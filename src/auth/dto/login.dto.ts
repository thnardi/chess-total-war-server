import { ApiProperty } from "@nestjs/swagger";
import { IsString, IsNotEmpty } from "class-validator";

export class LoginDto {
  @ApiProperty({ example: "player1", description: "Nome de usuário" })
  @IsString()
  @IsNotEmpty()
  username!: string;

  @ApiProperty({ example: "1234", description: "Senha do jogador" })
  @IsString()
  @IsNotEmpty()
  password!: string;
}

