<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { usePlayerStore } from '../stores/player'
import { createRoom, joinRoom } from '../services/gameService'
import Button from '../components/ui/Button.vue'
import Card from '../components/ui/Card.vue'
import Input from '../components/ui/Input.vue'

const router = useRouter()
const playerStore = usePlayerStore()

const playerName = ref('')
const roomCode = ref('')
const isCreating = ref(false)
const isJoining = ref(false)
const error = ref('')

async function handleCreateRoom() {
  if (!playerName.value.trim()) {
    error.value = 'Por favor ingresa tu nombre'
    return
  }

  isCreating.value = true
  error.value = ''

  try {
    const { roomId, playerId } = await createRoom(playerName.value.trim())
    playerStore.setPlayer(playerId, playerName.value.trim())
    playerStore.setRoomId(roomId)
    router.push(`/room/${roomId}`)
  } catch (err) {
    error.value = 'Error al crear la sala. Intenta de nuevo.'
    console.error(err)
  } finally {
    isCreating.value = false
  }
}

function formatRoomCode(value: string): string {
  // Solo permitir números y máximo 4 dígitos
  const numbers = value.replace(/\D/g, '').slice(0, 4)
  return numbers
}

async function handleJoinRoom() {
  if (!playerName.value.trim()) {
    error.value = 'Por favor ingresa tu nombre'
    return
  }

  const code = roomCode.value.trim()
  if (!code) {
    error.value = 'Por favor ingresa el código de la sala'
    return
  }

  if (code.length !== 4) {
    error.value = 'El código debe tener 4 dígitos'
    return
  }

  isJoining.value = true
  error.value = ''

  try {
    const playerId = await joinRoom(roomCode.value.trim(), playerName.value.trim())
    playerStore.setPlayer(playerId, playerName.value.trim())
    playerStore.setRoomId(roomCode.value.trim())
    router.push(`/room/${roomCode.value.trim()}`)
  } catch (err) {
    error.value = 'Error al unirse a la sala. Verifica el código.'
    console.error(err)
  } finally {
    isJoining.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
    <Card class="w-full max-w-md">
      <h1 class="text-3xl font-bold text-center mb-8 text-gray-900">El Impostor</h1>
      
      <div class="space-y-6">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">
            Tu nombre
          </label>
          <Input
            v-model="playerName"
            placeholder="Ingresa tu nombre"
            @keyup.enter="handleCreateRoom"
          />
        </div>

        <div v-if="error" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {{ error }}
        </div>

        <div class="space-y-3">
          <Button
            :disabled="isCreating || isJoining"
            @click="handleCreateRoom"
            class="w-full"
            size="lg"
          >
            {{ isCreating ? 'Creando...' : 'Crear Sala' }}
          </Button>

          <div class="relative">
            <div class="absolute inset-0 flex items-center">
              <div class="w-full border-t border-gray-300"></div>
            </div>
            <div class="relative flex justify-center text-sm">
              <span class="px-2 bg-white text-gray-500">O</span>
            </div>
          </div>

          <div>
            <Input
              v-model="roomCode"
              placeholder="0000"
              maxlength="4"
              @input="roomCode = formatRoomCode(roomCode)"
              @keyup.enter="handleJoinRoom"
              class="text-center text-2xl font-mono tracking-widest"
            />
          </div>

          <Button
            variant="secondary"
            :disabled="isCreating || isJoining"
            @click="handleJoinRoom"
            class="w-full"
            size="lg"
          >
            {{ isJoining ? 'Uniéndose...' : 'Unirse a Sala' }}
          </Button>
        </div>
      </div>
    </Card>
  </div>
</template>

