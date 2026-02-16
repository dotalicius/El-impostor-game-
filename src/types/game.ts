export type GameRole = 'investigator' | 'impostor' | null
export type GameState = 'waiting' | 'countdown' | 'playing' | 'voting' | 'finished'

export interface Player {
  id: string
  name: string
  role: GameRole
  isConnected: boolean
}

export interface Room {
  id: string
  hostId: string
  players: Record<string, Player>
  state: GameState
  category: number | null
  word: string | null
  votes: Record<string, string>
  voteProposals?: Record<string, boolean> // playerId -> true si acepta la propuesta
  countdownStartTime?: number // Timestamp cuando comenzó la cuenta regresiva
  playerOrder?: string[] // Orden aleatorio de jugadores para escribir palabras
  playerWords?: Record<string, string> // playerId -> palabra escrita
  currentPlayerIndex?: number // Índice del jugador actual que debe escribir
  currentTurnStartTime?: number // Timestamp cuando comenzó el turno actual
  createdAt: number
}

