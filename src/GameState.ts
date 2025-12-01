import { Unit, UnitType, PlayerColor, Position } from '../shared/types';

export class GameState {
  private units: Map<string, Unit> = new Map();
  private boardSize: number = 50;
  private nextUnitId = 1;

  constructor() {
    this.initializeUnits();
  }

  private createUnit(type: UnitType, player: PlayerColor, position: Position): Unit {
    const unit: Unit = {
      id: `unit-${this.nextUnitId++}`,
      type,
      player,
      position,
      selected: false
    };
    this.units.set(unit.id, unit);
    return unit;
  }

  private initializeUnits(): void {
    // Jogador Azul (lado inferior esquerdo)
    // 10 Guerreiros
    for (let i = 0; i < 10; i++) {
      this.createUnit(
        UnitType.WARRIOR,
        PlayerColor.BLUE,
        { x: 5 + i, y: this.boardSize - 5 }
      );
    }
    
    // 4 Arqueiros
    for (let i = 0; i < 4; i++) {
      this.createUnit(
        UnitType.ARCHER,
        PlayerColor.BLUE,
        { x: 3 + i * 2, y: this.boardSize - 4 }
      );
    }
    
    // 1 General
    this.createUnit(
      UnitType.GENERAL,
      PlayerColor.BLUE,
      { x: this.boardSize / 2 - 5, y: this.boardSize - 3 }
    );
    
    // 3 Aldeões
    for (let i = 0; i < 3; i++) {
      this.createUnit(
        UnitType.VILLAGER,
        PlayerColor.BLUE,
        { x: 2 + i * 2, y: this.boardSize - 2 }
      );
    }
    
    // 2 Cavalaria Leve
    this.createUnit(
      UnitType.LIGHT_CAVALRY,
      PlayerColor.BLUE,
      { x: 1, y: this.boardSize - 3 }
    );
    
    this.createUnit(
      UnitType.LIGHT_CAVALRY,
      PlayerColor.BLUE,
      { x: this.boardSize - 2, y: this.boardSize - 3 }
    );
    
    // 2 Cavalaria Pesada
    this.createUnit(
      UnitType.HEAVY_CAVALRY,
      PlayerColor.BLUE,
      { x: 0, y: this.boardSize - 4 }
    );
    this.createUnit(
      UnitType.HEAVY_CAVALRY,
      PlayerColor.BLUE,
      { x: this.boardSize - 1, y: this.boardSize - 4 }
    );
    
    // Jogador Vermelho (lado superior direito)
    // 10 Guerreiros
    for (let i = 0; i < 10; i++) {
      this.createUnit(
        UnitType.WARRIOR,
        PlayerColor.RED,
        { x: this.boardSize - 6 - i, y: 4 }
      );
    }
    
    // 4 Arqueiros
    for (let i = 0; i < 4; i++) {
      this.createUnit(
        UnitType.ARCHER,
        PlayerColor.RED,
        { x: this.boardSize - 4 - i * 2, y: 3 }
      );
    }
    
    // 1 General
    this.createUnit(
      UnitType.GENERAL,
      PlayerColor.RED,
      { x: this.boardSize / 2 + 5, y: 2 }
    );
    
    // 3 Aldeões
    for (let i = 0; i < 3; i++) {
      this.createUnit(
        UnitType.VILLAGER,
        PlayerColor.RED,
        { x: this.boardSize - 3 - i * 2, y: 1 }
      );
    }
    
    // 2 Cavalaria Leve
    this.createUnit(
      UnitType.LIGHT_CAVALRY,
      PlayerColor.RED,
      { x: this.boardSize - 2, y: 2 }
    );
    this.createUnit(
      UnitType.LIGHT_CAVALRY,
      PlayerColor.RED,
      { x: 1, y: 2 }
    );
    
    // 2 Cavalaria Pesada
    this.createUnit(
      UnitType.HEAVY_CAVALRY,
      PlayerColor.RED,
      { x: this.boardSize - 1, y: 3 }
    );
    this.createUnit(
      UnitType.HEAVY_CAVALRY,
      PlayerColor.RED,
      { x: 0, y: 3 }
    );
  }

  getAllUnits(): Unit[] {
    return Array.from(this.units.values());
  }

  getUnit(unitId: string): Unit | undefined {
    return this.units.get(unitId);
  }

  getUnitAt(position: Position): Unit | null {
    for (const unit of this.units.values()) {
      if (unit.position.x === position.x && unit.position.y === position.y) {
        return unit;
      }
    }
    return null;
  }

  selectUnit(unitId: string | null, playerId: string): { unit: Unit | null; changed: Unit[] } {
    const changed: Unit[] = [];
    
    // Deseleciona todas as unidades do jogador
    for (const unit of this.units.values()) {
      if (unit.selected && this.getUnitOwner(unit.id) === playerId) {
        unit.selected = false;
        changed.push(unit);
      }
    }
    
    // Seleciona a unidade especificada se pertencer ao jogador
    if (unitId) {
      const unit = this.units.get(unitId);
      if (unit && this.getUnitOwner(unit.id) === playerId) {
        unit.selected = true;
        changed.push(unit);
      }
    }
    
    return { unit: unitId ? this.units.get(unitId) || null : null, changed };
  }

  moveUnit(unitId: string, position: Position, playerId: string): { success: boolean; unit?: Unit; error?: string } {
    const unit = this.units.get(unitId);
    
    if (!unit) {
      return { success: false, error: 'Unidade não encontrada' };
    }
    
    // Verifica se a unidade pertence ao jogador
    if (this.getUnitOwner(unitId) !== playerId) {
      return { success: false, error: 'Você não pode mover unidades do oponente' };
    }
    
    // Valida posição (dentro dos limites do tabuleiro)
    if (position.x < 0 || position.x >= this.boardSize || 
        position.y < 0 || position.y >= this.boardSize) {
      return { success: false, error: 'Posição fora dos limites do tabuleiro' };
    }
    
    // Verifica se há outra unidade na posição de destino
    const unitAtDestination = this.getUnitAt(position);
    if (unitAtDestination && unitAtDestination.id !== unitId) {
      return { success: false, error: 'Já existe uma unidade nesta posição' };
    }
    
    // Move a unidade
    unit.position = position;
    
    return { success: true, unit };
  }

  getUnitOwner(unitId: string): string {
    const unit = this.units.get(unitId);
    if (!unit) return '';
    // Retorna a cor do jogador como ID
    // O servidor mapeia socketId -> playerColor e passa isso para os métodos
    return unit.player;
  }

  getBoardSize(): number {
    return this.boardSize;
  }

  getGameState() {
    return {
      units: this.getAllUnits(),
      boardSize: this.boardSize
    };
  }
}

