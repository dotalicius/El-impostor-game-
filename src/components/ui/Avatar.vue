<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  name: string
  size?: 'sm' | 'md' | 'lg'
  isHost?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  size: 'md',
  isHost: false
})

const initials = computed(() => {
  const parts = props.name.trim().split(' ')
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  return props.name.substring(0, 2).toUpperCase()
})

const colors = [
  'bg-blue-500',
  'bg-green-500',
  'bg-purple-500',
  'bg-pink-500',
  'bg-yellow-500',
  'bg-indigo-500',
  'bg-red-500',
  'bg-teal-500'
]

const colorIndex = computed(() => {
  let hash = 0
  for (let i = 0; i < props.name.length; i++) {
    hash = props.name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return Math.abs(hash) % colors.length
})
</script>

<template>
  <div
    :class="[
      'rounded-full flex items-center justify-center text-white font-semibold relative',
      colors[colorIndex],
      {
        'w-8 h-8 text-xs': size === 'sm',
        'w-12 h-12 text-sm': size === 'md',
        'w-16 h-16 text-base': size === 'lg'
      }
    ]"
  >
    {{ initials }}
    <span
      v-if="isHost"
      class="absolute -bottom-1 -right-1 w-4 h-4 bg-yellow-400 rounded-full border-2 border-white"
      title="Host"
    />
  </div>
</template>

