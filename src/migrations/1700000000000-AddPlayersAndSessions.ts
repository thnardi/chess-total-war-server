import { MigrationInterface, QueryRunner, Table, TableIndex } from "typeorm";

export class AddPlayersAndSessions1700000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Tabela de jogadores
    await queryRunner.createTable(
      new Table({
        name: "players",
        columns: [
          {
            name: "id",
            type: "int",
            isPrimary: true,
            isGenerated: true,
            generationStrategy: "increment",
          },
          {
            name: "username",
            type: "varchar",
            length: "255",
            isUnique: true,
          },
          {
            name: "password",
            type: "varchar",
            length: "255",
            comment: "Senha hashada com bcrypt",
          },
          {
            name: "created_at",
            type: "timestamp",
            default: "CURRENT_TIMESTAMP",
          },
          {
            name: "updated_at",
            type: "timestamp",
            default: "CURRENT_TIMESTAMP",
            onUpdate: "CURRENT_TIMESTAMP",
          },
        ],
      }),
      true
    );

    await queryRunner.createIndex(
      "players",
      new TableIndex({
        name: "idx_username",
        columnNames: ["username"],
        isUnique: true,
      })
    );

    // Tabela de sessões de jogadores
    await queryRunner.createTable(
      new Table({
        name: "player_sessions",
        columns: [
          {
            name: "id",
            type: "int",
            isPrimary: true,
            isGenerated: true,
            generationStrategy: "increment",
          },
          {
            name: "player_id",
            type: "int",
          },
          {
            name: "session_token",
            type: "varchar",
            length: "255",
            isUnique: true,
          },
          {
            name: "expires_at",
            type: "timestamp",
          },
          {
            name: "created_at",
            type: "timestamp",
            default: "CURRENT_TIMESTAMP",
          },
        ],
        foreignKeys: [
          {
            columnNames: ["player_id"],
            referencedTableName: "players",
            referencedColumnNames: ["id"],
            onDelete: "CASCADE",
          },
        ],
      }),
      true
    );

    await queryRunner.createIndex(
      "player_sessions",
      new TableIndex({
        name: "idx_session_token",
        columnNames: ["session_token"],
        isUnique: true,
      })
    );

    await queryRunner.createIndex(
      "player_sessions",
      new TableIndex({
        name: "idx_player_id",
        columnNames: ["player_id"],
      })
    );

    await queryRunner.createIndex(
      "player_sessions",
      new TableIndex({
        name: "idx_expires_at",
        columnNames: ["expires_at"],
      })
    );

    // Inserir players iniciais (senha: 1234 hashada com bcrypt)
    // Hash pré-gerado de "1234" com bcrypt (10 rounds)
    // Este hash foi gerado com: bcrypt.hash('1234', 10)
    const passwordHash = "$2b$10$GKf1Ir44MvXSX1KGya9mseeCtDQCrg1aCUCGsUSg9F18Beo8T3fzC";

    await queryRunner.query(`
      INSERT INTO players (username, password) VALUES
      ('player1', ?),
      ('player2', ?)
    `, [passwordHash, passwordHash]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable("player_sessions");
    await queryRunner.dropTable("players");
  }
}

