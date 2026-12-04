<template>
  <section class="lk-result" :style="theme" @pointerdown="restart">
    <div class="lk-result__photo">
      <MediaItemPreviewViewer :item="item" :is-processing="isProcessing" />
    </div>

    <aside class="lk-result__side">
      <h1 class="lk-result__title">{{ $t('LK_RESULT_TITLE') }}</h1>

      <figure v-if="qrUrl" class="lk-result__qr">
        <qrcode-vue :value="qrUrl" :margin="2" :size="400" level="M" render-as="svg" class="lk-result__code" />
        <figcaption>{{ qrCaption }}</figcaption>
      </figure>

      <div class="lk-result__actions">
        <button
          v-for="button in printButtons"
          :key="button.config_index"
          type="button"
          class="lk-btn lk-btn--primary"
          :disabled="button.disabled"
          @click="emit('share', button.config_index)"
        >
          <q-icon name="sym_o_print" size="32px" />
          {{ button.label }}
        </button>
        <button type="button" class="lk-btn lk-result__done" @click="emit('done')">
          {{ $t('LK_RESULT_DONE') }}
          <span class="lk-result__timer" :style="{ transform: `scaleX(${remaining / timeoutS})` }" aria-hidden="true" />
        </button>
      </div>
    </aside>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import QrcodeVue from 'qrcode.vue'
import type { MediaitemPublic } from '@/dto/generated'
import MediaItemPreviewViewer from '@/components/MediaItemPreviewViewer.vue'
import { useConfigurationStore } from '@/stores/configuration-store'
import { isPrintableImage } from '@/util/media_is_type'
import { LK_RESULT_RETURN_S, isPrintAction } from './lkbooth'
import { useLkTheme } from './useLkTheme'

/**
 * LK result screen (item presenter): the new photo, a big QR code from the share download urls, a print button per
 * visible print share action (none when sharing is off or no print action exists), and an automatic return home after AUTOCLOSE_NEW_ITEM_ARRIVED seconds without a touch
 * (LK_RESULT_RETURN_S when not set).
 */
const { item, qrUrls, showShare } = defineProps<{
  item: MediaitemPublic
  isProcessing: boolean
  qrUrls: string[]
  showShare: boolean
}>()
const emit = defineEmits<{ share: [configIndex: number]; done: [] }>()

const { t } = useI18n()
const theme = useLkTheme()
const configurationStore = useConfigurationStore()
const uisettings = computed(() => configurationStore.configuration.uisettings)

const qrUrl = computed(() => qrUrls[0] ?? null)
const qrCaption = computed(() => uisettings.value.qrcode_text_below?.trim() || t('LK_RESULT_SCAN'))

const printButtons = computed(() => {
  if (!showShare) return []
  const prints = configurationStore.configuration.share.actions
    .map((action, config_index) => ({ action, config_index }))
    .filter(({ action }) => action.trigger.ui_trigger.show_button && isPrintAction(action))
  return prints.map(({ action, config_index }) => ({
    config_index,
    // one print action: the LK label; several: their own titles so guests can tell them apart
    label: prints.length === 1 || !action.trigger.ui_trigger.title ? t('LK_PRINT') : action.trigger.ui_trigger.title,
    disabled: (action.handles_images_only ?? false) && !isPrintableImage(item.processed),
  }))
})

const timeoutS = computed(() => (uisettings.value.AUTOCLOSE_NEW_ITEM_ARRIVED > 0 ? uisettings.value.AUTOCLOSE_NEW_ITEM_ARRIVED : LK_RESULT_RETURN_S))
const remaining = ref(timeoutS.value)
const restart = () => (remaining.value = timeoutS.value)
let timer = 0
onMounted(() => {
  timer = window.setInterval(() => {
    remaining.value = Math.max(0, remaining.value - 1)
    if (remaining.value === 0) {
      clearInterval(timer)
      emit('done')
    }
  }, 1000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<style scoped lang="scss">
@use '@/css/lkbooth.scss' as lk;
@use './lk-step.scss';

.lk-result {
  position: fixed;
  inset: 0;
  z-index: 3000;
  display: flex;
  gap: 64px;
  padding: 48px 64px;
  background: lk.$lk-paper;
  color: lk.$lk-ink;
  font-family: lk.$lk-sans;
}
.lk-result__photo {
  flex: 1;
  min-width: 0;
  border: lk.$lk-border;
  box-shadow: lk.$lk-shadow;
  background: #e6e6e6;
}
.lk-result__side {
  flex: 0 0 460px;
  display: flex;
  flex-direction: column;
  gap: 32px;
}
.lk-result__title {
  margin: 0;
  font: 900 80px/1 lk.$lk-serif;
  letter-spacing: -0.02em;
  text-transform: uppercase;
}
.lk-result__qr {
  margin: 0;
  padding: 16px;
  border: lk.$lk-border;
  box-shadow: lk.$lk-shadow;

  figcaption {
    margin-top: 12px;
    font: 700 22px/1.2 lk.$lk-sans;
    text-align: center;
  }
}
.lk-result__code {
  display: block;
  width: 100%;
  height: auto;
}
.lk-result__actions {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 20px;

  .lk-btn {
    justify-content: center;
  }
  .lk-btn:disabled {
    opacity: 0.35;
    cursor: default;
  }
}
.lk-result__done {
  position: relative;
  overflow: hidden;
}
// time left before going home, drains from the right
.lk-result__timer {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 6px;
  background: lk.$lk-ink;
  transform-origin: left;
  transition: transform 1s linear;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}
</style>
