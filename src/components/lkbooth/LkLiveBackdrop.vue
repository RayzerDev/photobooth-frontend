<template>
  <div class="lk-backdrop">
    <canvas ref="canvas" class="lk-backdrop__live" :class="{ 'lk-backdrop__live--on': hasFrame }" width="320" height="200" />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { onStreamFrame } from '@/util/streamTap'

/**
 * Full-screen backdrop of the idle event slide: the live camera, tiny, blurred and darkened (drawn from the single
 * PreviewStream through src/util/streamTap.ts); a dot pattern on black when there is no liveview.
 */
const canvas = ref<HTMLCanvasElement | null>(null)
const hasFrame = ref(false)
let stop: (() => void) | null = null

const draw = (frame: ImageBitmap) => {
  const ctx = canvas.value?.getContext('2d', { alpha: false })
  if (!ctx) return
  const { width: w, height: h } = ctx.canvas
  const scale = Math.max(w / frame.width, h / frame.height)
  ctx.drawImage(frame, (w - frame.width * scale) / 2, (h - frame.height * scale) / 2, frame.width * scale, frame.height * scale)
  hasFrame.value = true
}

onMounted(() => (stop = onStreamFrame(draw)))
onBeforeUnmount(() => stop?.())
</script>

<style scoped lang="scss">
@use '@/css/lkbooth.scss' as lk;

.lk-backdrop {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background-color: lk.$lk-ink;
  background-image: radial-gradient(rgba(255, 255, 255, 0.16) 2px, transparent 2.5px);
  background-size: 28px 28px;
}
.lk-backdrop__live {
  position: absolute;
  inset: -40px;
  width: calc(100% + 80px);
  height: calc(100% + 80px);
  object-fit: cover;
  filter: blur(18px) brightness(0.45) saturate(0.8);
  opacity: 0;
  transition: opacity 600ms ease;

  &--on {
    opacity: 1;
  }
}
</style>
