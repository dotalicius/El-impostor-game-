<script setup lang="ts">
import { onMounted, onUnmounted, computed, watch, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useGameStore } from '../stores/game'
import { usePlayerStore } from '../stores/player'
import { proposeVote, respondToVoteProposal, submitPlayerWord } from '../services/gameService'
import { categories } from '../data/categories'
import Button from '../components/ui/Button.vue'
import Card from '../components/ui/Card.vue'
import Input from '../components/ui/Input.vue'

const route = useRoute()
const router = useRouter()
const gameStore = useGameStore()
const playerStore = usePlayerStore()

const roomId = route.params.roomId as string

const currentPlayer = computed(() => {
  return gameStore.getPlayer(playerStore.id || '')
})

const playerRole = computed(() => currentPlayer.value?.role)
const isInvestigator = computed(() => playerRole.value === 'investigator')
const isImpostor = computed(() => playerRole.value === 'impostor')

const category = computed(() => {
  if (!gameStore.category) return null
  return categories.find(c => c.id === gameStore.category)
})

const hasRespondedToProposal = computed(() => {
  if (!playerStore.id) return false
  return playerStore.id in gameStore.voteProposals
})

const myProposalResponse = computed(() => {
  if (!playerStore.id) return null
  return gameStore.voteProposals[playerStore.id] ?? null
})

const isMyTurn = computed(() => {
  return gameStore.currentPlayerToWrite === playerStore.id
})

const myWord = computed(() => {
  if (!playerStore.id) return ''
  return gameStore.playerWords[playerStore.id] || ''
})

const playerWordInput = ref('')
const isSubmittingWord = ref(false)

const orderedPlayers = computed(() => {
  return gameStore.playerOrder
    .map(playerId => gameStore.getPlayer(playerId))
    .filter((player): player is NonNullable<typeof player> => player !== undefined)
})

const timeRemaining = ref(15)
let turnTimer: number | null = null

function updateTimer() {
  if (gameStore.currentTurnStartTime && gameStore.currentPlayerIndex !== null) {
    const elapsed = (Date.now() - gameStore.currentTurnStartTime) / 1000
    const remaining = Math.max(0, Math.ceil(15 - elapsed))
    timeRemaining.value = remaining
    
    // Si se acabó el tiempo y el jugador actual no ha escrito nada, saltar automáticamente
    if (remaining <= 0 && !isSubmittingWord.value) {
      const currentPlayerId = gameStore.currentPlayerToWrite
      if (currentPlayerId && !gameStore.playerWords[currentPlayerId]) {
        // El tiempo se acabó, saltar automáticamente
        handleSkipTurn()
      }
    }
  } else {
    timeRemaining.value = 15
  }
}

async function handleSkipTurn() {
  if (isSubmittingWord.value) return
  
  try {
    const { skipPlayerTurn } = await import('../services/gameService')
    await skipPlayerTurn(roomId)
  } catch (err) {
    console.error('Error al saltar turno:', err)
  }
}

onMounted(() => {
  gameStore.subscribe(roomId)
  
  watch(() => gameStore.gameState, (newState) => {
    if (newState === 'voting') {
      router.push(`/vote/${roomId}`)
    }
  })
  
  // Observar cambios en el turno para actualizar el timer
  watch(() => [gameStore.currentTurnStartTime, gameStore.currentPlayerIndex], () => {
    updateTimer()
    if (turnTimer) {
      clearInterval(turnTimer)
    }
    turnTimer = window.setInterval(() => {
      updateTimer()
    }, 100) // Actualizar cada 100ms para mayor precisión
  }, { immediate: true })
})

onUnmounted(() => {
  if (turnTimer) {
    clearInterval(turnTimer)
  }
  gameStore.unsubscribeFromRoom()
})

async function handleProposeVote() {
  if (!playerStore.id) return
  await proposeVote(roomId, playerStore.id)
}

async function handleRespondToProposal(accepts: boolean) {
  if (!playerStore.id) return
  await respondToVoteProposal(roomId, playerStore.id, accepts)
}

