<template>
  <button type="button" class="lk-idle" @click="emit('wake')">
    <Transition name="lk-idle-fade">
      <span v-if="slide.kind === 'event'" key="event" class="lk-idle__slide lk-idle__event">
        <LkLiveBackdrop />
        <span class="lk-idle__card">
          <span class="lk-idle__stripe" aria-hidden="true" />
          <!-- admin-written welcome text (same uisettings text as the upstream frontpage) -->
          <!-- eslint-disable-next-line vue/no-v-html -->
          <span class="lk-idle__welcome" v-html="welcome" />
        </span>
      </span>
      <LkBrandSlide v-else-if="slide.kind === 'brand'" key="brand" class="lk-idle__slide" />
      <span v-else :key="slide.ad.id" class="lk-idle__slide lk-idle__ad">
        <span class="lk-idle__frame">
          <img :src="slide.ad.url" alt="" draggable="false" @error="dropAd(slide.ad.id)" />
          <span class="lk-idle__tag">LK Booth</span>
        </span>
      </span>
    </Transition>

    <span class="lk-idle__band">
      <span class="lk-idle__mark" aria-hidden="true" />
      <span class="lk-idle__text">{{ $t('LK_TOUCH_TO_START') }}</span>
    </span>
  </button>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useConfigurationStore } from '@/stores/configuration-store'
import LkBrandSlide from './LkBrandSlide.vue'
import LkLiveBackdrop from './LkLiveBackdrop.vue'
import { type LkAd, type LkAds, LK_IDLE_SLIDE_S, fetchAds } from './lkAds'

/**
 * Fullscreen idle screen of the LK guest UI, never showing guest photos. Rotation: event welcome (white card over the
 * blurred liveview) -> built-in LK Booth slide (pitch + tracked QR code) -> ads from /userdata/lkbooth_ads/ads.json,
 * then again. Any tap emits wake.
 */
const emit = defineEmits<{ wake: [] }>()
const configurationStore = useConfigurationStore()
const welcome = computed(() => configurationStore.configuration.uisettings.FRONTPAGE_TEXT?.trim() ?? '')
// visible text left once tags, spaces and emoji are removed: without it (no event assigned) there is no event slide
const hasWelcomeText = computed(() => {
  const text = new DOMParser().parseFromString(welcome.value, 'text/html').body.textContent ?? ''
  return /\S/.test(text.replace(/\p{Extended_Pictographic}|\p{Emoji_Modifier}|‍|️/gu, ''))
})

type Slide = { kind: 'event' } | { kind: 'brand' } | { kind: 'ad'; ad: LkAd }
const ads = ref<LkAds | null>(null)
const slides = computed<Slide[]>(() => [
  ...(hasWelcomeText.value ? [{ kind: 'event' as const }] : []),
  { kind: 'brand' },
  ...(ads.value?.ads ?? []).map(ad => ({ kind: 'ad' as const, ad })),
])
const index = ref(0)
const slide = computed<Slide>(() => slides.value[index.value % slides.value.length]!)

let timer = 0
const schedule = () => {
  clearTimeout(timer)
  // a single slide stays put, no fade into itself
  if (slides.value.length < 2) return
  const s = slide.value
  const seconds = s.kind === 'ad' ? s.ad.durationSec : (ads.value?.intervalSec ?? LK_IDLE_SLIDE_S)
  timer = window.setTimeout(() => {
    index.value = (index.value + 1) % slides.value.length
    schedule()
  }, seconds * 1000)
}

// an ad image that fails to load is skipped for this session
const dropAd = (id: string) => {
  if (!ads.value) return
  const rest = ads.value.ads.filter(ad => ad.id !== id)
  ads.value = rest.length ? { ...ads.value, ads: rest } : null
  index.value = 0
}
watch(slides, schedule)

onMounted(async () => {
  schedule()
  ads.value = await fetchAds()
})
onBeforeUnmount(() => clearTimeout(timer))
</script>

<style scoped lang="scss">
@use '@/css/lkbooth.scss' as lk;

