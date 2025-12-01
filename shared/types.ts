export enum UnitType {
  WARRIOR = 'warrior',
  ARCHER = 'archer',
  GENERAL = 'general',
  VILLAGER = 'villager',
  LIGHT_CAVALRY = 'light_cavalry',
  HEAVY_CAVALRY = 'heavy_cavalry'
}

export enum PlayerColor {
  BLUE = 'blue',
  RED = 'red'
}

export interface Position {
  x: number;
  y: number;
}

export interface Unit {
  id: string;
  type: UnitType;
  player: PlayerColor;
  position: Position;
  selected: boolean;
}

export interface Camera {
  x: number;
  y: number;
  zoom: number;
}

// Eventos do cliente para o servidor
export interface ClientEvents {
  // Lobby
  listGames: () => void;
  createGame: (data: { name: string; turnTimeLimit: number; maxTurns: number }) => void;
  joinGame: (data: { gameId: number }) => void;
  startGame: (data: { gameId: number }) => void;
  // Selecionar unidade
  selectUnit: (data: { unitId: string | null }) => void;
  // Mover unidade
  moveUnit: (data: { unitId: string; position: Position }) => void;
  // Finalizar turno manualmente
  endTurn: () => void;
  // Ações futuras podem ser adicionadas aqui
}

// Eventos do servidor para o cliente
export interface ServerEvents {
  // Lobby
  lobbyGames: (data: { games: GameInfo[] }) => void;
  gameCreated: (data: { game: GameInfo }) => void;
  joinedGame: (data: { gameId: number; playerColor: PlayerColor; players: Array<{ socketId: string; playerColor: string }>; isCreator?: boolean }) => void;
  playerJoined: (data: { socketId: string; playerColor: PlayerColor }) => void;
  playerLeft: (data: { socketId: string }) => void;
  gameStarted: (data: { gameId: number; gameState: { units: Unit[]; boardSize: number } }) => void;
  // Estado inicial do jogo
  gameState: (data: { units: Unit[]; boardSize: number }) => void;
  // Atualização de unidade
  unitUpdated: (data: { unit: Unit }) => void;
  // Múltiplas unidades atualizadas
  unitsUpdated: (data: { units: Unit[] }) => void;
  // Unidade selecionada
  unitSelected: (data: { unitId: string | null; playerId: string }) => void;
  // Turno iniciado
  turnStarted: (data: { turnNumber: number; playerColor: PlayerColor; timeRemaining: number }) => void;
  // Turno finalizado
  turnEnded: (data: { turnNumber: number; playerColor: PlayerColor }) => void;
  // Atualização de tempo restante
  timeUpdate: (data: { turnNumber: number; timeRemaining: number; playerColor: PlayerColor }) => void;
  // Cor do jogador atribuída
  playerAssigned: (data: { playerColor: PlayerColor }) => void;
  // Erro
  error: (data: { message: string }) => void;
}

export interface GameInfo {
  id: number;
  name: string;
  creator_socket_id: string | null;
  status: 'waiting' | 'waiting_start' | 'in_progress' | 'finished';
  turn_time_limit: number;
  max_turns: number;
  board_size: number;
  created_at: Date;
  player_count: number;
}

