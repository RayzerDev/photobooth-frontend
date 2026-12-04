import { computed } from 'vue'
import { useConfigurationStore } from '@/stores/configuration-store'
import { onAccentColor } from './lkbooth'

/**
 * What it does
 * CSS variables of the LK guest UI derived from the event accent (uisettings.PRIMARY_COLOR), to bind on a root element.
 *
 * Output
 * A computed style object with --lk-on-accent (text colour on accent surfaces).
 */
export const useLkTheme = () => {
  const configurationStore = useConfigurationStore()
  return computed(() => ({ '--lk-on-accent': onAccentColor(configurationStore.configuration.uisettings.PRIMARY_COLOR ?? '') }))
}
