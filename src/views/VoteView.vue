<script setup lang="ts">
import { onMounted, onUnmounted, computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useGameStore } from '../stores/game'
import { usePlayerStore } from '../stores/player'
import { submitVote, finishGame } from '../services/gameService'
import Button from '../components/ui/Button.vue'
import Card from '../components/ui/Card.vue'
import Avatar from '../components/ui/Avatar.vue'

const route = useRoute()
const router = useRouter()
const gameStore = useGameStore()
const playerStore = usePlayerStore()

const roomId = route.params.roomId as string
const selectedPlayer = ref<string | null>(null)
const hasVoted = ref(false)

const currentPlayer = computed(() => {
  return gameStore.getPlayer(playerStore.id || '')
})

const otherPlayers = computed(() => {
  return gameStore.players.filter(p => p.id !== playerStore.id)
})

const voteCounts = computed(() => gameStore.getVoteCounts())
const allVoted = computed(() => {
  return gameStore.players.every(player => 
    gameStore.votes[player.id] !== undefined
  )
})

onMounted(() => {
  gameStore.subscribe(roomId)
  
  if (gameStore.votes[playerStore.id || '']) {
    hasVoted.value = true
    selectedPlayer.value = gameStore.votes[playerStore.id || '']
  }

  watch(allVoted, (voted) => {
    if (voted && gameStore.gameState === 'voting') {
      setTimeout(() => {
        finishGame(roomId).then(() => {
          router.push(`/result/${roomId}`)
        })
      }, 2000)
    }
  })
})

onUnmounted(() => {
  gameStore.unsubscribeFromRoom()
})

async function handleVote() {
  if (!selectedPlayer.value || hasVoted.value) return

  try {
    await submitVote(roomId, playerStore.id || '', selectedPlayer.value)
    hasVoted.value = true
  } catch (err) {
    console.error('Error al votar:', err)
  }
}

function selectPlayer(playerId: string) {
  if (hasVoted.value) return
  selectedPlayer.value = playerId
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
    <div class="max-w-3xl mx-auto">
      <Card>
        <h1 class="text-3xl font-bold text-center mb-6 text-gray-900">Votación</h1>

        <div v-if="!hasVoted" class="mb-6">
          <p class="text-center text-gray-600 mb-4">
            Selecciona al jugador que crees que es el impostor:
          </p>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
            <button
              v-for="player in otherPlayers"
              :key="player.id"
              @click="selectPlayer(player.id)"
              :class="[
                'p-4 rounded-lg border-2 transition-all text-left',
                selectedPlayer === player.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              ]"
            >
              <div class="flex items-center gap-3">
                <Avatar :name="player.name" />
                <span class="font-medium text-gray-900">{{ player.name }}</span>
              </div>
            </button>
          </div>

          <Button
            :disabled="!selectedPlayer"
            @click="handleVote"
            class="w-full"
            size="lg"
          >
            Confirmar Voto
          </Button>
        </div>

        <div v-else class="mb-6">
          <div class="text-center mb-4">
            <div class="inline-block px-4 py-2 bg-green-100 text-green-800 rounded-lg font-semibold">
              Voto registrado
            </div>
          </div>
          <p class="text-center text-gray-600">
            Esperando a que todos los jugadores voten...
          </p>
        </div>

        <div class="mt-8 pt-6 border-t border-gray-200">
          <h2 class="text-lg font-semibold text-gray-900 mb-3">Votos actuales:</h2>
          <div class="space-y-2">
            <div
              v-for="player in gameStore.players"
              :key="player.id"
              class="flex items-center justify-between p-2 bg-gray-50 rounded"
            >
              <div class="flex items-center gap-2">
                <Avatar :name="player.name" size="sm" />
                <span class="text-gray-900">{{ player.name }}</span>
              </div>
              <div class="flex items-center gap-2">
                <span
                  v-if="gameStore.votes[player.id]"
                  class="text-sm text-gray-600"
                >
                  Votó por: {{ gameStore.getPlayer(gameStore.votes[player.id])?.name }}
                </span>
                <span v-else class="text-sm text-gray-400">Pendiente</span>
              </div>
            </div>
          </div>

          <div v-if="allVoted" class="mt-4 text-center">
            <p class="text-lg font-semibold text-gray-900">
              Todos han votado. Calculando resultados...
            </p>
          </div>
        </div>
      </Card>
    </div>
  </div>
</template>

