<template>
  <section class="lk-result" :style="theme" @pointerdown="restart">
    <div class="lk-result__main">
      <div class="lk-result__photo" :class="{ 'lk-result__photo--strips': isStrip && !$slots.photo }">
        <!-- gallery: its swipeable carousel; result: the photo, a strip sheet shown as its two printed strips -->
        <slot name="photo">
          <MediaItemPreviewViewer v-for="copy in isStrip ? 2 : 1" :key="copy" :item="item" :is-processing="isProcessing" />
        </slot>
      </div>
      <LkFilterPicker v-if="filter" :selected="filter" :disabled="isProcessing" @choose="emit('filter', $event)" />
    </div>

    <aside class="lk-result__side">
      <h1 class="lk-result__title">{{ title ?? $t('LK_RESULT_TITLE') }}</h1>

      <figure v-if="qrUrl || qrLoading" class="lk-result__qr">
        <qrcode-vue v-if="qrUrl" :value="qrUrl" :margin="2" :size="400" level="M" render-as="svg" class="lk-result__code" />
        <figcaption>{{ qrCaption }}</figcaption>
      </figure>

      <div class="lk-result__actions">
        <button
          v-for="button in printButtons"
          :key="button.config_index"
          type="button"
          class="lk-btn lk-btn--primary"
          :disabled="button.disabled || isProcessing"
          @click="emit('share', button.config_index)"
        >
          <q-icon name="sym_o_print" size="32px" />
          {{ button.label }}
        </button>
        <p v-if="isStrip && printButtons.length" class="lk-result__strips">{{ $t('LK_STRIPS_NOTE') }}</p>
        <p
          v-if="printButtons.length && printsRemaining !== null"
          class="lk-result__remaining"
          :class="{
            'lk-result__remaining--low': printsRemaining > 0 && printsRemaining <= LOW_PRINTS,
            'lk-result__remaining--none': printsRemaining < 1,
          }"
        >
          <strong>{{ $t('LK_PRINTS_REMAINING', { n: printsRemaining }, printsRemaining) }}</strong>
          <span v-if="printsRemaining < 1">{{ $t('LK_PRINTS_NONE_SCAN') }}</span>
        </p>
        <div v-if="showAgain || $slots.secondary" class="lk-result__secondary" :class="{ 'lk-result__secondary--again': showAgain }">
          <button v-if="showAgain" type="button" class="lk-btn" :disabled="isProcessing" @click="emit('again')">
            <q-icon name="sym_o_replay" size="28px" />
            {{ $t('LK_TAKE_ANOTHER') }}
          </button>
          <slot name="secondary" />
        </div>
        <button type="button" class="lk-btn lk-result__done" @click="emit('done')">
          {{ doneLabel ?? $t('LK_RESULT_DONE') }}
          <span v-if="autoReturn" class="lk-result__timer" :style="{ transform: `scaleX(${remaining / timeoutS})` }" aria-hidden="true" />
        </button>
      </div>
    </aside>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import QrcodeVue from 'qrcode.vue'
import type { MediaitemPublic } from '@/dto/generated'
import MediaItemPreviewViewer from '@/components/MediaItemPreviewViewer.vue'
import { useConfigurationStore } from '@/stores/configuration-store'
import { useMainStore } from '@/stores/main-store'
import { isPrintableImage } from '@/util/media_is_type'
import { LK_RESULT_RETURN_S, isPrintAction } from './lkbooth'
import LkFilterPicker from './LkFilterPicker.vue'
import type { LkFilter } from './lkFilters'
import { useIsStrip } from './useIsStrip'
import { useLkTheme } from './useLkTheme'

/**
 * LK result screen (item presenter) and LK gallery detail: the photo, a big QR code from the share download urls, a
 * print button per visible print share action (none when sharing is off or no print action exists), and, as the result
 * screen, an automatic return home after AUTOCLOSE_NEW_ITEM_ARRIVED seconds without a touch (LK_RESULT_RETURN_S when
 * not set). A strip sheet (one print = 2 strips) is shown as its two strips and said so next to the print buttons.
 * Opening or closing a dialog over the screen (dialogOpen) starts the countdown again: a tap in a dialog is not seen here.
 * While the QR code of another photo loads (qrLoading) its frame stays empty, so the buttons do not move.
 * showAgain: button shooting again with the same frame, without going through the choices.
 * filter: look of the photo, offered under it (null: no choice); nothing can be printed while a look is being applied.
 * The gallery passes its carousel in the photo slot and its delete / filters / download buttons in the secondary slot.
 */
const {
  item,
  isProcessing,
  qrUrls,
  showShare,
  autoReturn = true,
  showAgain = false,
  dialogOpen = false,
} = defineProps<{
  item: MediaitemPublic
  isProcessing: boolean
  qrUrls: string[]
  qrLoading?: boolean
  showShare: boolean
  title?: string
  doneLabel?: string
  autoReturn?: boolean
  showAgain?: boolean
  filter?: LkFilter | null
  dialogOpen?: boolean
}>()
const emit = defineEmits<{ share: [configIndex: number]; again: []; filter: [filter: LkFilter]; done: [] }>()

const { t } = useI18n()
const theme = useLkTheme()
const configurationStore = useConfigurationStore()
const uisettings = computed(() => configurationStore.configuration.uisettings)

