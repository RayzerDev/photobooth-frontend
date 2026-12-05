<template>
  <!-- framed view: the frame of the running collage with the live camera in the current pose's slot -->
  <section v-if="framed" class="lk-capture">
    <div ref="stage" class="lk-capture__stage">
      <div class="lk-capture__frame" :style="frameSize">
        <LkFramePreview :choice="framed.choice" :live="framed.pose" />
      </div>
    </div>
    <aside class="lk-capture__side">
      <p class="lk-capture__pose">{{ $t('LK_POSE_X_OF_Y', { no: framed.pose + 1, total: framed.total }) }}</p>
      <LkCountdown v-if="countdown" :key="countdownKey" v-bind="countdown" />
    </aside>
  </section>

  <!-- upstream view (fullscreen liveview, native frame overlay) when the running action is not known for sure -->
  <div v-else class="lk-capture-overlay">
    <p v-if="poseLabel" class="lk-capture__pose lk-capture__pose--boxed">{{ poseLabel }}</p>
    <LkCountdown v-if="countdown" :key="countdownKey" v-bind="countdown" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useElementSize } from '@vueuse/core'
import { useI18n } from 'vue-i18n'
import { useMainStore } from '@/stores/main-store'
import { useStateStore } from '@/stores/state-store'
import { useConfigurationStore } from '@/stores/configuration-store'
import LkCountdown from './LkCountdown.vue'
import LkFramePreview from './LkFramePreview.vue'
import { actionTypeOf, capturesOf, choiceOf } from './lkbooth'

/**
 * LK view during countdown and capture. For a collage started from this screen (mainStore.lastAction of the same type
 * as jobmodel.typ), the frame is shown with the live camera in the slot of the current pose: camera slots are
 * merge_definition without predefined_image, indexed by number_captures_taken (like the backend's collage.py).
 * Otherwise the upstream liveview stays visible behind the LK countdown.
 */
const { t } = useI18n()
const mainStore = useMainStore()
const stateStore = useStateStore()
const configurationStore = useConfigurationStore()

const framed = computed(() => {
  const trigger = mainStore.lastAction
  const job = stateStore.jobmodel
  if (!trigger || job.typ !== 'collage' || actionTypeOf(trigger) !== job.typ) return null
  const choice = choiceOf(configurationStore.configuration.actions, trigger)
  if (choice.kind !== 'collage') return null
  const total = capturesOf(choice.collage)
  // a frame whose camera slots do not match the job is not the running action
  if (total < 1 || total !== job.total_captures_to_take) return null
  return { choice, total, pose: Math.min(job.number_captures_taken, total - 1) }
})

const poseLabel = computed(() => {
  const job = stateStore.jobmodel
  if (job.total_captures_to_take <= 1) return null
  return t('LK_POSE_X_OF_Y', { no: Math.min(job.number_captures_taken + 1, job.total_captures_to_take), total: job.total_captures_to_take })
})

const countdown = computed(() =>
  stateStore.isStateCountdown
    ? {
        duration: stateStore.jobmodel.duration,
        messageDuration: configurationStore.configuration.uisettings.TAKEPIC_MSG_TIME,
        messageText: configurationStore.configuration.uisettings.TAKEPIC_MSG_TEXT,
      }
    : null
)
// restart the countdown for each pose
const countdownKey = computed(() => `${stateStore.jobmodel.number_captures_taken}-${stateStore.jobmodel.duration}`)

// largest box of the frame's ratio fitting the stage, with room for the border and shadow
const stage = ref<HTMLElement | null>(null)
const { width, height } = useElementSize(stage)
const frameSize = computed(() => {
  const aspect = framed.value?.choice.aspect ?? 1
  const h = Math.max(0, Math.min(height.value - 16, (width.value - 16) / aspect))
  return { width: `${h * aspect}px`, height: `${h}px` }
})
</script>

<style scoped lang="scss">
@use '@/css/lkbooth.scss' as lk;

.lk-capture {
  position: fixed;
  inset: 0;
  display: flex;
  gap: lk.fl(64px);
  padding: lk.fl(48px) lk.fl(64px);
  background: lk.$lk-paper;
  color: lk.$lk-ink;
}
.lk-capture__stage {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}
.lk-capture__frame {
  border: lk.$lk-border;
  box-shadow: lk.$lk-shadow;
}
.lk-capture__side {
  flex: 0 0 lk.fl(360px);
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: lk.fl(40px);
}
.lk-capture__pose {
  margin: 0;
  font: 900 lk.fl(88px)/1 lk.$lk-serif;
  letter-spacing: -0.02em;
  text-transform: uppercase;
}
.lk-capture-overlay {
  position: fixed;
  right: 64px;
  bottom: lk.fl(64px);
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: lk.fl(24px);
  pointer-events: none;
}
.lk-capture__pose--boxed {
  padding: lk.fl(12px) lk.fl(20px) 8px;
  border: lk.$lk-border;
  background: lk.$lk-paper;
  box-shadow: lk.$lk-shadow;
  font-size: lk.fl(56px);
}
// portrait: frame on top, pose and countdown side by side underneath
@media (orientation: portrait) {
  .lk-capture {
    flex-direction: column;
  }
  .lk-capture__stage {
    min-height: 0;
  }
  .lk-capture__side {
    flex: 0 0 auto;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}
</style>