async function handleSubmitWord() {
  if (!playerStore.id || !playerWordInput.value.trim() || isSubmittingWord.value) return
  
  isSubmittingWord.value = true
  try {
    await submitPlayerWord(roomId, playerStore.id, playerWordInput.value.trim())
    playerWordInput.value = ''
  } catch (err) {
    console.error('Error al enviar palabra:', err)
  } finally {
    isSubmittingWord.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
    <div class="max-w-3xl mx-auto">
      <Card class="mb-6">
        <div class="text-center mb-6">
          <h1 class="text-3xl font-bold text-gray-900 mb-2">El Impostor</h1>
          <div class="text-lg text-gray-600">
            Categoría: <span class="font-semibold">{{ category?.name }}</span>
          </div>
        </div>

        <div v-if="isInvestigator" class="text-center mb-8">
          <div class="inline-block px-6 py-3 bg-green-100 text-green-800 rounded-lg font-semibold mb-4">
            Eres un Investigador
          </div>
          <Card class="bg-blue-50 border-2 border-blue-300">
            <div class="text-sm text-gray-600 mb-2">La palabra es:</div>
            <div class="text-4xl font-bold text-blue-900">{{ gameStore.word }}</div>
          </Card>
          <p class="mt-4 text-gray-600">
            Tu objetivo es descubrir quién es el impostor mediante preguntas y discusión.
          </p>
        </div>

        <div v-else-if="isImpostor" class="text-center mb-8">
          <div class="inline-block px-6 py-3 bg-red-100 text-red-800 rounded-lg font-semibold mb-4">
            Eres el Impostor
          </div>
          <Card class="bg-red-50 border-2 border-red-300">
            <div class="text-sm text-gray-600 mb-2">No puedes ver la palabra</div>
            <div class="text-2xl font-bold text-red-900">???</div>
          </Card>
          <p class="mt-4 text-gray-600">
            Tu objetivo es pasar desapercibido y hacer que los investigadores voten por alguien más.
          </p>
        </div>

        <!-- Sección de escritura de palabras -->
        <div v-if="!gameStore.allPlayersHaveWritten" class="mt-8 pt-6 border-t border-gray-200">
          <div class="mb-6">
            <h2 class="text-lg font-semibold text-gray-900 mb-4">Orden de escritura:</h2>
            <div class="space-y-2">
              <div
                v-for="(player, index) in orderedPlayers"
                :key="player.id"
                class="flex items-center justify-between p-3 rounded-lg"
                :class="{
                  'bg-blue-100 border-2 border-blue-400': gameStore.currentPlayerIndex === index,
                  'bg-green-50 border border-green-200': gameStore.playerWords[player.id],
                  'bg-gray-50 border border-gray-200': !gameStore.playerWords[player.id] && gameStore.currentPlayerIndex !== index
                }"
              >
                <div class="flex items-center gap-3">
                  <span class="text-sm font-semibold text-gray-500 w-6">{{ index + 1 }}.</span>
                  <span class="text-gray-900 font-medium">{{ player.name }}</span>
                  <span
                    v-if="gameStore.currentPlayerIndex === index"
                    class="text-xs px-2 py-1 bg-blue-500 text-white rounded font-semibold"
                  >
                    Escribiendo...
                  </span>
                  <span
                    v-else-if="gameStore.playerWords[player.id]"
                    class="text-xs px-2 py-1 bg-green-500 text-white rounded"
                  >
                    ✓ Completado
                  </span>
                </div>
                <div v-if="gameStore.playerWords[player.id]" class="text-sm font-semibold text-gray-700">
                  "{{ gameStore.playerWords[player.id] }}"
                </div>
              </div>
            </div>
          </div>

          <!-- Input para escribir palabra (solo para el jugador actual) -->
          <div v-if="isMyTurn" class="mb-6">
            <Card class="bg-blue-50 border-2 border-blue-300">
              <div class="mb-4">
                <div class="flex items-center justify-between mb-3">
                  <label class="block text-sm font-medium text-gray-700">
                    Escribe una palabra relacionada con la categoría:
                  </label>
                  <div 
                    class="px-3 py-1 rounded-lg font-bold text-lg"
                    :class="{
                      'bg-red-100 text-red-700': timeRemaining <= 5,
                      'bg-yellow-100 text-yellow-700': timeRemaining > 5 && timeRemaining <= 10,
                      'bg-green-100 text-green-700': timeRemaining > 10
                    }"
                  >
                    {{ timeRemaining }}s
                  </div>
                </div>
                <Input
                  v-model="playerWordInput"
                  placeholder="Escribe tu palabra aquí..."
                  @keyup.enter="handleSubmitWord"
                  :disabled="isSubmittingWord || timeRemaining <= 0"
                />
                <p class="text-xs text-gray-500 mt-2">
                  Escribe una palabra que haga referencia a la palabra secreta
                </p>
                <p v-if="timeRemaining <= 5" class="text-xs text-red-600 mt-1 font-semibold">
                  ⏰ ¡Se acaba el tiempo!
                </p>
              </div>
              <Button
                @click="handleSubmitWord"
                :disabled="!playerWordInput.trim() || isSubmittingWord || timeRemaining <= 0"
                class="w-full"
                size="lg"
              >
                {{ isSubmittingWord ? 'Enviando...' : 'Enviar Palabra' }}
              </Button>
            </Card>
          </div>

          <!-- Mensaje para jugadores que no es su turno -->
          <div v-else-if="gameStore.currentPlayerIndex !== null" class="text-center mb-6">
            <Card class="bg-gray-50">
              <p class="text-gray-600 mb-2">
                <span v-if="gameStore.playerWords[playerStore.id || '']">
                  Ya escribiste tu palabra: <strong>"{{ myWord }}"</strong>
                </span>
                <span v-else>
                  Esperando tu turno para escribir...
                </span>
              </p>
              <p v-if="gameStore.currentPlayerToWrite" class="text-sm text-gray-500">
                {{ gameStore.getPlayer(gameStore.currentPlayerToWrite)?.name }} está escribiendo...
                <span v-if="timeRemaining > 0" class="font-semibold">({{ timeRemaining }}s restantes)</span>
              </p>
            </Card>
          </div>
        </div>

        <!-- Sección de propuesta de votación (solo cuando todos han escrito) -->
        <div v-else class="mt-8 pt-6 border-t border-gray-200">
          <div class="mb-4">
            <h2 class="text-lg font-semibold text-gray-900 mb-3">Palabras escritas:</h2>
            <div class="space-y-2">
              <div
                v-for="player in orderedPlayers"
                :key="player.id"
                class="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <span class="text-gray-900 font-medium">{{ player.name }}:</span>
                <span class="text-gray-700 font-semibold">"{{ gameStore.playerWords[player.id] }}"</span>
              </div>
            </div>
          </div>

          <div v-if="!gameStore.hasVoteProposal" class="space-y-3">
            <Button
              @click="handleProposeVote"
              class="w-full"
              size="lg"
            >
              Proponer Ir a Votación
            </Button>
            <p class="text-sm text-gray-600 text-center">
              Se requiere que la mayoría de jugadores esté de acuerdo para iniciar la votación
            </p>
          </div>

          <div v-else class="space-y-3">
            <Card 
              :class="{
                'bg-red-50 border-2 border-red-300': gameStore.voteProposalStats.rejected >= gameStore.voteProposalStats.majority,
                'bg-yellow-50 border-2 border-yellow-300': gameStore.voteProposalStats.pending === 0 && gameStore.voteProposalStats.accepted === gameStore.voteProposalStats.rejected,
                'bg-blue-50 border-2 border-blue-300': gameStore.voteProposalStats.rejected < gameStore.voteProposalStats.majority && !(gameStore.voteProposalStats.pending === 0 && gameStore.voteProposalStats.accepted === gameStore.voteProposalStats.rejected)
              }"
            >
              <div class="text-center mb-4">
                <h3 class="font-semibold text-gray-900 mb-2">Propuesta de Votación</h3>
                <div class="text-sm text-gray-600">
                  <div>Aceptan: {{ gameStore.voteProposalStats.accepted }} / {{ gameStore.voteProposalStats.total }}</div>
                  <div>Rechazan: {{ gameStore.voteProposalStats.rejected }} / {{ gameStore.voteProposalStats.total }}</div>
                  <div v-if="gameStore.voteProposalStats.pending > 0">
                    Pendientes: {{ gameStore.voteProposalStats.pending }}
                  </div>
                  <div>Se necesitan: {{ gameStore.voteProposalStats.majority }} para continuar</div>
                  <div 
                    v-if="gameStore.voteProposalStats.rejected >= gameStore.voteProposalStats.majority"
                    class="mt-2 text-red-600 font-semibold"
                  >
                    La propuesta fue rechazada
                  </div>
                  <div 
                    v-else-if="gameStore.voteProposalStats.pending === 0 && gameStore.voteProposalStats.accepted === gameStore.voteProposalStats.rejected"
                    class="mt-2 text-yellow-600 font-semibold"
                  >
                    Empate - La propuesta fue rechazada
                  </div>
                </div>
              </div>
            </Card>

            <div v-if="!hasRespondedToProposal" class="flex gap-3">
              <Button
                @click="handleRespondToProposal(true)"
                class="flex-1"
                size="lg"
              >
                ✓ Aceptar
              </Button>
              <Button
                @click="handleRespondToProposal(false)"
                class="flex-1"
                size="lg"
                variant="secondary"
              >
                ✗ Rechazar
              </Button>
            </div>

            <div v-else class="text-center">
              <div
                v-if="myProposalResponse"
                class="inline-block px-4 py-2 bg-green-100 text-green-800 rounded-lg font-semibold mb-2"
              >
                Has aceptado la propuesta
              </div>
              <div
                v-else
                class="inline-block px-4 py-2 bg-red-100 text-red-800 rounded-lg font-semibold mb-2"
              >
                Has rechazado la propuesta
              </div>
              <p class="text-sm text-gray-600">
                Esperando respuesta de los demás jugadores...
              </p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  </div>
</template>

