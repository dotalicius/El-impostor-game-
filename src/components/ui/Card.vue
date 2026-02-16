<script setup lang="ts">
interface Props {
  padding?: 'none' | 'sm' | 'md' | 'lg'
}

withDefaults(defineProps<Props>(), {
  padding: 'md'
})
</script>

<template>
  <div
    :class="[
      'bg-white rounded-lg shadow-md border border-gray-200',
      {
        'p-0': padding === 'none',
        'p-4': padding === 'sm',
        'p-6': padding === 'md',
        'p-8': padding === 'lg'
      }
    ]"
  >
    <slot />
  </div>
</template>

