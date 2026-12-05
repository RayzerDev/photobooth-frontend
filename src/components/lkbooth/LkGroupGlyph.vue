<template>
  <svg v-if="box" class="lk-glyph" viewBox="0 0 120 120" aria-hidden="true">
    <rect :x="box.x" :y="box.y" :width="box.w" :height="box.h" fill="#fff" stroke="#000" stroke-width="4" />
    <rect
      v-for="(cell, i) in cells"
      :key="i"
      :x="cell.x"
      :y="cell.y"
      :width="cell.w"
      :height="cell.h"
      fill="#e6e6e6"
      stroke="#000"
      stroke-width="2"
    />
  </svg>
  <q-icon v-else class="lk-glyph" :name="icon" size="120px" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { LkGroupShape } from './lkbooth'

/** small schematic of a format: the paper with its photo slots */
const { shape } = defineProps<{ shape: LkGroupShape }>()

const PAD = 6

const box = computed(() => {
  switch (shape.kind) {
    case 'photo':
      return shape.orientation === 'portrait' ? { x: 27, y: 10, w: 66, h: 100 } : { x: 10, y: 27, w: 100, h: 66 }
    case 'strip':
      return { x: 38, y: 5, w: 44, h: 110 }
    case 'poses':
      return { x: 5, y: 20, w: 110, h: 80 }
    default:
      return null
  }
})

// photo slots laid out inside the paper: a column for strips, a grid otherwise
const cells = computed(() => {
  const b = box.value
  if (!b) return []
  const poses = shape.kind === 'strip' || shape.kind === 'poses' ? Math.max(1, shape.poses) : 1
  const cols = shape.kind === 'poses' ? Math.ceil(Math.sqrt(poses)) : 1
  const rows = Math.ceil(poses / cols)
  const w = (b.w - PAD * (cols + 1)) / cols
  const h = (b.h - PAD * (rows + 1)) / rows
  return Array.from({ length: poses }, (_, i) => ({
    x: b.x + PAD + (i % cols) * (w + PAD),
    y: b.y + PAD + Math.floor(i / cols) * (h + PAD),
    w,
    h,
  }))
})

const ICONS: Record<string, string> = { animation: 'sym_o_gif_box', video: 'sym_o_videocam', multicamera: 'sym_o_view_in_ar' }
const icon = computed(() => (shape.kind === 'other' ? (ICONS[shape.type] ?? 'sym_o_photo_camera') : 'sym_o_photo_camera'))
</script>

<style scoped lang="scss">
@use '@/css/lkbooth.scss' as lk;

.lk-glyph {
  display: block;
  width: lk.fl(120px);
  height: lk.fl(120px);
  color: #000;
}
</style>
