import { ref as dbRef, set, get, onValue, off, push, update, remove } from 'firebase/database'
import { database } from './firebase'
import type { Player, Room } from '../types/game'

function generateRoomCode(): string {
  return Math.floor(1000 + Math.random() * 9000).toString()
}

async function findAvailableRoomCode(): Promise<string> {
  let attempts = 0
  const maxAttempts = 100
  
  while (attempts < maxAttempts) {
    const code = generateRoomCode()
    const roomRef = dbRef(database, `rooms/${code}`)
    const snapshot = await get(roomRef)
    
    if (!snapshot.exists()) {
      return code
    }
    
    attempts++
  }
  
  throw new Error('No se pudo generar un código de sala único')
}

export async function createRoom(hostName: string): Promise<{ roomId: string; playerId: string }> {
  const roomId = await findAvailableRoomCode()
  const roomRef = dbRef(database, `rooms/${roomId}`)
  
  const room: Room = {
    id: roomId,
    hostId: '',
    players: {},
    state: 'waiting',
    category: null,
    word: null,
    votes: {},
    createdAt: Date.now()
  }
  
  await set(roomRef, room)
  
  const playerId = await joinRoom(roomId, hostName)
  
  await update(dbRef(database, `rooms/${roomId}`), {
    hostId: playerId
  })
  
  return { roomId, playerId }
}

export async function joinRoom(roomId: string, playerName: string): Promise<string> {
  // Verificar que la sala existe
  const room = await getRoom(roomId)
  if (!room) {
    throw new Error('La sala no existe')
  }
  
  // Verificar que la sala no esté en juego
  if (room.state !== 'waiting') {
    throw new Error('La sala ya está en juego')
  }
  
  const playerRef = push(dbRef(database, `rooms/${roomId}/players`))
  const playerId = playerRef.key!
  
  const player: Player = {
    id: playerId,
    name: playerName,
    role: null,
    isConnected: true
  }
  
  await set(playerRef, player)
  return playerId
}

export async function getRoom(roomId: string): Promise<Room | null> {
  const roomRef = dbRef(database, `rooms/${roomId}`)
  const snapshot = await get(roomRef)
  return snapshot.exists() ? snapshot.val() : null
}

export function subscribeToRoom(roomId: string, callback: (room: Room | null) => void): () => void {
  const roomRef = dbRef(database, `rooms/${roomId}`)
  
  onValue(roomRef, (snapshot) => {
    callback(snapshot.exists() ? snapshot.val() : null)
  })
  
  return () => off(roomRef)
}

export async function startGame(roomId: string, categoryId: number, word: string, roles: Record<string, 'investigator' | 'impostor'>): Promise<void> {
  const room = await getRoom(roomId)
  if (!room) throw new Error('La sala no existe')
  
  // Generar orden aleatorio de jugadores
  const playerIds = Object.keys(room.players)
  const shuffledOrder = [...playerIds].sort(() => Math.random() - 0.5)
  
  const updates: Record<string, any> = {
    state: 'playing',
    category: categoryId,
    word: word,
    voteProposals: {}, // Limpiar propuestas al iniciar juego
    countdownStartTime: null, // Limpiar timestamp de cuenta regresiva
    playerOrder: shuffledOrder, // Orden aleatorio
    playerWords: {}, // Limpiar palabras anteriores
    currentPlayerIndex: 0, // Empezar con el primer jugador
    currentTurnStartTime: Date.now() // Iniciar timer del primer turno
  }
  
  Object.entries(roles).forEach(([playerId, role]) => {
    updates[`players/${playerId}/role`] = role
  })
  
  await update(dbRef(database, `rooms/${roomId}`), updates)
}

export async function setGameState(roomId: string, state: 'waiting' | 'countdown' | 'playing' | 'voting' | 'finished'): Promise<void> {
  await update(dbRef(database, `rooms/${roomId}`), {
    state
  })
}

export async function startCountdown(roomId: string): Promise<void> {
  await update(dbRef(database, `rooms/${roomId}`), {
    state: 'countdown',
    countdownStartTime: Date.now()
  })
}

export async function proposeVote(roomId: string, playerId: string): Promise<void> {
  const room = await getRoom(roomId)
  if (!room) throw new Error('La sala no existe')
  
  // Inicializar voteProposals si no existe
  const proposals = room.voteProposals || {}
  proposals[playerId] = true // El que propone automáticamente acepta
  
  await update(dbRef(database, `rooms/${roomId}`), {
    voteProposals: proposals
  })
}

