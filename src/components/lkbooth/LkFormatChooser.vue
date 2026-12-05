<template>
  <section class="lk-step" @pointerdown="emit('interaction')">
    <h1 class="lk-step__title">{{ $t('LK_FORMAT_QUESTION') }}</h1>

    <div class="lk-formats">
      <button v-for="group in groups" :key="group.key" type="button" class="lk-format" @click="emit('choose', group)">
        <LkGroupGlyph :shape="group.shape" />
        <span class="lk-format__label">{{ groupLabel(group.shape) }}</span>
        <span class="lk-format__count">{{ $t('LK_FRAME_COUNT', { n: group.choices.length }, group.choices.length) }}</span>
      </button>
    </div>

    <div class="lk-step__bar">
      <button type="button" class="lk-btn" @click="emit('back')">
        <q-icon name="sym_o_arrow_back" size="28px" />
        {{ $t('LK_BACK') }}
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import LkGroupGlyph from './LkGroupGlyph.vue'
import type { LkGroup } from './lkbooth'
import { useGroupLabel } from './useGroupLabel'

defineProps<{ groups: LkGroup[] }>()
const emit = defineEmits<{ choose: [group: LkGroup]; back: []; interaction: [] }>()
const groupLabel = useGroupLabel()
</script>

<style scoped lang="scss">
@use '@/css/lkbooth.scss' as lk;
@use './lk-step.scss';

.lk-formats {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  align-content: center;
  justify-content: center;
  gap: lk.fl(40px);
  width: 100%;
}
.lk-format {
  @include lk.lk-pressable;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: lk.fl(20px);
  width: lk.fl(360px);
  min-height: lk.fl(380px);
  padding: lk.fl(32px) lk.fl(24px);
  font: inherit;
}
.lk-format__label {
  font: 900 lk.fl(44px)/1 lk.$lk-serif;
  letter-spacing: -0.01em;
  text-align: center;
  text-transform: uppercase;
}
.lk-format__count {
  font: 700 lk.fl(20px)/1 lk.$lk-mono;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
</style>
