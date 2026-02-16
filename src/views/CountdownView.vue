<script setup lang="ts">
import { onMounted, onUnmounted, ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useGameStore } from '../stores/game'
import { usePlayerStore } from '../stores/player'
import { startGame } from '../services/gameService'
import { getRandomCategory, getRandomWord } from '../data/categories'
import Card from '../components/ui/Card.vue'

const route = useRoute()
const router = useRouter()
const gameStore = useGameStore()
const playerStore = usePlayerStore()

const roomId = route.params.roomId as string
const countdown = ref(5)
const isHost = computed(() => gameStore.isHost(playerStore.id || ''))
const hasStarted = ref(false)

let countdownInterval: number | null = null
let localStartTime: number | null = null

function updateCountdown() {
  // Usar timestamp de Firebase si está disponible, sino usar timestamp local
  const startTime = gameStore.countdownStartTime || localStartTime
  
  if (startTime) {
    const elapsed = (Date.now() - startTime) / 1000
    const remaining = Math.max(0, Math.ceil(5 - elapsed))
    countdown.value = remaining
    
    if (remaining <= 0 && !hasStarted.value) {
      hasStarted.value = true
      
      if (countdownInterval) {
        clearInterval(countdownInterval)
        countdownInterval = null
      }
      
      // Solo el host inicia el juego
      if (isHost.value) {
        console.log('Iniciando juego desde countdown...')
        startGameWithRoles()
      } else {
        console.log('Esperando que el host inicie el juego...')
      }
    }
  } else if (!localStartTime) {
    // Si no hay timestamp, usar uno local como fallback
    localStartTime = Date.now()
  }
}

onMounted(() => {
  gameStore.subscribe(roomId)
  
  // Redirigir automáticamente cuando el juego inicia
  watch(() => gameStore.gameState, (newState) => {
    if (newState === 'playing') {
      router.push(`/game/${roomId}`)
    }
  })
  
  // Observar cambios en countdownStartTime
  watch(() => gameStore.countdownStartTime, (newTime) => {
    if (newTime && !localStartTime) {
      localStartTime = newTime
    }
  })
  
  // Actualizar cuenta regresiva basada en el timestamp de Firebase
  updateCountdown()
  countdownInterval = window.setInterval(() => {
    updateCountdown()
  }, 100) // Actualizar cada 100ms para mayor precisión
})

onUnmounted(() => {
  if (countdownInterval) {
    clearInterval(countdownInterval)
  }
  gameStore.unsubscribeFromRoom()
})

async function startGameWithRoles() {
  try {
    console.log('Preparando roles...', gameStore.players.length, 'jugadores')
    
    if (gameStore.players.length === 0) {
      console.error('No hay jugadores en la sala')
      return
    }
    
    const category = getRandomCategory()
    const word = getRandomWord(category)
    
    const roles: Record<string, 'investigator' | 'impostor'> = {}
    const impostorIndex = Math.floor(Math.random() * gameStore.players.length)
    
    gameStore.players.forEach((player, index) => {
      roles[player.id] = index === impostorIndex ? 'impostor' : 'investigator'
    })

    console.log('Iniciando juego con roles:', roles)
    await startGame(roomId, category.id, word, roles)
    console.log('Juego iniciado exitosamente')
    // La redirección se hará automáticamente cuando el estado cambie a 'playing'
  } catch (err) {
    console.error('Error al iniciar el juego:', err)
    hasStarted.value = false // Permitir reintentar
    router.push(`/room/${roomId}`)
  }
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
    <Card class="w-full max-w-md text-center">
      <div class="py-12">
        <h1 class="text-4xl font-bold text-gray-900 mb-8">¡El juego está por comenzar!</h1>
        
        <div class="mb-8">
          <div 
            v-if="countdown > 0"
            class="text-9xl font-bold text-blue-600 transition-all duration-300"
            :class="{
              'scale-110': countdown <= 3 && countdown > 0,
              'animate-pulse': countdown <= 2
            }"
          >
            {{ countdown }}
          </div>
          <div 
            v-else
            class="text-6xl font-bold text-green-600 animate-pulse"
          >
            ¡Iniciando!
          </div>
        </div>
        
        <p class="text-lg text-gray-600 mb-4">
          Preparando los roles...
        </p>
        
        <div class="mt-8">
          <div class="flex justify-center gap-2">
            <div
              v-for="player in gameStore.players"
              :key="player.id"
              class="w-12 h-12 rounded-full bg-blue-200 flex items-center justify-center text-sm font-semibold text-blue-900"
            >
              {{ player.name.charAt(0).toUpperCase() }}
            </div>
          </div>
          <p class="text-sm text-gray-500 mt-4">
            {{ gameStore.players.length }} jugadores
          </p>
        </div>
      </div>
    </Card>
  </div>
</template>

