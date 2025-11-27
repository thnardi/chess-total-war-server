import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { GameState } from './GameState';
import { ServerEvents, ClientEvents } from '../shared/types';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

// Estado do jogo (fonte única da verdade)
const gameState = new GameState();

// Mapeamento de socketId para playerColor
const playerSessions = new Map<string, string>();

// Distribui jogadores entre BLUE e RED
let nextPlayerColor: 'blue' | 'red' = 'blue';

io.on('connection', (socket) => {
  console.log(`Cliente conectado: ${socket.id}`);
  
  // Atribui cor ao jogador
  const playerColor = nextPlayerColor;
  playerSessions.set(socket.id, playerColor);
  nextPlayerColor = nextPlayerColor === 'blue' ? 'red' : 'blue';
  
  console.log(`Jogador ${socket.id} atribuído à cor: ${playerColor}`);
  
  // Envia estado inicial do jogo
  socket.emit('gameState', gameState.getGameState());
  
  // Handler para seleção de unidade
  socket.on('selectUnit', (data: { unitId: string | null }) => {
    try {
      const playerId = playerSessions.get(socket.id);
      if (!playerId) {
        socket.emit('error', { message: 'Sessão não encontrada' });
        return;
      }
      
      const { unit, changed } = gameState.selectUnit(data.unitId, playerId);
      
      // Notifica todos os clientes sobre as mudanças
      if (changed.length > 0) {
        io.emit('unitsUpdated', { units: changed });
      }
      
      // Notifica sobre a seleção específica
      io.emit('unitSelected', { unitId: data.unitId, playerId });
    } catch (error) {
      console.error('Erro ao selecionar unidade:', error);
      socket.emit('error', { message: 'Erro ao selecionar unidade' });
    }
  });
  
  // Handler para movimento de unidade
  socket.on('moveUnit', (data: { unitId: string; position: { x: number; y: number } }) => {
    try {
      const playerId = playerSessions.get(socket.id);
      if (!playerId) {
        socket.emit('error', { message: 'Sessão não encontrada' });
        return;
      }
      
      const result = gameState.moveUnit(data.unitId, data.position, playerId);
      
      if (result.success && result.unit) {
        // Notifica todos os clientes sobre a atualização
        io.emit('unitUpdated', { unit: result.unit });
      } else {
        socket.emit('error', { message: result.error || 'Erro ao mover unidade' });
      }
    } catch (error) {
      console.error('Erro ao mover unidade:', error);
      socket.emit('error', { message: 'Erro ao mover unidade' });
    }
  });
  
  // Handler para desconexão
  socket.on('disconnect', () => {
    console.log(`Cliente desconectado: ${socket.id}`);
    playerSessions.delete(socket.id);
  });
});

const PORT = process.env.PORT || 3000;

httpServer.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
  console.log(`WebSocket disponível em ws://localhost:${PORT}`);
});

