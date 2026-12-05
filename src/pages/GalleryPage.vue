<template>
  <q-page id="gallery-page" padding :class="{ 'lk-gallery': lkGuestUi }">
    <h1 v-if="lkGuestUi" class="lk-gallery__title">{{ $t('LK_GALLERY_TITLE') }}</h1>
    <div v-if="!isGalleryEmpty" class="row justify-center q-gutter-sm">
      <q-intersection v-for="item in mediacollectionStore.collection" :key="item.id" once class="preview-item">
        <router-link :to="`${$route.path}/mediaviewer/${item.id}`">
          <q-card class="q-ma-xs no-shadow">
            <MediaItemThumbnailViewer :item="item" />
          </q-card>
        </router-link>
      </q-intersection>
    </div>
    <!-- LK empty state: an invitation to take the first photo -->
    <div v-else-if="lkGuestUi" class="lk-gallery__empty">
      <p class="lk-gallery__empty-title">{{ $t('LK_GALLERY_EMPTY') }}</p>
      <router-link to="/" class="lk-gallery__empty-btn">{{ $t('LK_GALLERY_EMPTY_CTA') }}</router-link>
    </div>
    <!-- eslint-disable-next-line vue/no-v-html -->
    <div v-else v-html="configurationStore.configuration.uisettings.GALLERY_EMPTY_MSG"></div>
  </q-page>
</template>
<script setup lang="ts">
import { computed } from 'vue'
import { useConfigurationStore } from '@/stores/configuration-store'
import { useMediacollectionStore } from '@/stores/mediacollection-store'
import { default as MediaItemThumbnailViewer } from '@/components/MediaItemThumbnailViewer.vue'

const configurationStore = useConfigurationStore()
const mediacollectionStore = useMediacollectionStore()

const lkGuestUi = computed(() => configurationStore.configuration.uisettings.lkbooth_guest_ui === true)
const isGalleryEmpty = computed(() => {
  return mediacollectionStore.collection_number_of_items == 0
})
</script>

<style lang="sass" scoped>
.preview-item
  height: 400px
  width: 400px
</style>

<style lang="scss" scoped>
@use '@/css/lkbooth.scss' as lk;

// LK guest UI: title clear of the back button, framed thumbnails with hard shadows
.lk-gallery {
  padding: lk.fl(32px) lk.fl(48px) lk.fl(64px);

  .preview-item {
    width: 360px;
    height: 360px;
  }
  .q-card {
    border: 3px solid lk.$lk-ink;
    border-radius: 0;
    box-shadow: 8px 8px 0 lk.$lk-ink !important;
    transition: transform 80ms ease-out;

    :deep(.rounded-borders) {
      border-radius: 0;
    }
    &:active {
      transform: translate(4px, 4px);
      box-shadow: none !important;
    }
  }
}
.lk-gallery__title {
  margin: 0 0 lk.fl(40px);
  padding: 0 lk.fl(240px);
  font: 900 lk.fl(72px)/1 lk.$lk-serif;
  letter-spacing: -0.02em;
  text-align: center;
  text-transform: uppercase;
}
.lk-gallery__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: lk.fl(40px);
  margin: lk.fl(120px) auto 0;
}
.lk-gallery__empty-title {
  margin: 0;
  font: 700 lk.fl(36px)/1.2 lk.$lk-sans;
  text-align: center;
}
.lk-gallery__empty-btn {
  @include lk.lk-pressable;
  display: inline-flex;
  align-items: center;
  min-height: 72px;
  padding: 0 lk.fl(40px);
  border-width: 3px;
  background: lk.$lk-accent;
  color: lk.$lk-on-accent;
  font: 700 lk.fl(26px)/1 lk.$lk-mono;
  letter-spacing: 0.04em;
  text-decoration: none;
  text-transform: uppercase;
}
@media (max-width: 1400px) {
  .lk-gallery .preview-item {
    width: 280px;
    height: 280px;
  }
  .lk-gallery__title {
    font-size: lk.fl(56px);
  }
}
</style>
