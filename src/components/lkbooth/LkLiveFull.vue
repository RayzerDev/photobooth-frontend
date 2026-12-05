<template>
  <div class="lk-live-full">
    <canvas ref="canvas" class="lk-live-full__canvas" />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useConfigurationStore } from '@/stores/configuration-store'
import { onStreamFrame } from '@/util/streamTap'

/**
 * Fullscreen live camera for the capture screen. The part of the camera that will be printed (the centre crop of the
 * pose's slot ratio, like the backend's "cover") is zoomed to fill as much of the screen as possible; the rest of the
 * camera picture stays visible around it, dimmed, so guests see themselves large and know what is in the photo.
 */
const { aspect } = defineProps<{ aspect: number }>()

const configurationStore = useConfigurationStore()
const canvas = ref<HTMLCanvasElement | null>(null)
let stop: (() => void) | null = null
let ctx: CanvasRenderingContext2D | null = null

/** frame copies asked to the stream: sharp enough for a fullscreen view at a booth's distance */
const TAP = { maxSide: 1280, fps: 20 }
const DIM = 'rgba(0, 0, 0, 0.6)'

const draw = (frame: ImageBitmap) => {
  const el = canvas.value
  if (!el) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = Math.round(el.clientWidth * dpr)
  const h = Math.round(el.clientHeight * dpr)
  if (!w || !h) return
  if (el.width !== w || el.height !== h) Object.assign(el, { width: w, height: h })
  ctx ??= el.getContext('2d', { alpha: false })
  if (!ctx) return

  // printed area in camera pixels: largest centred box of the slot ratio
  const fw = frame.width
  const fh = frame.height
  const pw = Math.min(fw, fh * aspect)
  const ph = pw / aspect
  // zoom so that box fills the screen as much as possible, camera centred
  const scale = Math.min(w / pw, h / ph)
  const dw = fw * scale
  const dh = fh * scale
  const bw = pw * scale
  const bh = ph * scale
  const bx = (w - bw) / 2
  const by = (h - bh) / 2

  ctx.save()
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, w, h)
  if (configurationStore.configuration.uisettings.livestream_mirror_effect) ctx.setTransform(-1, 0, 0, 1, w, 0)
  ctx.drawImage(frame, (w - dw) / 2, (h - dh) / 2, dw, dh)
  ctx.restore()

  // dim what will not be printed, then a thin outline around what will
  ctx.fillStyle = DIM
  ctx.fillRect(0, 0, w, by)
  ctx.fillRect(0, by + bh, w, h - by - bh)
  ctx.fillRect(0, by, bx, bh)
  ctx.fillRect(bx + bw, by, w - bx - bw, bh)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'
  ctx.lineWidth = 3 * dpr
  ctx.strokeRect(bx, by, bw, bh)
}

onMounted(() => (stop = onStreamFrame(draw, TAP)))
onBeforeUnmount(() => stop?.())
</script>

<style scoped lang="scss">
.lk-live-full {
  position: absolute;
  inset: 0;
  background: #000;
}
.lk-live-full__canvas {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
