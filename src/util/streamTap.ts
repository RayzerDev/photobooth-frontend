import { shallowRef } from 'vue'

/**
 * Shares the frames of the single PreviewStream with other components (LK Booth live slots) without opening a second
 * stream connection: while at least one listener is registered, the stream worker posts a small ImageBitmap copy of
 * the decoded frames (size and rate asked by the listeners, see TapRequest), and the bitmap is handed to every listener
 * synchronously, then closed. The worker already skips frames while the tab is hidden.
 */
type FrameListener = (frame: ImageBitmap) => void

/** what the listeners need: longest side of the copy in px and copies per second */
export interface TapRequest {
  maxSide: number
  fps: number
}

const listeners = new Map<FrameListener, TapRequest>()
/** combined request of all listeners (largest size, highest rate), null when nobody listens; watched by PreviewStream */
export const streamTapRequest = shallowRef<TapRequest | null>(null)

const update = () => {
  const all = [...listeners.values()]
  streamTapRequest.value = all.length ? { maxSide: Math.max(...all.map(r => r.maxSide)), fps: Math.max(...all.map(r => r.fps)) } : null
}

/**
 * Parameters
 * - listener: called with each frame; the bitmap is only valid during the call
 * - request: longest side and rate this listener needs
 *
 * What it does
 * Registers a frame listener.
 *
 * Output
 * A function that unregisters the listener.
 */
export const onStreamFrame = (listener: FrameListener, request: TapRequest) => {
  listeners.set(listener, request)
  update()
  return () => {
    listeners.delete(listener)
    update()
  }
}

/** called by PreviewStream with each frame copy received from the worker */
export const publishStreamFrame = (frame: ImageBitmap) => {
  listeners.forEach((_, listener) => listener(frame))
  frame.close()
}
