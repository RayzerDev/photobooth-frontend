import { ref } from 'vue'

/**
 * Shares the frames of the single PreviewStream with other components (LK Booth live slots) without opening a second
 * stream connection: the stream worker posts a small ImageBitmap copy of each decoded frame while at least one listener
 * is registered, and the bitmap is handed to every listener synchronously, then closed.
 */
type FrameListener = (frame: ImageBitmap) => void

const listeners = new Set<FrameListener>()
/** number of listeners, watched by PreviewStream to switch the worker's tap on and off */
export const streamTapListeners = ref(0)

/**
 * Parameters
 * - listener: called with each frame; the bitmap is only valid during the call
 *
 * What it does
 * Registers a frame listener.
 *
 * Output
 * A function that unregisters the listener.
 */
export const onStreamFrame = (listener: FrameListener) => {
  listeners.add(listener)
  streamTapListeners.value = listeners.size
  return () => {
    listeners.delete(listener)
    streamTapListeners.value = listeners.size
  }
}

/** called by PreviewStream with each frame copy received from the worker */
export const publishStreamFrame = (frame: ImageBitmap) => {
  listeners.forEach(listener => listener(frame))
  frame.close()
}
