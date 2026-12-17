<template>
  <section class="lk-step" @pointerdown="emit('interaction')">
    <h1 class="lk-step__title">{{ $t('LK_CHOOSE_FRAME') }}</h1>
    <p class="lk-carousel__group">
      {{ groupLabel(group.shape) }}
      <!-- one print = a sheet cut into 2 identical strips, shown as two strips side by side -->
      <span v-if="isStrip" class="lk-carousel__strips">{{ $t('LK_STRIPS_NOTE') }}</span>
    </p>

    <div class="lk-carousel">
      <button type="button" class="lk-arrow" :class="{ invisible: single }" :disabled="index === 0" :aria-label="$t('LK_PREVIOUS_FRAME')" @click="go(index - 1)">
        <q-icon name="sym_o_chevron_left" size="56px" />
      </button>

      <div ref="viewport" class="lk-carousel__viewport" @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp">
        <div
          class="lk-carousel__track"
          :class="{ 'lk-carousel__track--dragging': dragging }"
          :style="{ transform: `translateX(calc(${-index * 100}% + ${dragX}px))` }"
        >
          <div v-for="(choice, i) in group.choices" :key="`${choice.trigger.action}-${choice.trigger.config_index}`" class="lk-carousel__slide">
            <!-- only the current slide and its neighbours are rendered -->
            <template v-if="Math.abs(i - index) <= 1">
              <!-- the live camera only in the current slide, neighbours keep their numbered empty slots -->
              <div v-for="copy in isStrip ? 2 : 1" :key="copy" class="lk-carousel__frame" :style="frameSize(choice.aspect)">
                <LkFramePreview :choice="choice" :live="i === index ? 'all' : null" />
              </div>
            </template>
          </div>
        </div>
      </div>

      <button type="button" class="lk-arrow" :class="{ invisible: single }" :disabled="index === group.choices.length - 1" :aria-label="$t('LK_NEXT_FRAME')" @click="go(index + 1)">
        <q-icon name="sym_o_chevron_right" size="56px" />
      </button>
    </div>

    <p class="lk-carousel__name">{{ current.trigger.title }}</p>

    <div class="lk-step__bar">
      <button type="button" class="lk-btn" @click="emit('back')">
        <q-icon name="sym_o_arrow_back" size="28px" />
        {{ $t('LK_BACK') }}
      </button>
      <div class="lk-dots" :class="{ invisible: single }" aria-hidden="true">
        <span v-for="(choice, i) in group.choices" :key="i" class="lk-dot" :class="{ 'lk-dot--on': i === index }" />
      </div>
      <button type="button" class="lk-btn lk-btn--primary" @click="emit('choose', current)">{{ $t('LK_GO') }}</button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useElementSize } from '@vueuse/core'
import LkFramePreview from './LkFramePreview.vue'
import type { LkChoice, LkGroup } from './lkbooth'
import { useGroupLabel } from './useGroupLabel'

const { group } = defineProps<{ group: LkGroup }>()
const emit = defineEmits<{ choose: [choice: LkChoice]; back: []; interaction: [] }>()
const groupLabel = useGroupLabel()
/** px between the two strips of a sheet */
const STRIP_GAP = 24

/** horizontal drag distance in px that changes the slide */
const SWIPE_PX = 80

const index = ref(0)
const single = computed(() => group.choices.length === 1)
const current = computed(() => group.choices[index.value]!)
const go = (i: number) => (index.value = Math.min(group.choices.length - 1, Math.max(0, i)))

// largest box of the frame's ratio fitting in the viewport, with room for the 2px border and 3px shadow
const viewport = ref<HTMLElement | null>(null)
const { width, height } = useElementSize(viewport)
// strips: two copies side by side, as printed
const isStrip = computed(() => group.shape.kind === 'strip')
const frameSize = (aspect: number) => {
  const copies = isStrip.value ? 2 : 1
  const h = Math.max(0, Math.min(height.value - 8, (width.value / copies - 8 - STRIP_GAP) / aspect))
  return { width: `${h * aspect}px`, height: `${h}px` }
}

// touch / mouse swipe
const dragging = ref(false)
const dragX = ref(0)
let startX = 0
const onDown = (evt: PointerEvent) => {
  dragging.value = true
  startX = evt.clientX
  ;(evt.currentTarget as HTMLElement).setPointerCapture(evt.pointerId)
}
const onMove = (evt: PointerEvent) => {
  if (dragging.value) dragX.value = evt.clientX - startX
}
const onUp = () => {
  if (!dragging.value) return
  if (dragX.value <= -SWIPE_PX) go(index.value + 1)
  else if (dragX.value >= SWIPE_PX) go(index.value - 1)
  dragging.value = false
  dragX.value = 0
}
</script>

<style scoped lang="scss">
@use '@/css/lkbooth.scss' as lk;
@use './lk-step.scss';

$strip-gap: 24; // STRIP_GAP

.lk-carousel__group {
  margin: lk.fl(12px) 0 0;
  font: 700 lk.fl(22px)/1 lk.$lk-mono;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.lk-carousel {
  flex: 1;
  display: flex;
  align-items: center;
  gap: lk.fl(32px);
  width: 100%;
  min-height: 0;
  padding: lk.fl(24px) 0;
}
.lk-carousel__viewport {
  flex: 1;
  align-self: stretch;
  overflow: hidden;
  touch-action: pan-y;
  user-select: none;
}
.lk-carousel__track {
  display: flex;
  height: 100%;
  transition: transform 280ms cubic-bezier(0.2, 0.8, 0.2, 1);

  &--dragging {
    transition: none;
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}
.lk-carousel__slide {
  flex: 0 0 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: #{$strip-gap}px;
}
.lk-carousel__strips {
  margin-left: 12px;
  padding: 4px 10px;
  background: lk.$lk-ink;
  color: lk.$lk-paper;
}
.lk-carousel__frame {
  border: lk.$lk-border;
  box-shadow: lk.$lk-shadow;
  pointer-events: none;
}
.lk-arrow {
  @include lk.lk-pressable;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: lk.fl(88px, 64px);
  height: lk.fl(88px, 64px);
  padding: 0;

  &:disabled {
    opacity: 0.25;
    cursor: default;
    transform: none;
    box-shadow: lk.$lk-shadow;
  }
}
.lk-carousel__name {
  margin: 0 0 lk.fl(24px);
  max-width: 100%;
  overflow: hidden;
  font: 900 lk.fl(40px)/1.1 lk.$lk-serif;
  text-align: center;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
}
.lk-dots {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: lk.fl(12px);
}
.lk-dot {
  width: 16px;
  height: 16px;
  border: lk.$lk-border;
  background: lk.$lk-paper;

  &--on {
    background: lk.$lk-ink;
  }
}
</style>
