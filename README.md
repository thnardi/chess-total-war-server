# Chess Total War - Servidor

Servidor Node.js/Express com Socket.io para o jogo Chess Total War.

Este servidor é a **fonte única da verdade** para o estado do jogo, gerenciando todas as unidades, validações e sincronização em tempo real entre os clientes.

## Requisitos

- Node.js 18+
- npm ou yarn

## Instalação

```bash
npm install
```

## Executando

### Desenvolvimento

```bash
npm run dev
```

O servidor estará rodando em `http://localhost:3000`

### Produção

```bash
npm run build
npm start
```

## Variáveis de Ambiente

Crie um arquivo `.env` (opcional):

```
PORT=3000
CLIENT_URL=http://localhost:5173
DB_HOST=localhost
DB_PORT=3306
DB_USER=chess_user
DB_PASSWORD=chess_password
DB_NAME=chess_total_war
```

## Executando com Docker Compose

O projeto inclui um `docker-compose.yml` que configura MySQL, phpMyAdmin e o servidor:

```bash
docker-compose up -d
```

Isso iniciará:
- MySQL na porta 3306
- phpMyAdmin na porta 8080 (acesse http://localhost:8080)
- Servidor Node.js na porta 3000

As migrations são executadas automaticamente na inicialização do servidor.

## Funcionalidades

- ✅ Gerenciamento de estado do jogo (unidades, posições)
- ✅ Validação de ações (movimento, seleção)
- ✅ Sincronização em tempo real via WebSockets
- ✅ Distribuição automática de jogadores (BLUE/RED)
- ✅ Validação de regras (posição válida, propriedade de unidades)
- ✅ Sistema de turnos com limite de 60 segundos
- ✅ Persistência de jogos e turnos no banco de dados MySQL
- ✅ Sistema de migrations para gerenciar esquema do banco

## Estrutura

```
chess-total-war-server/
├── src/
│   ├── index.ts         # Servidor Express + Socket.io
│   ├── GameState.ts     # Lógica do jogo
│   ├── GameManager.ts   # Gerenciamento de jogos e turnos
│   ├── database.ts      # Configuração do banco de dados
│   └── migrations.ts    # Sistema de migrations
├── migrations/          # Arquivos SQL de migrations
│   ├── 001_create_games_table.sql
│   ├── 002_create_turns_table.sql
│   └── 003_create_turn_states_table.sql
├── shared/
│   └── types.ts         # Tipos compartilhados
├── docker-compose.yml   # Configuração Docker
└── Dockerfile          # Imagem Docker do servidor
```

## Sistema de Turnos

O servidor implementa um sistema de turnos onde:
- Cada turno tem duração máxima de 60 segundos
- Os turnos alternam entre os jogadores (BLUE e RED)
- Cada turno é registrado no banco de dados com horário de início e término
- O estado do jogo é salvo no banco a cada turno
- O servidor envia atualizações de tempo restante a cada segundo

## Banco de Dados

O sistema utiliza MySQL para persistência:
- **games**: Armazena informações dos jogos
- **turns**: Armazena informações de cada turno (início, fim, duração)
- **turn_states**: Armazena snapshots do estado do jogo em cada turno

