<template>
  <!-- framed view: the live camera large, cropped like the current pose's slot; the whole frame as a small map beside it -->
  <section v-if="framed" class="lk-capture">
    <div ref="stage" class="lk-capture__stage">
      <div class="lk-capture__frame" :style="frameSize">
        <LkLiveSlot :key="framed.pose" :number="framed.pose + 1" />
      </div>
    </div>
    <aside class="lk-capture__side">
      <p class="lk-capture__pose">{{ $t('LK_POSE_X_OF_Y', { no: framed.pose + 1, total: framed.total }) }}</p>
      <div v-if="framed.total > 1" class="lk-capture__map" :style="{ aspectRatio: framed.choice.aspect }">
        <LkFramePreview :choice="framed.choice" />
      </div>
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
import LkLiveSlot from './LkLiveSlot.vue'
import { actionTypeOf, capturesOf, choiceOf } from './lkbooth'

/**
 * LK view during countdown and capture. For a collage started from this screen (mainStore.lastAction of the same type
 * as jobmodel.typ), the frame is shown with the live camera in the slot of the current pose: camera slots are
 * merge_definition without predefined_image, indexed by number_captures_taken (like the backend's collage.py).
 * Only the current pose is shown large (guests stand far away, the whole frame made them too small to see themselves);
 * the frame stays visible as a small map of the poses.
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
  const pose = Math.min(job.number_captures_taken, total - 1)
  const slot = choice.collage.merge_definition.filter(d => !d.predefined_image)[pose]
  // the photo fills the slot's box (a rotated slot turns the whole box, like CollageCanvas)
  const aspect = slot && slot.width > 0 && slot.height > 0 ? slot.width / slot.height : choice.aspect
  return { choice, total, pose, aspect }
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

// largest box of the pose slot's ratio fitting the stage, with room for the border and shadow
const stage = ref<HTMLElement | null>(null)
const { width, height } = useElementSize(stage)
const frameSize = computed(() => {
  const aspect = framed.value?.aspect ?? 1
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
  position: relative;
  overflow: hidden;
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
.lk-capture__map {
  max-width: 100%;
  max-height: 40vh;
  border: lk.$lk-border;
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
  .lk-capture__map {
    max-height: 20vh;
  }
}
</style>
