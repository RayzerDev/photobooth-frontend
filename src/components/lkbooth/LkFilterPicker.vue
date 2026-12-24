<template>
  <div class="lk-filters" role="radiogroup" :aria-label="$t('LK_FILTER_CHOOSE')">
    <button
      v-for="filter in LK_FILTERS"
      :key="filter"
      type="button"
      role="radio"
      class="lk-btn lk-filters__btn"
      :class="{ 'lk-filters__btn--on': filter === selected }"
      :aria-checked="filter === selected"
      :disabled="disabled"
      @click="filter !== selected && emit('choose', filter)"
    >
      {{ labels[filter] }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { type LkFilter, LK_FILTERS } from './lkFilters'

/** Look of the photo just taken (color, black and white, vintage); off while a look is being applied. */
defineProps<{ selected: LkFilter; disabled: boolean }>()
const emit = defineEmits<{ choose: [filter: LkFilter] }>()

const { t } = useI18n()
const labels = computed(() => ({
  original: t('LK_FILTER_COLOR'),
  'FilterPilgram2.inkwell': t('LK_FILTER_BW'),
  'FilterPilgram2.reyes': t('LK_FILTER_VINTAGE'),
}))
</script>

<style scoped lang="scss">
@use '@/css/lkbooth.scss' as lk;
@use './lk-step.scss';

.lk-filters {
  display: flex;
  justify-content: center;
  gap: lk.fl(16px, 10px);
  margin-top: lk.fl(24px, 12px);
}
.lk-filters__btn--on {
  background: lk.$lk-ink;
  color: lk.$lk-paper;
}
.lk-filters__btn:disabled {
  opacity: 0.35;
  cursor: default;
}
@media (orientation: landscape) and (max-height: 760px) {
  .lk-filters__btn {
    min-height: 48px;
  }
}
</style>
