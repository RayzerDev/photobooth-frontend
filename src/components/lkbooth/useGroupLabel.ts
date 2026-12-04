import { useI18n } from 'vue-i18n'
import type { LkGroupShape } from './lkbooth'

/** returns a function naming a format group for guests, e.g. "Bande 3 poses" */
export const useGroupLabel = () => {
  const { t } = useI18n()
  return (shape: LkGroupShape): string => {
    switch (shape.kind) {
      case 'photo':
        if (shape.orientation === 'landscape') return t('LK_GROUP_PHOTO_LANDSCAPE')
        if (shape.orientation === 'portrait') return t('LK_GROUP_PHOTO_PORTRAIT')
        return t('LK_GROUP_PHOTO')
      case 'strip':
        return t('LK_GROUP_STRIP', { n: shape.poses }, shape.poses)
      case 'poses':
        return t('LK_GROUP_POSES', { n: shape.poses }, shape.poses)
      default:
        if (shape.type === 'animation') return t('LK_GROUP_GIF')
        if (shape.type === 'video') return t('LK_GROUP_VIDEO')
        if (shape.type === 'multicamera') return t('LK_GROUP_3D')
        return shape.type
    }
  }
}
