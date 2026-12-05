<template>
  <button type="button" class="lk-attract" @click="emit('start')">
    <span class="lk-attract__band">
      <span class="lk-attract__mark" aria-hidden="true" />
      <span class="lk-attract__text">{{ $t('LK_TOUCH_TO_START') }}</span>
    </span>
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
    outline: 3px solid lk.$lk-accent;
    outline-offset: 6px;
  }
}
.lk-attract__band {
  display: flex;
  align-items: stretch;
  border: lk.$lk-border;
  background: lk.$lk-paper;
  color: lk.$lk-ink;
  box-shadow: lk.$lk-shadow;
  // the one moving thing: the band presses itself, inviting the same gesture
  animation: lk-press 3.2s ease-in-out infinite;
}
.lk-attract:active .lk-attract__band {
  transform: translate(3px, 3px);
  box-shadow: none;
  animation: none;
}
.lk-attract__mark {
  width: 56px;
  border-right: lk.$lk-border;
  background: lk.$lk-accent;
}
.lk-attract__text {
  padding: lk.fl(28px) lk.fl(48px) lk.fl(24px);
  font: 900 lk.fl(88px)/1 lk.$lk-serif;
  letter-spacing: -0.02em;
  text-transform: uppercase;
  white-space: nowrap;
}
@keyframes lk-press {
  0%,
  82%,
  100% {
    transform: none;
    box-shadow: lk.$lk-shadow;
  }
  88%,
  94% {
    transform: translate(3px, 3px);
    box-shadow: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .lk-attract__band {
    animation: none;
  }
}
@media (max-width: 1100px) {
  .lk-attract__text {
    font-size: lk.fl(48px);
    white-space: normal;
  }
}
</style>
