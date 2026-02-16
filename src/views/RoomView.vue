<script setup lang="ts">
import { onMounted, onUnmounted, computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useGameStore } from '../stores/game'
import { usePlayerStore } from '../stores/player'
import { startCountdown } from '../services/gameService'
import { getRandomCategory, getRandomWord } from '../data/categories'
import Button from '../components/ui/Button.vue'
import Card from '../components/ui/Card.vue'
import Avatar from '../components/ui/Avatar.vue'

const route = useRoute()
const router = useRouter()
const gameStore = useGameStore()
const playerStore = usePlayerStore()

const roomId = route.params.roomId as string
const isStarting = ref(false)

const canStart = computed(() => {
  return gameStore.players.length >= 3 && 
         gameStore.isHost(playerStore.id || '') &&
         gameStore.gameState === 'waiting'
})

onMounted(() => {
  playerStore.setRoomId(roomId)
  gameStore.subscribe(roomId)
  
  // Redirigir automáticamente cuando el juego inicia o cuando comienza la cuenta regresiva
  watch(() => gameStore.gameState, (newState) => {
    if (newState === 'countdown') {
      router.push(`/countdown/${roomId}`)
    } else if (newState === 'playing') {
      router.push(`/game/${roomId}`)
    }
  })
})

onUnmounted(() => {
  gameStore.unsubscribeFromRoom()
})

async function handleStartGame() {
  if (!canStart.value) return

  isStarting.value = true

  try {
    // Iniciar cuenta regresiva en Firebase para que todos los jugadores sean redirigidos
    await startCountdown(roomId)
    router.push(`/countdown/${roomId}`)
  } catch (err) {
    console.error('Error al iniciar el juego:', err)
  } finally {
    isStarting.value = false
  }
}

function copyRoomCode() {
  navigator.clipboard.writeText(roomId)
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
    <div class="max-w-2xl mx-auto">
      <Card class="mb-6">
        <div class="flex items-center justify-between mb-4">
          <h1 class="text-2xl font-bold text-gray-900">Sala de Espera</h1>
          <div class="flex items-center gap-2">
            <span class="text-sm text-gray-600">Código:</span>
            <code class="px-4 py-2 bg-gray-100 rounded-lg font-mono text-2xl font-bold tracking-widest">{{ roomId }}</code>
            <Button variant="ghost" size="sm" @click="copyRoomCode">
              Copiar
            </Button>
          </div>
        </div>

        <div class="text-sm text-gray-600 mb-6">
          Esperando jugadores... (Mínimo 3)
        </div>

        <div class="space-y-3 mb-6">
          <div
            v-for="player in gameStore.players"
            :key="player.id"
            class="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
          >
            <div class="flex items-center gap-3">
              <Avatar
                :name="player.name"
                :is-host="gameStore.isHost(player.id)"
              />
              <div>
                <div class="font-medium text-gray-900">{{ player.name }}</div>
                <div v-if="gameStore.isHost(player.id)" class="text-xs text-yellow-600 font-medium">
                  Host
                </div>
              </div>
            </div>
            <div
              v-if="!player.isConnected"
              class="text-xs text-red-600"
            >
              Desconectado
            </div>
          </div>
        </div>

        <div class="flex gap-3">
          <Button
            v-if="canStart"
            :disabled="isStarting"
            @click="handleStartGame"
            class="flex-1"
            size="lg"
          >
            {{ isStarting ? 'Iniciando...' : 'Iniciar Juego' }}
          </Button>
          <div
            v-else
            class="flex-1 px-4 py-2 bg-gray-200 text-gray-500 rounded-lg text-center"
          >
            {{ gameStore.players.length < 3 
              ? `Esperando más jugadores (${gameStore.players.length}/3)` 
              : 'Solo el host puede iniciar' }}
          </div>
        </div>
      </Card>
    </div>
  </div>
</template>

