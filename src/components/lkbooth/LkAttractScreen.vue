<template>
  <button type="button" class="lk-attract" @click="emit('start')">
    <span class="lk-attract__band">{{ $t('LK_TOUCH_TO_START') }}</span>
  </button>
</template>

<script setup lang="ts">
const emit = defineEmits<{ start: [] }>()
</script>

<style scoped lang="scss">
@use '@/css/lkbooth.scss' as lk;

// the whole screen is the touch target; the liveview behind stays visible
.lk-attract {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 0 0 lk.fl(96px);
  border: 0;
  background: transparent;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  &:focus-visible .lk-attract__band {
    outline: 3px solid lk.$lk-paper;
    outline-offset: 6px;
  }
}
.lk-attract__band {
  @include lk.lk-cta;
}
@media (max-width: 1100px) {
  .lk-attract__band {
    white-space: normal;
  }
}
</style>
