<template>
  <div class="lk-backdrop">
    <canvas ref="canvas" class="lk-backdrop__live" :class="{ 'lk-backdrop__live--on': hasFrame }" :width="W" :height="H" />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { onStreamFrame } from '@/util/streamTap'

/**
 * Full-screen backdrop of the idle event slide: the live camera, tiny, blurred and darkened (drawn from the single
 * PreviewStream through src/util/streamTap.ts); a dot pattern on black when there is no liveview.
 * The blur is done once in the small canvas, not with a CSS filter on the full-screen layer (costly on the booth's iGPU).
 */
const W = 192
const H = 120
/** a blurred backdrop needs few pixels and few updates */
const TAP = { maxSide: 320, fps: 5 }

const canvas = ref<HTMLCanvasElement | null>(null)
const hasFrame = ref(false)
let stop: (() => void) | null = null
let ctx: CanvasRenderingContext2D | null = null

const draw = (frame: ImageBitmap) => {
  if (!ctx && canvas.value) {
    ctx = canvas.value.getContext('2d', { alpha: false })
    if (ctx) ctx.filter = 'blur(3px) brightness(0.45) saturate(0.8)'
  }
  if (!ctx) return
  const scale = Math.max(W / frame.width, H / frame.height)
  // drawn a little larger than the canvas so the blur has no dark edge
  const dw = frame.width * scale + 16
  const dh = frame.height * scale + 16
  ctx.drawImage(frame, (W - dw) / 2, (H - dh) / 2, dw, dh)
  hasFrame.value = true
}

onMounted(() => (stop = onStreamFrame(draw, TAP)))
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
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transition: opacity 600ms ease;

  &--on {
    opacity: 1;
  }
}
</style>
