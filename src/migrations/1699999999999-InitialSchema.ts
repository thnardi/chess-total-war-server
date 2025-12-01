import { MigrationInterface, QueryRunner, Table, TableIndex } from "typeorm";

export class InitialSchema1699999999999 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Tabela de jogos
    await queryRunner.createTable(
      new Table({
        name: "games",
        columns: [
          {
            name: "id",
            type: "int",
            isPrimary: true,
            isGenerated: true,
            generationStrategy: "increment",
          },
          {
            name: "name",
            type: "varchar",
            length: "255",
            default: "'Partida Sem Nome'",
          },
          {
            name: "creator_socket_id",
            type: "varchar",
            length: "255",
            isNullable: true,
          },
          {
            name: "status",
            type: "enum",
            enum: ["waiting", "waiting_start", "in_progress", "finished"],
            default: "'waiting'",
          },
          {
            name: "board_size",
            type: "int",
            default: 50,
          },
          {
            name: "turn_time_limit",
            type: "int",
            comment: "Tempo limite por turno em segundos",
          },
          {
            name: "max_turns",
            type: "int",
            comment: "Número máximo de turnos",
          },
          {
            name: "winner",
            type: "varchar",
            length: "10",
            isNullable: true,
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
      "games",
      new TableIndex({
        name: "idx_status",
        columnNames: ["status"],
      })
    );

    await queryRunner.createIndex(
      "games",
      new TableIndex({
        name: "idx_created_at",
        columnNames: ["created_at"],
      })
    );

    await queryRunner.createIndex(
      "games",
      new TableIndex({
        name: "idx_name",
        columnNames: ["name"],
      })
    );

    await queryRunner.createIndex(
      "games",
      new TableIndex({
        name: "idx_creator",
        columnNames: ["creator_socket_id"],
      })
    );

    // Tabela de turnos
    await queryRunner.createTable(
      new Table({
        name: "turns",
        columns: [
          {
            name: "id",
            type: "int",
            isPrimary: true,
            isGenerated: true,
            generationStrategy: "increment",
          },
          {
            name: "game_id",
            type: "int",
          },
          {
            name: "turn_number",
            type: "int",
          },
          {
            name: "player_color",
            type: "varchar",
            length: "10",
          },
          {
            name: "started_at",
            type: "timestamp",
          },
          {
            name: "ended_at",
            type: "timestamp",
            isNullable: true,
          },
          {
            name: "duration_seconds",
            type: "int",
            isNullable: true,
          },
        ],
        foreignKeys: [
          {
            columnNames: ["game_id"],
            referencedTableName: "games",
            referencedColumnNames: ["id"],
            onDelete: "CASCADE",
          },
        ],
      }),
      true
    );

    await queryRunner.createIndex(
      "turns",
      new TableIndex({
        name: "idx_game_id",
        columnNames: ["game_id"],
      })
    );

    await queryRunner.createIndex(
      "turns",
      new TableIndex({
        name: "idx_turn_number",
        columnNames: ["turn_number"],
      })
    );

    await queryRunner.createIndex(
      "turns",
      new TableIndex({
        name: "idx_started_at",
        columnNames: ["started_at"],
      })
    );

    // Tabela de estados dos turnos
    await queryRunner.createTable(
      new Table({
        name: "turn_states",
        columns: [
          {
            name: "id",
            type: "int",
            isPrimary: true,
            isGenerated: true,
            generationStrategy: "increment",
          },
          {
            name: "turn_id",
            type: "int",
          },
          {
            name: "game_id",
            type: "int",
          },
          {
            name: "state_data",
            type: "json",
          },
          {
            name: "created_at",
            type: "timestamp",
            default: "CURRENT_TIMESTAMP",
          },
        ],
        foreignKeys: [
          {
            columnNames: ["turn_id"],
            referencedTableName: "turns",
            referencedColumnNames: ["id"],
            onDelete: "CASCADE",
          },
          {
            columnNames: ["game_id"],
            referencedTableName: "games",
            referencedColumnNames: ["id"],
            onDelete: "CASCADE",
          },
        ],
      }),
      true
    );

    await queryRunner.createIndex(
      "turn_states",
      new TableIndex({
        name: "idx_turn_id",
        columnNames: ["turn_id"],
      })
    );

    await queryRunner.createIndex(
      "turn_states",
      new TableIndex({
        name: "idx_game_id",
        columnNames: ["game_id"],
      })
    );

    // Tabela de jogadores em partidas
    await queryRunner.createTable(
      new Table({
        name: "game_players",
        columns: [
          {
            name: "id",
            type: "int",
            isPrimary: true,
            isGenerated: true,
            generationStrategy: "increment",
          },
          {
            name: "game_id",
            type: "int",
          },
          {
            name: "socket_id",
            type: "varchar",
            length: "255",
          },
          {
            name: "player_color",
            type: "varchar",
            length: "10",
          },
          {
            name: "joined_at",
            type: "timestamp",
            default: "CURRENT_TIMESTAMP",
          },
        ],
        foreignKeys: [
          {
            columnNames: ["game_id"],
            referencedTableName: "games",
            referencedColumnNames: ["id"],
            onDelete: "CASCADE",
          },
        ],
        indices: [
          {
            name: "unique_game_socket",
            columnNames: ["game_id", "socket_id"],
            isUnique: true,
          },
        ],
      }),
      true
    );

    await queryRunner.createIndex(
      "game_players",
      new TableIndex({
        name: "idx_game_id",
        columnNames: ["game_id"],
      })
    );

    await queryRunner.createIndex(
      "game_players",
      new TableIndex({
        name: "idx_socket_id",
        columnNames: ["socket_id"],
      })
    );

    // Tabela de migrations
    await queryRunner.createTable(
      new Table({
        name: "migrations",
        columns: [
          {
            name: "id",
            type: "int",
            isPrimary: true,
            isGenerated: true,
            generationStrategy: "increment",
          },
          {
            name: "name",
            type: "varchar",
            length: "255",
            isUnique: true,
          },
          {
            name: "executed_at",
            type: "timestamp",
            default: "CURRENT_TIMESTAMP",
          },
        ],
      }),
      true
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable("migrations");
    await queryRunner.dropTable("game_players");
    await queryRunner.dropTable("turn_states");
    await queryRunner.dropTable("turns");
    await queryRunner.dropTable("games");
  }
}

