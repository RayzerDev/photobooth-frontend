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
let ctx: CanvasRenderingContext2D | null = null
let frames = 0

/** frame copies asked to the stream: enough for a slot of at most ~1/3 of the screen */
const TAP = { maxSide: 640, fps: 15 }
/** the slot's on-screen size is read again every this many frames (it only changes with the carousel layout) */
const SIZE_EVERY = 30

const draw = (frame: ImageBitmap) => {
  const el = canvas.value
  if (!el) return
  if (frames++ % SIZE_EVERY === 0) {
    // on-screen size (the slot may sit in a scaled collage), at most the copy's size: drawing bigger adds nothing
    const rect = el.getBoundingClientRect()
    const k = Math.min(1, TAP.maxSide / Math.max(rect.width, rect.height, 1))
    const w = Math.max(1, Math.round(rect.width * k))
    const h = Math.max(1, Math.round(rect.height * k))
    if (el.width !== w || el.height !== h) Object.assign(el, { width: w, height: h })
  }
  ctx ??= el.getContext('2d', { alpha: false })
  if (!ctx) return
  const { width: w, height: h } = el
  const scale = Math.max(w / frame.width, h / frame.height)
  const dw = frame.width * scale
  const dh = frame.height * scale
  ctx.save()
  if (configurationStore.configuration.uisettings.livestream_mirror_effect) ctx.setTransform(-1, 0, 0, 1, w, 0)
  ctx.drawImage(frame, (w - dw) / 2, (h - dh) / 2, dw, dh)
  ctx.restore()
  hasFrame.value = true
}

onMounted(() => (stop = onStreamFrame(draw, TAP)))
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
