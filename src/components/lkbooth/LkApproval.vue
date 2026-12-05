<template>
  <section class="lk-approval">
    <div class="lk-approval__photo">
      <img v-if="showImage" :src="`/api/processing/approval/${approvalId}`" alt="" draggable="false" @error="showImage = false" />
      <ItemNotAvailableError v-else />
    </div>
    <aside class="lk-approval__side">
      <p class="lk-approval__pose">{{ $t('LK_POSE_X_OF_Y', { no: numberCapturesTaken, total: totalCapturesToTake }) }}</p>
      <h1 class="lk-approval__title">{{ $t('LK_APPROVAL_QUESTION') }}</h1>
      <button type="button" class="lk-btn lk-btn--primary" @click="call('confirm')">
        <q-icon name="sym_o_check" size="32px" />
        {{ $t('LK_APPROVAL_KEEP') }}
      </button>
      <button type="button" class="lk-btn" @click="call('reject')">
        <q-icon name="sym_o_replay" size="28px" />
        {{ $t('LK_APPROVAL_RETRY') }}
      </button>
      <button type="button" class="lk-btn lk-approval__abort" @click="call('abort')">
        <q-icon name="sym_o_close" size="28px" />
        {{ $t('LK_APPROVAL_ABORT') }}
      </button>
    </aside>
  </section>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { remoteProcedureCall } from '@/util/fetch_api.js'
import ItemNotAvailableError from '@/components/ItemNotAvailableError.vue'

/** LK version of MediaItemApprovalViewer: same RPCs (confirm / reject / abort), one capture shown big. */
const { approvalId } = defineProps<{ approvalId: string; numberCapturesTaken: number; totalCapturesToTake: number }>()

const showImage = ref(true)
watch(
  () => approvalId,
  () => (showImage.value = true)
)
const call = (what: 'confirm' | 'reject' | 'abort') => remoteProcedureCall(`/api/processing/${what}`)
</script>

<style scoped lang="scss">
@use '@/css/lkbooth.scss' as lk;
@use './lk-step.scss';

.lk-approval {
  position: fixed;
  inset: 0;
  display: flex;
  gap: lk.fl(64px);
  padding: lk.fl(48px) lk.fl(64px);
  background: lk.$lk-paper;
  color: lk.$lk-ink;
  font-family: lk.$lk-sans;
}
.lk-approval__photo {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;

  img {
    max-width: 100%;
    max-height: 100%;
    border: lk.$lk-border;
    box-shadow: lk.$lk-shadow;
  }
}
.lk-approval__side {
  flex: 0 0 lk.fl(420px);
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: lk.fl(24px);

  .lk-btn {
    justify-content: center;
  }
}
.lk-approval__pose {
  margin: 0;
  font: 700 lk.fl(24px)/1 lk.$lk-mono;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.lk-approval__title {
  margin: 0 0 lk.fl(24px);
  font: 900 lk.fl(80px)/1 lk.$lk-serif;
  letter-spacing: -0.02em;
  text-transform: uppercase;
}
.lk-approval__abort {
  margin-top: lk.fl(24px);
  box-shadow: none;
  border-color: transparent;
  text-decoration: underline;
}
// portrait: photo on top, choices underneath
@media (orientation: portrait) {
  .lk-approval {
    flex-direction: column;
  }
  .lk-approval__photo {
    min-height: 0;
  }
  .lk-approval__side {
    flex: 0 0 auto;
  }
}
</style>
