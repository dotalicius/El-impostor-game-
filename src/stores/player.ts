import { ref } from 'vue'
import { defineStore } from 'pinia'

export const usePlayerStore = defineStore('player', () => {
  const id = ref<string | null>(null)
  const name = ref<string>('')
  const roomId = ref<string | null>(null)

  function setPlayer(playerId: string, playerName: string) {
    id.value = playerId
    name.value = playerName
  }

  function setRoomId(newRoomId: string | null) {
    roomId.value = newRoomId
  }

  function reset() {
    id.value = null
    name.value = ''
    roomId.value = null
  }

  return {
    id,
    name,
    roomId,
    setPlayer,
    setRoomId,
    reset
  }
})

