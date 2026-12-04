<template>
  <div class="lk-live">
    <img class="lk-live__fill" :src="emptySlotImage(number)" alt="" draggable="false" />
    <canvas ref="canvas" class="lk-live__fill" :class="{ 'lk-live__fill--hidden': !hasFrame }" />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useConfigurationStore } from '@/stores/configuration-store'
import { onStreamFrame } from '@/util/streamTap'
import { emptySlotImage } from './lkbooth'

/**
 * A photo slot showing the live camera, drawn from the single PreviewStream connection (src/util/streamTap.ts),
 * cropped like the backend ("cover"). Shows the numbered empty slot until the first frame arrives
 * (or for good when the liveview is off).
 */
const { number } = defineProps<{ number: number }>()

const configurationStore = useConfigurationStore()
const canvas = ref<HTMLCanvasElement | null>(null)
const hasFrame = ref(false)
let stop: (() => void) | null = null

const draw = (frame: ImageBitmap) => {
  const el = canvas.value
  if (!el) return
  // on-screen size (the slot may sit in a scaled collage), capped device pixels
  const rect = el.getBoundingClientRect()
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  const w = Math.max(1, Math.round(rect.width * ratio))
  const h = Math.max(1, Math.round(rect.height * ratio))
  if (el.width !== w || el.height !== h) Object.assign(el, { width: w, height: h })
  const ctx = el.getContext('2d', { alpha: false })
  if (!ctx) return
  const scale = Math.max(w / frame.width, h / frame.height)
  const dw = frame.width * scale
  const dh = frame.height * scale
  ctx.save()
  if (configurationStore.configuration.uisettings.livestream_mirror_effect) ctx.setTransform(-1, 0, 0, 1, w, 0)
  ctx.drawImage(frame, (w - dw) / 2, (h - dh) / 2, dw, dh)
  ctx.restore()
  hasFrame.value = true
}

onMounted(() => (stop = onStreamFrame(draw)))
onBeforeUnmount(() => stop?.())
</script>

<style scoped lang="scss">
.lk-live {
  position: absolute;
  inset: 0;
  overflow: hidden;
}
.lk-live__fill {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;

  &--hidden {
    visibility: hidden;
  }
}
</style>