// global print limit of the LK fork (null: no limit): shown near the print buttons, which are off at 0
const mainStore = useMainStore()
const printsRemaining = computed(() => mainStore.information_interval.lkbooth_prints_remaining ?? null)
// at or under this count the remaining prints are highlighted so the last guests know
const LOW_PRINTS = 5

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
    label:
      prints.length === 1 || !action.trigger.ui_trigger.title ? t(isStrip.value ? 'LK_PRINT_STRIPS' : 'LK_PRINT') : action.trigger.ui_trigger.title,
    disabled:
      ((action.handles_images_only ?? false) && !isPrintableImage(item.processed)) || (printsRemaining.value !== null && printsRemaining.value < 1),
  }))
})

const isStrip = useIsStrip(() => item)

const timeoutS = computed(() => (uisettings.value.AUTOCLOSE_NEW_ITEM_ARRIVED > 0 ? uisettings.value.AUTOCLOSE_NEW_ITEM_ARRIVED : LK_RESULT_RETURN_S))
const remaining = ref(timeoutS.value)
const restart = () => (remaining.value = timeoutS.value)
watch([() => dialogOpen, () => isProcessing], restart)
let timer = 0
onMounted(() => {
  if (!autoReturn) return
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
  gap: lk.fl(64px);
  padding: lk.fl(48px) lk.fl(64px);
  background: lk.$lk-paper;
  color: lk.$lk-ink;
  font-family: lk.$lk-sans;
}
.lk-result__main {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.lk-result__photo {
  position: relative;
  flex: 1;
  min-width: 0;
  min-height: 0;
  border: lk.$lk-border;
  box-shadow: lk.$lk-shadow;
  background: #e6e6e6;
}
.lk-result__photo--strips {
  display: flex;
  gap: lk.fl(24px);
  padding: lk.fl(16px);

  > * {
    flex: 1;
    min-width: 0;
  }
}
.lk-result__strips {
  margin: 0;
  padding: 6px 10px;
  background: lk.$lk-ink;
  color: lk.$lk-paper;
  font: 700 lk.fl(18px, 14px)/1.2 lk.$lk-mono;
  text-align: center;
  text-transform: uppercase;
}
.lk-result__remaining {
  margin: 0;
  padding: lk.fl(10px, 8px) lk.fl(14px, 10px);
  border: lk.$lk-border;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font: 700 lk.fl(26px, 18px)/1.2 lk.$lk-mono;
  text-align: center;
  text-transform: uppercase;

  span {
    font: 500 lk.fl(18px, 14px)/1.3 lk.$lk-sans;
    text-transform: none;
  }
}
.lk-result__remaining--low {
  background: #ffd60a;
}
.lk-result__remaining--none {
  background: lk.$lk-ink;
  color: lk.$lk-paper;
}
.lk-result__side {
  min-height: 0;
  flex: 0 0 lk.fl(460px);
  display: flex;
  flex-direction: column;
  gap: lk.fl(32px);
}
.lk-result__title {
  margin: 0;
  font: 900 lk.fl(80px)/1 lk.$lk-serif;
  letter-spacing: -0.02em;
  text-transform: uppercase;
}
.lk-result__qr {
  // takes the height left by the title and the buttons, the code keeps its square inside
  flex: 1 1 0;
  min-height: 140px;
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: lk.fl(16px);
  border: lk.$lk-border;
  box-shadow: lk.$lk-shadow;

  figcaption {
    margin-top: lk.fl(12px);
    font: 700 lk.fl(22px)/1.2 lk.$lk-sans;
    text-align: center;
  }
}
.lk-result__code {
  display: block;
  flex: 1 1 0;
  min-height: 0;
  width: 100%;
}
.lk-result__actions {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: lk.fl(20px, 12px);

  .lk-btn {
    justify-content: center;
  }
  .lk-btn:disabled {
    opacity: 0.35;
    cursor: default;
  }
}
.lk-result__secondary {
  display: flex;
  flex-direction: column;
  gap: inherit;

  :deep(.lk-btn) {
    justify-content: center;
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
// short landscape screens: no QR caption, tighter buttons
@media (orientation: landscape) and (max-height: 760px) {
  .lk-result__qr {
    min-height: 96px;

    figcaption {
      display: none;
    }
  }
  .lk-result__actions .lk-btn--primary {
    min-height: 64px;
  }
  // "take another" and "delete" side by side, text only: one more row would push the last button off the screen
  .lk-result__secondary--again {
    flex-direction: row;

    :deep(.lk-btn) {
      flex: 1 1 0;
      min-width: 0;
      padding: 0 6px;
      font-size: 13px;
      letter-spacing: 0;
      text-align: center;
    }
    :deep(.q-icon) {
      display: none;
    }
    // hidden by GalleryDetailPage on these screens, for the album's icon buttons
    :deep(.lk-detail__label) {
      display: inline;
    }
  }
}
// portrait: photo on top, title / QR / buttons underneath
@media (orientation: portrait) {
  .lk-result {
    flex-direction: column;
  }
  .lk-result__side {
    flex: 0 0 auto;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
    grid-template-rows: auto minmax(0, 1fr);
    height: 44vh;
  }
  .lk-result__title {
    grid-column: 1 / -1;
  }
  .lk-result__actions {
    margin-top: 0;
    justify-content: flex-end;
  }
}
</style>
