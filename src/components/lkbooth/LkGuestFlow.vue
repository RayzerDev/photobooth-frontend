<template>
  <LkFrameCarousel
    v-if="step === 'frame' && group"
    :group="group"
    @choose="choose"
    @back="step = groups.length > 1 ? 'format' : 'attract'"
    @interaction="restart"
  />
  <LkFormatChooser v-else-if="step === 'format'" :groups="groups" @choose="chooseGroup" @back="step = 'attract'" @interaction="restart" />
  <LkAttractScreen v-else @start="start" />
  <LkIdleScreen v-if="showIdle" @wake="showIdle = false" />
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useIdle, useTimeoutFn } from '@vueuse/core'
import { useConfigurationStore } from '@/stores/configuration-store'
import type { TriggerSchema } from '@/types/trigger-schema'
import LkAttractScreen from './LkAttractScreen.vue'
import LkFormatChooser from './LkFormatChooser.vue'
import LkFrameCarousel from './LkFrameCarousel.vue'
import LkIdleScreen from './LkIdleScreen.vue'
import {
  type ImageSizes,
  type LkChoice,
  type LkGroup,
  LK_CHOOSER_IDLE_S,
  LK_IDLE_ATTRACT_S,
  buildChoices,
  frameUrlsOf,
  groupChoices,
} from './lkbooth'

/**
 * LK Booth guest flow shown on the idle frontpage instead of the trigger buttons:
 * attract screen -> format (skipped with a single format) -> frame carousel with live preview (shown even for a single frame) -> action
 * triggered by IndexPage.
 */
const { triggers } = defineProps<{ triggers: TriggerSchema[] }>()
const emit = defineEmits<{ triggerAction: [trigger: TriggerSchema]; idle: [covered: boolean] }>()

const configurationStore = useConfigurationStore()

// frame sizes decide the photo orientation; loaded once per url while the attract screen shows
const frameSizes = ref<ImageSizes>({})
const choices = computed(() => buildChoices(configurationStore.configuration.actions, triggers, frameSizes.value))
watch(
  () => frameUrlsOf(choices.value),
  urls => {
    for (const url of urls) {
      if (frameSizes.value[url]) continue
      const img = new Image()
      img.onload = () => (frameSizes.value = { ...frameSizes.value, [url]: { width: img.naturalWidth, height: img.naturalHeight } })
      img.src = url
    }
  },
  { immediate: true }
)
const groups = computed(() => groupChoices(choices.value, frameSizes.value))

const step = ref<'attract' | 'format' | 'frame'>('attract')
const groupKey = ref<string | null>(null)
const group = computed(() => groups.value.find(g => g.key === groupKey.value))

const { start: restart, stop } = useTimeoutFn(() => (step.value = 'attract'), LK_CHOOSER_IDLE_S * 1000, { immediate: false })
watch(step, value => (value === 'attract' ? stop() : restart()))

// idle screen after LK_IDLE_ATTRACT_S without any input on the home screen; it stays until tapped (its own tap must not
// reach the attract screen below, so it is not hidden on the first pointer event like useIdle would)
const showIdle = ref(false)
const { idle } = useIdle(LK_IDLE_ATTRACT_S * 1000)
watch(idle, value => {
  if (value && step.value === 'attract') showIdle.value = true
})
// the idle screen covers the whole page: IndexPage then closes the liveview, which nobody can see (CPU and heat)
watch(showIdle, value => emit('idle', value))

const choose = (choice: LkChoice) => {
  step.value = 'attract'
  emit('triggerAction', choice.trigger)
}

// the carousel shows even a single frame: the guest previews it live before shooting
const chooseGroup = (g: LkGroup) => {
  groupKey.value = g.key
  step.value = 'frame'
}

const start = () => {
  if (groups.value.length === 1) chooseGroup(groups.value[0]!)
  else if (groups.value.length > 1) step.value = 'format'
}
</script>

<style lang="scss">
@use '@/css/lkbooth.scss' as lk;

// upstream gallery / admin buttons of IndexPage, restyled only while the LK guest UI is on (.lk-guest on the page).
// Opacity is left alone so admin_button_invisible keeps the button invisible but tappable.
.lk-guest {
  #frontpage-button-to-gallery,
  #frontpage-button-to-admin {
    min-height: 64px;
    padding: 0 lk.fl(20px);
    border: lk.$lk-border;
    border-radius: 0;
    background: lk.$lk-paper !important;
    color: lk.$lk-ink !important;
    box-shadow: lk.$lk-shadow;
    backdrop-filter: none;
    font: 700 lk.fl(20px)/1 lk.$lk-mono;
    letter-spacing: 0.04em;
    text-transform: uppercase;

    &::before {
      box-shadow: none;
    }
    .q-focus-helper {
      border-radius: 0;
    }
    .q-icon {
      font-size: lk.fl(32px);
    }
    &:active {
      transform: translate(3px, 3px);
      box-shadow: none;
    }
  }
}
</style>