export async function respondToVoteProposal(roomId: string, playerId: string, accepts: boolean): Promise<void> {
  const room = await getRoom(roomId)
  if (!room) throw new Error('La sala no existe')
  
  const proposals = room.voteProposals || {}
  proposals[playerId] = accepts
  
  // Verificar si la mayoría está de acuerdo o rechaza ANTES de actualizar
  const totalPlayers = Object.keys(room.players).length
  const updatedProposals = { ...proposals, [playerId]: accepts }
  const acceptedCount = Object.values(updatedProposals).filter(v => v === true).length
  const rejectedCount = Object.values(updatedProposals).filter(v => v === false).length
  const pendingCount = totalPlayers - acceptedCount - rejectedCount
  const majority = Math.ceil(totalPlayers / 2)
  
  // Verificar si hay empate (todos votaron y hay igual número de aceptaciones y rechazos)
  const isTie = pendingCount === 0 && acceptedCount === rejectedCount
  
  if (acceptedCount >= majority) {
    // Limpiar propuestas y cambiar a votación
    await update(dbRef(database, `rooms/${roomId}`), {
      state: 'voting',
      voteProposals: {}
    })
  } else if (rejectedCount >= majority) {
    // Si la mayoría rechaza, limpiar las propuestas para permitir una nueva propuesta
    await update(dbRef(database, `rooms/${roomId}`), {
      voteProposals: {}
    })
  } else if (isTie) {
    // Si hay empate, limpiar las propuestas para permitir una nueva propuesta
    await update(dbRef(database, `rooms/${roomId}`), {
      voteProposals: {}
    })
  } else {
    // Solo actualizar las propuestas si aún no hay mayoría en ningún sentido y no hay empate
    await update(dbRef(database, `rooms/${roomId}`), {
      voteProposals: updatedProposals
    })
  }
}

export async function clearVoteProposals(roomId: string): Promise<void> {
  await update(dbRef(database, `rooms/${roomId}`), {
    voteProposals: {}
  })
}

export async function submitPlayerWord(roomId: string, playerId: string, word: string): Promise<void> {
  const room = await getRoom(roomId)
  if (!room) throw new Error('La sala no existe')
  
  if (!room.playerOrder || room.currentPlayerIndex === null || room.currentPlayerIndex === undefined) {
    throw new Error('El juego no está en la fase de escritura de palabras')
  }
  
  // Verificar que es el turno del jugador
  const currentPlayerId = room.playerOrder[room.currentPlayerIndex]
  if (currentPlayerId !== playerId) {
    throw new Error('No es tu turno')
  }
  
  // Guardar la palabra del jugador
  const playerWords = room.playerWords || {}
  playerWords[playerId] = word.trim()
  
  // Avanzar al siguiente jugador
  const nextIndex = room.currentPlayerIndex + 1
  const hasMorePlayers = nextIndex < room.playerOrder.length
  
  const updates: Record<string, any> = {
    playerWords: playerWords,
    currentTurnStartTime: null // Limpiar timer del turno actual
  }
  
  if (hasMorePlayers) {
    updates.currentPlayerIndex = nextIndex
    updates.currentTurnStartTime = Date.now() // Iniciar timer del siguiente turno
  } else {
    // Todos han escrito, ya no hay jugador actual
    updates.currentPlayerIndex = null
  }
  
  await update(dbRef(database, `rooms/${roomId}`), updates)
}

export async function skipPlayerTurn(roomId: string): Promise<void> {
  const room = await getRoom(roomId)
  if (!room) throw new Error('La sala no existe')
  
  if (!room.playerOrder || room.currentPlayerIndex === null || room.currentPlayerIndex === undefined) {
    throw new Error('El juego no está en la fase de escritura de palabras')
  }
  
  const currentPlayerId = room.playerOrder[room.currentPlayerIndex]
  const playerWords = room.playerWords || {}
  
  // Registrar "No escribió nada" para el jugador actual
  playerWords[currentPlayerId] = 'No escribió nada'
  
  // Avanzar al siguiente jugador
  const nextIndex = room.currentPlayerIndex + 1
  const hasMorePlayers = nextIndex < room.playerOrder.length
  
  const updates: Record<string, any> = {
    playerWords: playerWords,
    currentTurnStartTime: null // Limpiar timer del turno actual
  }
  
  if (hasMorePlayers) {
    updates.currentPlayerIndex = nextIndex
    updates.currentTurnStartTime = Date.now() // Iniciar timer del siguiente turno
  } else {
    // Todos han escrito, ya no hay jugador actual
    updates.currentPlayerIndex = null
  }
  
  await update(dbRef(database, `rooms/${roomId}`), updates)
}

export async function submitVote(roomId: string, voterId: string, targetId: string): Promise<void> {
  await set(dbRef(database, `rooms/${roomId}/votes/${voterId}`), targetId)
}

export async function finishGame(roomId: string): Promise<void> {
  await update(dbRef(database, `rooms/${roomId}`), {
    state: 'finished'
  })
}

export async function resetGame(roomId: string): Promise<void> {
  const updates: Record<string, any> = {
    state: 'waiting',
    category: null,
    word: null,
    votes: {},
    voteProposals: {}, // Limpiar propuestas de votación
    countdownStartTime: null, // Limpiar timestamp de cuenta regresiva
    playerOrder: null, // Limpiar orden de jugadores
    playerWords: {}, // Limpiar palabras escritas
    currentPlayerIndex: null, // Limpiar índice actual
    currentTurnStartTime: null // Limpiar timer del turno
  }
  
  const room = await getRoom(roomId)
  if (room && room.players) {
    Object.keys(room.players).forEach((playerId) => {
      updates[`players/${playerId}/role`] = null
    })
  }
  
  await update(dbRef(database, `rooms/${roomId}`), updates)
}

export async function removePlayer(roomId: string, playerId: string): Promise<void> {
  await remove(dbRef(database, `rooms/${roomId}/players/${playerId}`))
}

export async function updatePlayerConnection(roomId: string, playerId: string, isConnected: boolean): Promise<void> {
  await update(dbRef(database, `rooms/${roomId}/players/${playerId}`), {
    isConnected
  })
}

