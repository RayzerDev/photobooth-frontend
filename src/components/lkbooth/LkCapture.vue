<template>
  <!-- framed view: the live camera fullscreen, zoomed on what the current pose will print; pose, map and countdown over it -->
  <section v-if="framed" class="lk-capture">
    <LkLiveFull :aspect="framed.aspect" />
    <div class="lk-capture__info">
      <p v-if="framed.total > 1" class="lk-capture__pose">{{ $t('LK_POSE_X_OF_Y', { no: framed.pose + 1, total: framed.total }) }}</p>
      <div v-if="framed.total > 1" class="lk-capture__map" :style="{ aspectRatio: framed.choice.aspect }">
        <LkFramePreview :choice="framed.choice" />
      </div>
    </div>
    <LkCountdown v-if="countdown" :key="countdownKey" v-bind="countdown" class="lk-capture__countdown" />
  </section>

  <!-- upstream view (fullscreen liveview, native frame overlay) when the running action is not known for sure -->
  <div v-else class="lk-capture-overlay">
    <p v-if="poseLabel" class="lk-capture__pose lk-capture__pose--boxed">{{ poseLabel }}</p>
    <LkCountdown v-if="countdown" :key="countdownKey" v-bind="countdown" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useMainStore } from '@/stores/main-store'
import { useStateStore } from '@/stores/state-store'
import { useConfigurationStore } from '@/stores/configuration-store'
import LkCountdown from './LkCountdown.vue'
import LkFramePreview from './LkFramePreview.vue'
import LkLiveFull from './LkLiveFull.vue'
import { actionTypeOf, capturesOf, choiceOf } from './lkbooth'

/**
 * LK view during countdown and capture. For a collage started from this screen (mainStore.lastAction of the same type
 * as jobmodel.typ), the frame is shown with the live camera in the slot of the current pose: camera slots are
 * merge_definition without predefined_image, indexed by number_captures_taken (like the backend's collage.py).
 * The camera fills the screen, zoomed on what the current pose will print (guests stand far away and must see
 * themselves large); the frame stays visible as a small map of the poses.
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
</script>

<style scoped lang="scss">
@use '@/css/lkbooth.scss' as lk;

.lk-capture {
  position: fixed;
  inset: 0;
  background: #000;
  color: lk.$lk-paper;
}
.lk-capture__info {
  position: absolute;
  top: lk.fl(40px);
  left: lk.fl(40px);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: lk.fl(20px);
  pointer-events: none;
}
.lk-capture__pose {
  margin: 0;
  padding: lk.fl(14px) lk.fl(26px) lk.fl(10px);
  background: rgba(0, 0, 0, 0.55);
  font: 900 lk.fl(64px)/1 lk.$lk-serif;
  letter-spacing: -0.02em;
  text-transform: uppercase;
}
.lk-capture__map {
  width: lk.fl(200px);
  max-height: 32vh;
  border: 2px solid rgba(255, 255, 255, 0.85);
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.45);
}
.lk-capture__countdown {
  position: absolute;
  right: lk.fl(40px);
  bottom: lk.fl(40px);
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
  color: lk.$lk-ink;
  font-size: lk.fl(56px);
}
</style>
