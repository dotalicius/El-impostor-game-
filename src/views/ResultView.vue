<script setup lang="ts">
import { onMounted, onUnmounted, computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useGameStore } from '../stores/game'
import { usePlayerStore } from '../stores/player'
import { resetGame } from '../services/gameService'
import { categories } from '../data/categories'
import Button from '../components/ui/Button.vue'
import Card from '../components/ui/Card.vue'
import Avatar from '../components/ui/Avatar.vue'

const route = useRoute()
const router = useRouter()
const gameStore = useGameStore()
const playerStore = usePlayerStore()

const roomId = route.params.roomId as string
const isHost = computed(() => gameStore.isHost(playerStore.id || ''))
const isRestarting = ref(false)

const impostor = computed(() => {
  return gameStore.players.find(p => p.role === 'impostor')
})

const mostVoted = computed(() => {
  const playerId = gameStore.getMostVotedPlayer()
  return playerId ? gameStore.getPlayer(playerId) : null
})

const investigatorsWon = computed(() => {
  return mostVoted.value?.id === impostor.value?.id
})

const category = computed(() => {
  if (!gameStore.category) return null
  return categories.find(c => c.id === gameStore.category)
})

const voteCounts = computed(() => gameStore.getVoteCounts())

onMounted(() => {
  gameStore.subscribe(roomId)
  
  // Redirigir automáticamente cuando el juego se reinicia
  watch(() => gameStore.gameState, (newState) => {
    if (newState === 'waiting') {
      router.push(`/room/${roomId}`)
    }
  })
})

onUnmounted(() => {
  gameStore.unsubscribeFromRoom()
})

async function handleRestart() {
  if (!isHost.value || isRestarting.value) return
  
  isRestarting.value = true
  try {
    await resetGame(roomId)
    // La redirección se hará automáticamente cuando el estado cambie a 'waiting'
  } catch (err) {
    console.error('Error al reiniciar el juego:', err)
    isRestarting.value = false
  }
}

function goToRoom() {
  router.push(`/room/${roomId}`)
}

function goHome() {
  router.push('/')
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
    <div class="max-w-3xl mx-auto">
      <Card>
        <h1 class="text-3xl font-bold text-center mb-6 text-gray-900">Resultados</h1>

        <div class="mb-8">
          <div class="text-center mb-4">
            <div class="text-lg text-gray-600 mb-2">
              Categoría: <span class="font-semibold">{{ category?.name }}</span>
            </div>
            <div class="text-lg text-gray-600">
              Palabra: <span class="font-semibold">{{ gameStore.word }}</span>
            </div>
          </div>

          <div class="text-center mb-6">
            <div
              v-if="investigatorsWon"
              class="inline-block px-6 py-3 bg-green-100 text-green-800 rounded-lg font-semibold text-xl"
            >
              Los Investigadores Ganaron
            </div>
            <div
              v-else
              class="inline-block px-6 py-3 bg-red-100 text-red-800 rounded-lg font-semibold text-xl"
            >
              El Impostor Ganó
            </div>
          </div>

          <div class="space-y-4 mb-6">
            <Card class="bg-red-50 border-2 border-red-300">
              <div class="text-center">
                <div class="text-sm text-gray-600 mb-2">El impostor era:</div>
                <div class="flex items-center justify-center gap-3">
                  <Avatar :name="impostor?.name || ''" size="lg" />
                  <div class="text-2xl font-bold text-red-900">{{ impostor?.name }}</div>
                </div>
              </div>
            </Card>

            <Card class="bg-blue-50 border-2 border-blue-300">
              <div class="text-center">
                <div class="text-sm text-gray-600 mb-2">Más votado:</div>
                <div class="flex items-center justify-center gap-3">
                  <Avatar :name="mostVoted?.name || ''" size="lg" />
                  <div class="text-2xl font-bold text-blue-900">{{ mostVoted?.name }}</div>
                </div>
                <div class="text-sm text-gray-600 mt-2">
                  Recibió {{ voteCounts[mostVoted?.id || ''] || 0 }} voto(s)
                </div>
              </div>
            </Card>
          </div>
        </div>

        <div class="mb-6">
          <h2 class="text-lg font-semibold text-gray-900 mb-3">Resumen de votos:</h2>
          <div class="space-y-2">
            <div
              v-for="player in gameStore.players"
              :key="player.id"
              class="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
            >
              <div class="flex items-center gap-3">
                <Avatar :name="player.name" />
                <div>
                  <div class="font-medium text-gray-900">{{ player.name }}</div>
                  <div class="text-xs text-gray-600">
                    {{ player.role === 'impostor' ? 'Impostor' : 'Investigador' }}
                  </div>
                </div>
              </div>
              <div class="text-right">
                <div class="text-sm font-semibold text-gray-900">
                  {{ voteCounts[player.id] || 0 }} voto(s)
                </div>
                <div
                  v-if="gameStore.votes[player.id]"
                  class="text-xs text-gray-600"
                >
                  Votó por: {{ gameStore.getPlayer(gameStore.votes[player.id])?.name }}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="flex gap-3">
          <Button
            v-if="isHost"
            @click="handleRestart"
            :disabled="isRestarting"
            class="flex-1"
            size="lg"
          >
            {{ isRestarting ? 'Reiniciando...' : 'Reiniciar Partida' }}
          </Button>
          <Button
            variant="secondary"
            @click="goToRoom"
            class="flex-1"
            size="lg"
          >
            Nueva Ronda
          </Button>
          <Button
            @click="goHome"
            class="flex-1"
            size="lg"
          >
            Volver al Inicio
          </Button>
        </div>
      </Card>
    </div>
  </div>
</template>

