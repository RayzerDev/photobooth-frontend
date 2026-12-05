<template>
  <div class="lk-brand">
    <div class="lk-brand__copy">
      <LkLogo class="lk-brand__logo" />
      <p class="lk-brand__title">{{ $t('LK_BRAND_TITLE') }}</p>
      <p class="lk-brand__subtitle">{{ $t('LK_BRAND_SUBTITLE') }}</p>
      <p class="lk-brand__site">lkbooth.fr</p>
    </div>
    <figure class="lk-brand__qr">
      <qrcode-vue :value="LK_SITE_QR_URL" :margin="0" :size="420" level="M" render-as="svg" class="lk-brand__code" />
      <figcaption>{{ $t('LK_BRAND_SCAN') }}</figcaption>
    </figure>
  </div>
</template>

<script setup lang="ts">
import QrcodeVue from 'qrcode.vue'
import LkLogo from './LkLogo.vue'
import { LK_SITE_QR_URL } from './lkAds'

/** Built-in LK Booth slide of the idle screen (always present, ads.json or not): pitch, site and a tracked QR code. */
</script>

<style scoped lang="scss">
@use '@/css/lkbooth.scss' as lk;

.lk-brand {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: lk.fl(96px);
  padding: lk.fl(80px) lk.fl(120px) lk.fl(260px);
  background: lk.$lk-paper;
  color: lk.$lk-ink;
  text-align: left;
}
.lk-brand__logo {
  font-size: lk.fl(40px);
}
.lk-brand__title {
  margin: lk.fl(56px) 0 0;
  font: 900 lk.fl(136px)/0.95 lk.$lk-serif;
  letter-spacing: -0.03em;
  text-transform: uppercase;
}
.lk-brand__subtitle {
  margin: lk.fl(32px) 0 0;
  font: 700 lk.fl(44px)/1.15 lk.$lk-sans;
}
.lk-brand__site {
  display: inline-block;
  margin: lk.fl(40px) 0 0;
  padding: lk.fl(10px) lk.fl(18px) 8px;
  border: lk.$lk-border;
  background: #fcd34d;
  font: 700 lk.fl(40px)/1 lk.$lk-mono;
}
.lk-brand__qr {
  margin: 0;
  padding: lk.fl(28px) lk.fl(28px) lk.fl(20px);
  border: 3px solid lk.$lk-ink;
  background: lk.$lk-paper;
  box-shadow: 12px 12px 0 lk.$lk-ink;

  figcaption {
    margin-top: lk.fl(18px);
    font: 700 lk.fl(26px)/1 lk.$lk-mono;
    letter-spacing: 0.04em;
    text-align: center;
    text-transform: uppercase;
  }
}
.lk-brand__code {
  display: block;
  width: lk.fl(420px);
  height: lk.fl(420px);
}
</style>
