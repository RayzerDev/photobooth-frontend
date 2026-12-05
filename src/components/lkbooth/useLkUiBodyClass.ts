import { onUnmounted, watchEffect } from 'vue'
import { useConfigurationStore } from '@/stores/configuration-store'
import '@/css/lkbooth-guest.scss'

// number of mounted users: the next page mounts before the previous one unmounts
let users = 0

/**
 * What it does
 * While the calling guest layout or page is mounted, sets body.lk-ui when uisettings.lkbooth_guest_ui is on, which
 * switches the upstream guest pages, their dialogs and notifications to the LK look (src/css/lkbooth-guest.scss).
 * Removed when the last user unmounts, so the admin pages keep the upstream look.
 *
 * Output
 * None.
 */
export const useLkUiBodyClass = () => {
  const configurationStore = useConfigurationStore()
  users++
  watchEffect(() => document.body.classList.toggle('lk-ui', configurationStore.configuration.uisettings.lkbooth_guest_ui === true))
  onUnmounted(() => {
    users--
    if (users === 0) document.body.classList.remove('lk-ui')
  })
}
