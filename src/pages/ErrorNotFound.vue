<template>
  <div class="fullscreen bg-blue text-white text-center q-pa-md flex flex-center error-not-found">
    <div>
      <!-- eslint-disable-next-line -->
      <div class="error-not-found__code" style="font-size: 30vh">404</div>

      <div class="text-h2" style="opacity: 0.4">
        {{ $t('MSG_ERROR_NOT_FOUND') }}
      </div>

      <q-btn class="q-mt-xl" color="white" text-color="blue" unelevated to="/" :label="$t('Go Home')" no-caps />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useLkUiBodyClass } from '@/components/lkbooth/useLkUiBodyClass'

// the catch-all route is outside MainLayout
useLkUiBodyClass()
</script>