// room kept at the bottom for the "touch to start" band
$band-room: lk.fl(220px);

.lk-idle {
  position: fixed;
  inset: 0;
  z-index: 3000;
  display: block;
  padding: 0;
  border: 0;
  background: lk.$lk-ink;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  &:focus-visible .lk-idle__band {
    outline: 3px solid lk.$lk-accent;
    outline-offset: 6px;
  }
}
.lk-idle__slide {
  position: absolute;
  inset: 0;
  display: flex;
}

// event: white card with a hard shadow and the accent as a side stripe, over the blurred liveview
.lk-idle__event {
  align-items: center;
  justify-content: center;
  padding: lk.fl(80px) lk.fl(120px) $band-room;
}
.lk-idle__card {
  position: relative;
  display: flex;
  max-width: lk.fl(1500px);
  border: 3px solid lk.$lk-ink;
  background: lk.$lk-paper;
  color: lk.$lk-ink;
  box-shadow: 14px 14px 0 lk.$lk-ink;
}
.lk-idle__stripe {
  flex: 0 0 lk.fl(40px);
  border-right: 3px solid lk.$lk-ink;
  background: lk.$lk-accent;
}
.lk-idle__welcome {
  padding: lk.fl(64px) lk.fl(80px) lk.fl(56px);
  text-align: left;
  font: 900 lk.fl(104px)/1 lk.$lk-serif;
  letter-spacing: -0.02em;
  overflow-wrap: anywhere;

  // the admin's html keeps its structure but takes the LK type, black on the white card
  :deep(*) {
    position: static !important;
    margin: 0;
    font-family: inherit !important;
    color: inherit !important;
    text-shadow: none !important;
    line-height: 1.05;
    letter-spacing: -0.01em;
  }
}

// uploaded ad: the image itself sizes its frame, so there are no letterbox bars whatever its ratio
.lk-idle__ad {
  align-items: center;
  justify-content: center;
  padding: lk.fl(64px) lk.fl(96px) $band-room;
  background-color: #f2f2f2;
  background-image: radial-gradient(rgba(0, 0, 0, 0.12) 2px, transparent 2.5px);
  background-size: 28px 28px;
}
.lk-idle__frame {
  position: relative;
  display: block;
  border: 3px solid lk.$lk-ink;
  background: lk.$lk-paper;
  box-shadow: 14px 14px 0 lk.$lk-ink;

  img {
    display: block;
    max-width: calc(100vw - lk.fl(192px) - 6px);
    max-height: calc(100vh - 64px - #{$band-room} - 6px);
  }
}
.lk-idle__tag {
  position: absolute;
  top: -3px;
  left: -3px;
  padding: 8px lk.fl(12px) 6px;
  background: lk.$lk-ink;
  color: lk.$lk-paper;
  font: 700 lk.fl(18px)/1 lk.$lk-mono;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.lk-idle__band {
  position: absolute;
  left: 50%;
  bottom: lk.fl(64px);
  z-index: 1;
  display: flex;
  align-items: stretch;
  transform: translateX(-50%);
  border: 3px solid lk.$lk-ink;
  background: lk.$lk-paper;
  color: lk.$lk-ink;
  box-shadow: 8px 8px 0 lk.$lk-ink;
}
.lk-idle__mark {
  width: 56px;
  border-right: 3px solid lk.$lk-ink;
  background: lk.$lk-accent;
}
.lk-idle__text {
  padding: lk.fl(24px) lk.fl(40px) lk.fl(20px);
  font: 900 lk.fl(64px)/1 lk.$lk-serif;
  letter-spacing: -0.02em;
  text-transform: uppercase;
  white-space: nowrap;
}
.lk-idle-fade-enter-active,
.lk-idle-fade-leave-active {
  transition: opacity 600ms ease;
}
.lk-idle-fade-enter-from,
.lk-idle-fade-leave-to {
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .lk-idle-fade-enter-active,
  .lk-idle-fade-leave-active {
    transition: none;
  }
}
</style>
