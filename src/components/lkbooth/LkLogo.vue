<template>
  <span class="lk-logo">
    <!-- LK Booth monogram, same drawing as lk_booth src/components/ui/Logo.tsx (square frame, L, K, focus point) -->
    <svg class="lk-logo__mark" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="4" y="4" width="40" height="40" stroke="currentColor" stroke-width="3" />
      <path d="M14 13V35H22.5" stroke="currentColor" stroke-width="3" stroke-linecap="square" />
      <path d="M35.9 13.5L25.9 24L35.9 34.5" stroke="currentColor" stroke-width="3" stroke-linecap="square" />
      <circle cx="24" cy="15" r="2" fill="currentColor" />
    </svg>
    <span class="lk-logo__text">LK Booth</span>
  </span>
</template>

<style scoped lang="scss">
@use '@/css/lkbooth.scss' as lk;

.lk-logo {
  display: inline-flex;
  align-items: center;
  gap: 0.35em;
  font: 900 1em/1 lk.$lk-serif;
  letter-spacing: -0.01em;
  text-transform: uppercase;
}
.lk-logo__mark {
  width: 1.4em;
  height: 1.4em;
}
</style>
