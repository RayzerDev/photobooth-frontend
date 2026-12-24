import { ref, watch } from 'vue'
import type { MediaitemPublic } from '@/dto/generated'
import { isPrintableImage } from '@/util/media_is_type'
import { isStripAspect } from './lkbooth'

/**
 * Parameters
 * - item: getter of the media item shown (null while none)
 *
 * What it does
 * Tells whether the item is a strip sheet, from its thumbnail's ratio (same rule as the format chooser groups).
 *
 * Output
 * A ref, false until the thumbnail is loaded.
 */
export const useIsStrip = (item: () => MediaitemPublic | null | undefined) => {
  const isStrip = ref(false)
  watch(
    () => {
      const it = item()
      return it && isPrintableImage(it.processed) ? `/media/thumbnail/${it.id}?${it.revision}` : null
    },
    (url, previous) => {
      // same photo with another look (new revision): its shape does not change, no flash to a single strip
      if (url?.split('?')[0] !== previous?.split('?')[0]) isStrip.value = false
      if (!url) return
      const img = new Image()
      img.onload = () => (isStrip.value = img.src.endsWith(url) && isStripAspect(img.naturalWidth / (img.naturalHeight || 1)))
      img.src = url
    },
    { immediate: true }
  )
  return isStrip
}
