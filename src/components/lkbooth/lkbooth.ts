import { isEmpty } from 'lodash'
import type { GroupActions, ShareConfigurationSet } from '@/dto/generated'
import type { TriggerSchema } from '@/types/trigger-schema'
import { type CollageProcessing, userfileUrl } from '@/components/collage/collage'

/** seconds without interaction on the format / frame steps before going back to the attract screen */
export const LK_CHOOSER_IDLE_S = 45
/** seconds without interaction on the home screen before the fullscreen idle screen (branding + ads) shows */
export const LK_IDLE_ATTRACT_S = 60
/** seconds before the result screen goes back home when uisettings.AUTOCLOSE_NEW_ITEM_ARRIVED is not set */
export const LK_RESULT_RETURN_S = 60

/**
 * Parameters
 * - color: CSS hex colour (#rgb or #rrggbb), the event accent (uisettings.PRIMARY_COLOR)
 *
 * What it does
 * Picks the text colour readable on the accent: black on light accents (relative luminance > 0.6), else white.
 *
 * Output
 * '#000' or '#fff' ('#fff' when the colour cannot be read).
 */
export const onAccentColor = (color: string): '#000' | '#fff' => {
  let hex = color.trim().replace(/^#/, '')
  if (/^[0-9a-f]{3}$/i.test(hex)) hex = hex.replace(/./g, c => c + c)
  if (!/^[0-9a-f]{6}$/i.test(hex)) return '#fff'
  const [r, g, b] = [0, 2, 4].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.6 ? '#000' : '#fff'
}

/** one choice (= one action), built from a visible trigger and its action config */
export type LkChoice =
  | { kind: 'collage'; trigger: TriggerSchema; aspect: number; collage: CollageProcessing }
  | { kind: 'image'; trigger: TriggerSchema; aspect: number; frameUrl: string | null }
  | { kind: 'other'; trigger: TriggerSchema; aspect: number; type: string }

/** how a group of choices is drawn and named on the format step */
export type LkGroupShape =
  | { kind: 'photo'; orientation: 'landscape' | 'portrait' | null }
  | { kind: 'strip'; poses: number }
  | { kind: 'poses'; poses: number }
  | { kind: 'other'; type: string }

/** choices sharing the same output format */
export interface LkGroup {
  key: string
  shape: LkGroupShape
  choices: LkChoice[]
}

const LANDSCAPE = 3 / 2
/** a collage this much taller than wide (or wider than tall) is a strip */
const STRIP_RATIO = 2

/** an aspect ratio (width / height) this narrow or wide is a strip: one DNP print is a sheet cut into 2 identical strips */
export const isStripAspect = (aspect: number) => Math.max(aspect, 1 / aspect) >= STRIP_RATIO

/** natural size of frame images, loaded at runtime because the config only holds the file path */
export type ImageSizes = Record<string, { width: number; height: number }>

/**
 * Parameters
 * - actions: configuration.actions
 * - triggers: triggers built by IndexPage, same as FrontpageTriggerButtons gets
 * - frameSizes: natural sizes of image frames already loaded (url -> size)
 *
 * What it does
 * Keeps the triggers FrontpageTriggerButtons would show and attaches what is needed to preview each one.
 *
 * Output
 * One LkChoice per visible trigger, in trigger order.
 */
export const buildChoices = (actions: GroupActions, triggers: TriggerSchema[], frameSizes: ImageSizes = {}): LkChoice[] =>
  triggers.filter(t => t.show_button && !(isEmpty(t.title) && isEmpty(t.icon))).map(t => choiceOf(actions, t, frameSizes))

/**
 * Parameters
 * - actions: configuration.actions
 * - trigger: one trigger (visible or not)
 * - frameSizes: natural sizes of image frames already loaded (url -> size)
 *
 * What it does
 * Attaches to a trigger what is needed to preview its action.
 *
 * Output
 * The LkChoice of the trigger.
 */
export const choiceOf = (actions: GroupActions, trigger: TriggerSchema, frameSizes: ImageSizes = {}): LkChoice => {
  const type = actionTypeOf(trigger)
  if (type === 'collage') {
    const collage = actions.collage[trigger.config_index]?.processing
    if (collage) return { kind: 'collage', trigger, collage, aspect: (collage.canvas_width || 1) / (collage.canvas_height || 1) }
  }
  if (type === 'image') {
    const frame = actions.image[trigger.config_index]?.processing.img_frame
    const frameUrl = frame?.enable ? userfileUrl(frame.image) : null
    const size = frameUrl ? frameSizes[frameUrl] : undefined
    return { kind: 'image', trigger, frameUrl, aspect: size ? size.width / size.height : LANDSCAPE }
  }
  return { kind: 'other', trigger, type, aspect: LANDSCAPE }
}

/** action type of a trigger: 'actions/collage' -> 'collage' (same names as jobmodel.typ) */
export const actionTypeOf = (trigger: TriggerSchema) => trigger.action.replace(/^actions\//, '')

/** urls of image frames whose size decides their orientation */
export const frameUrlsOf = (choices: LkChoice[]): string[] => choices.flatMap(c => (c.kind === 'image' && c.frameUrl ? [c.frameUrl] : []))

export const capturesOf = (collage: CollageProcessing) => collage.merge_definition.filter(d => !d.predefined_image).length

const shapeOf = (choice: LkChoice, frameSizes: ImageSizes): LkGroupShape => {
  if (choice.kind === 'collage') {
    const poses = capturesOf(choice.collage)
    return isStripAspect(choice.aspect) ? { kind: 'strip', poses } : { kind: 'poses', poses }
  }
  if (choice.kind === 'image') {
    // orientation only when the frame's size is known, never guessed
    const size = choice.frameUrl ? frameSizes[choice.frameUrl] : undefined
    const orientation = size ? (size.width >= size.height ? 'landscape' : 'portrait') : null
    return { kind: 'photo', orientation }
  }
  return { kind: 'other', type: choice.type }
}

const keyOf = (shape: LkGroupShape) => {
  switch (shape.kind) {
    case 'photo':
      return `photo-${shape.orientation ?? 'any'}`
    case 'strip':
    case 'poses':
      return `${shape.kind}-${shape.poses}`
    default:
      return `other-${shape.type}`
  }
}

/**
 * Parameters
 * - choices: visible choices from buildChoices
 * - frameSizes: natural sizes of image frames (url -> size)
 *
 * What it does
 * Groups the choices by output format: single photo (split by orientation when known), collage strip or collage by number
 * of captured poses, then other action types (animation, video...).
 *
 * Output
 * Groups in order of first appearance, each with its choices in trigger order.
 */
export const groupChoices = (choices: LkChoice[], frameSizes: ImageSizes): LkGroup[] => {
  const groups = new Map<string, LkGroup>()
  choices.forEach(choice => {
    const shape = shapeOf(choice, frameSizes)
    const key = keyOf(shape)
    if (!groups.has(key)) groups.set(key, { key, shape, choices: [] })
    groups.get(key)!.choices.push(choice)
  })
  return [...groups.values()]
}

/**
 * Parameters
 * - captureNumber: 1-based number of the pose
 *
 * What it does
 * Draws an empty, numbered photo slot (light grey, big number) used instead of sample photos in previews.
 *
 * Output
 * A data: URL of an SVG image.
 */
export const emptySlotImage = (captureNumber: number): string => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="1000" viewBox="0 0 1500 1000">
<rect width="1500" height="1000" fill="#e6e6e6"/>
<text x="750" y="640" font-family="Georgia, serif" font-size="420" font-weight="900" text-anchor="middle" fill="#000" fill-opacity="0.22">${captureNumber}</text>
</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

/**
 * Parameters
 * - action: one share action of configuration.share.actions
 *
 * What it does
 * Tells a print action from other share actions (mail, upload...): its command uses the printer name or lp/lpr,
 * or its button shows the print icon.
 *
 * Output
 * true for a print action.
 */
export const isPrintAction = (action: ShareConfigurationSet): boolean => {
  const command = action.processing.share_command ?? ''
  return command.includes('{printer_name}') || /^\s*lpr?\b/.test(command) || action.trigger.ui_trigger.icon === 'print'
}
