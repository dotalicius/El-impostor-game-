import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import type { Room, Player, GameState } from '../types/game'
import { subscribeToRoom, getRoom } from '../services/gameService'

export const useGameStore = defineStore('game', () => {
  const currentRoom = ref<Room | null>(null)
  const unsubscribe = ref<(() => void) | null>(null)

  const players = computed(() => {
    if (!currentRoom.value?.players) return []
    return Object.values(currentRoom.value.players)
  })
  const roomId = computed(() => currentRoom.value?.id || null)
  const gameState = computed(() => currentRoom.value?.state || 'waiting')
  const category = computed(() => currentRoom.value?.category || null)
  const word = computed(() => currentRoom.value?.word || null)
  const votes = computed(() => currentRoom.value?.votes || {})
  const hostId = computed(() => currentRoom.value?.hostId || '')
  const voteProposals = computed(() => currentRoom.value?.voteProposals || {})
  const countdownStartTime = computed(() => currentRoom.value?.countdownStartTime || null)
  const playerOrder = computed(() => currentRoom.value?.playerOrder || [])
  const playerWords = computed(() => currentRoom.value?.playerWords || {})
  const currentPlayerIndex = computed(() => currentRoom.value?.currentPlayerIndex ?? null)
  const currentTurnStartTime = computed(() => currentRoom.value?.currentTurnStartTime || null)

  const isHost = computed(() => (playerId: string) => playerId === hostId.value)
  
  const currentPlayerToWrite = computed(() => {
    if (currentPlayerIndex.value === null || currentPlayerIndex.value === undefined) return null
    if (currentPlayerIndex.value >= playerOrder.value.length) return null
    return playerOrder.value[currentPlayerIndex.value]
  })
  
  const allPlayersHaveWritten = computed(() => {
    if (playerOrder.value.length === 0) return false
    return playerOrder.value.every(playerId => playerWords.value[playerId] !== undefined && playerWords.value[playerId] !== '')
  })
  
  const hasVoteProposal = computed(() => {
    return Object.keys(voteProposals.value).length > 0
  })
  
  const voteProposalStats = computed(() => {
    const proposals = voteProposals.value
    const totalPlayers = players.value.length
    const acceptedCount = Object.values(proposals).filter(v => v === true).length
    const rejectedCount = Object.values(proposals).filter(v => v === false).length
    const pendingCount = totalPlayers - acceptedCount - rejectedCount
    const majority = Math.ceil(totalPlayers / 2)
    
    return {
      total: totalPlayers,
      accepted: acceptedCount,
      rejected: rejectedCount,
      pending: pendingCount,
      majority,
      hasMajority: acceptedCount >= majority
    }
  })

  function setRoom(room: Room | null) {
    currentRoom.value = room
  }

  async function loadRoom(roomId: string) {
    const room = await getRoom(roomId)
    setRoom(room)
    return room
  }

  function subscribe(roomId: string) {
    if (unsubscribe.value) {
      unsubscribe.value()
    }
    
    unsubscribe.value = subscribeToRoom(roomId, (room) => {
      setRoom(room)
    })
  }

  function unsubscribeFromRoom() {
    if (unsubscribe.value) {
      unsubscribe.value()
      unsubscribe.value = null
    }
    setRoom(null)
  }

  function getPlayer(playerId: string): Player | undefined {
    return players.value.find(p => p.id === playerId)
  }

  function getVoteCounts(): Record<string, number> {
    const counts: Record<string, number> = {}
    Object.values(votes.value).forEach((targetId) => {
      counts[targetId] = (counts[targetId] || 0) + 1
    })
    return counts
  }

  function getMostVotedPlayer(): string | null {
    const counts = getVoteCounts()
    const maxVotes = Math.max(...Object.values(counts), 0)
    if (maxVotes === 0) return null
    
    return Object.keys(counts).find(playerId => counts[playerId] === maxVotes) || null
  }

  return {
    currentRoom,
    players,
    roomId,
    gameState,
    category,
    word,
    votes,
    hostId,
    voteProposals,
    countdownStartTime,
    playerOrder,
    playerWords,
    currentPlayerIndex,
    currentTurnStartTime,
    currentPlayerToWrite,
    allPlayersHaveWritten,
    isHost,
    hasVoteProposal,
    voteProposalStats,
    setRoom,
    loadRoom,
    subscribe,
    unsubscribeFromRoom,
    getPlayer,
    getVoteCounts,
    getMostVotedPlayer
  }
})

