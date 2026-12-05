<template>
  <div class="lk-countdown" role="timer" aria-live="off">
    <!-- eslint-disable-next-line vue/no-v-html -->
    <div v-if="showMessage" class="lk-countdown__message" v-html="messageText"></div>
    <span v-else :key="seconds" class="lk-countdown__number">{{ seconds }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * LK countdown: one big number in the event accent in a hard-shadow box, then the admin's TAKEPIC message
 * (same timing as the upstream CountdownTimer: starts on mount, message during the last messageDuration seconds).
 */
const { duration, messageDuration = 0.5, messageText = '' } = defineProps<{ duration: number; messageDuration?: number; messageText?: string }>()

const remaining = ref(duration)
const seconds = computed(() => Math.max(1, Math.ceil(remaining.value)))
const showMessage = computed(() => !!messageText && remaining.value <= messageDuration)

let timer = 0
onMounted(() => {
  const end = performance.now() + duration * 1000
  timer = window.setInterval(() => {
    remaining.value = Math.max(0, (end - performance.now()) / 1000)
    if (remaining.value <= 0) clearInterval(timer)
  }, 50)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<style scoped lang="scss">
@use '@/css/lkbooth.scss' as lk;

.lk-countdown {
  display: grid;
  place-items: center;
  width: lk.fl(360px);
  height: lk.fl(360px);
  border: 4px solid lk.$lk-ink;
  background: lk.$lk-paper;
  box-shadow: lk.$lk-shadow-lg;
  color: lk.$lk-accent;
  overflow: hidden;
}
.lk-countdown__number {
  font: 900 lk.fl(300px)/1 lk.$lk-serif;
  // keeps light accents readable on white
  -webkit-text-stroke: 3px lk.$lk-ink;
  paint-order: stroke fill;
  animation: lk-tick 320ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.lk-countdown__message {
  padding: lk.fl(16px);
  color: lk.$lk-ink;
  font: 900 lk.fl(64px)/1.05 lk.$lk-serif;
  text-align: center;
  text-transform: uppercase;
  overflow-wrap: anywhere;
}
@keyframes lk-tick {
  from {
    transform: translateY(-24px);
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .lk-countdown__number {
    animation: none;
  }
}
</style>
