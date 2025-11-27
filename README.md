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
```

## Funcionalidades

- ✅ Gerenciamento de estado do jogo (unidades, posições)
- ✅ Validação de ações (movimento, seleção)
- ✅ Sincronização em tempo real via WebSockets
- ✅ Distribuição automática de jogadores (BLUE/RED)
- ✅ Validação de regras (posição válida, propriedade de unidades)

## Estrutura

```
chess-total-war-server/
├── src/
│   ├── index.ts      # Servidor Express + Socket.io
│   └── GameState.ts  # Lógica do jogo
├── shared/
│   └── types.ts      # Tipos compartilhados
└── ...
```

