<template>
  <div class="lk-preview">
    <CollageCanvas
      v-if="choice.kind === 'collage'"
      class="lk-preview__fill"
      :definitions="choice.collage.merge_definition"
      :config="choice.collage"
      :sample-images="slotImages"
      :editable="false"
      :show-outlines="false"
    >
      <template #photo="{ capture, image }">
        <LkLiveSlot v-if="capture !== null && isLive(capture)" :number="capture + 1" />
        <img v-else class="lk-preview__fill lk-preview__cover" :src="image" alt="" draggable="false" />
      </template>
    </CollageCanvas>
    <template v-else-if="choice.kind === 'image'">
      <LkLiveSlot v-if="isLive(0)" :number="1" />
      <img v-else class="lk-preview__fill lk-preview__cover" :src="slotImages[0]" alt="" draggable="false" />
      <img v-if="choice.frameUrl" class="lk-preview__fill lk-preview__contain" :src="choice.frameUrl" alt="" draggable="false" />
      <span v-else class="lk-preview__tag">{{ $t('LK_NO_FRAME') }}</span>
    </template>
    <div v-else class="lk-preview__fill lk-preview__other">
      <q-icon :name="`sym_o_${choice.trigger.icon || 'photo_camera'}`" size="96px" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import CollageCanvas from '@/components/collage/CollageCanvas.vue'
import LkLiveSlot from './LkLiveSlot.vue'
import { type LkChoice, emptySlotImage } from './lkbooth'

/** live: which pose slots show the live camera: 'all', one 0-based pose number, or none (numbered empty slots) */
const { choice, live = null } = defineProps<{ choice: LkChoice; live?: 'all' | number | null }>()
const isLive = (capture: number) => live === 'all' || live === capture

// empty numbered slots, one per pose (user decision: no sample photos)
const slotImages = computed(() => {
  const poses = choice.kind === 'collage' ? choice.collage.merge_definition.filter(d => !d.predefined_image).length : 1
  return Array.from({ length: Math.max(1, poses) }, (_, i) => emptySlotImage(i + 1))
})
</script>

<style scoped lang="scss">
@use '@/css/lkbooth.scss' as lk;

.lk-preview {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: lk.$lk-paper;
}
.lk-preview__fill {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.lk-preview__cover {
  object-fit: cover;
}
.lk-preview__contain {
  object-fit: contain;
}
.lk-preview__tag {
  position: absolute;
  left: 16px;
  top: lk.fl(16px);
  padding: 6px lk.fl(10px);
  border: lk.$lk-border;
  background: lk.$lk-paper;
  font: 700 lk.fl(18px)/1 lk.$lk-mono;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.lk-preview__other {
  display: grid;
  place-items: center;
  background: #e6e6e6;
  color: lk.$lk-ink;
}
</style>
