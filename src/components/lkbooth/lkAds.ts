/**
 * LK Booth ads shown on the idle screen. Contract (written by the LK Booth agent, may be absent):
 * GET /userdata/lkbooth_ads/ads.json -> { version: string, intervalSec: number, ads: [{ id: string, image: 'lkbooth_ads/<file>.png|jpg|webp', durationSec?: number }] }
 * Images are served at /userdata/<image>; nothing outside lkbooth_ads/ is ever loaded.
 */
export interface LkAd {
  id: string
  url: string
  durationSec: number
}

export interface LkAds {
  intervalSec: number
  ads: LkAd[]
}

const ADS_URL = '/userdata/lkbooth_ads/ads.json'
/** seconds per slide when ads.json gives no interval (or is absent) */
export const LK_IDLE_SLIDE_S = 10
/**
 * QR code of the built-in LK Booth slide: lk_booth's tracked short link for the booth screen (support "borne" in
 * lk_booth src/config/tracked-links.ts), redirected to the home page with utm_source=qr&utm_medium=borne
 */
export const LK_SITE_QR_URL = 'https://lkbooth.fr/go/borne'
/** a plain file name directly in lkbooth_ads/: no sub folder, no '..', image extensions only */
const AD_IMAGE = /^lkbooth_ads\/[A-Za-z0-9][A-Za-z0-9_-]*(\.[A-Za-z0-9_-]+)*\.(png|jpe?g|webp)$/i
const MIN_S = 3
const MAX_S = 300

const seconds = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.min(MAX_S, Math.max(MIN_S, value)) : fallback

/**
 * Parameters
 * - raw: parsed ads.json content (anything)
 *
 * What it does
 * Validates the ads file: version must be a string and ads an array; ads with a missing id or an image outside
 * lkbooth_ads/ are dropped; durations are clamped to 3-300 s (interval defaults to 10 s, an ad's duration to the interval).
 *
 * Output
 * The valid ads, or null when the file is unusable or has no valid ad.
 */
export const parseAds = (raw: unknown): LkAds | null => {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as Record<string, unknown>
  if (typeof data.version !== 'string' || !Array.isArray(data.ads)) return null
  const intervalSec = seconds(data.intervalSec, LK_IDLE_SLIDE_S)
  const ids = new Set<string>()
  const ads = data.ads.flatMap((item: unknown): LkAd[] => {
    if (!item || typeof item !== 'object') return []
    const ad = item as Record<string, unknown>
    if (typeof ad.id !== 'string' || !ad.id || ids.has(ad.id)) return []
    if (typeof ad.image !== 'string' || !AD_IMAGE.test(ad.image)) return []
    ids.add(ad.id)
    return [{ id: ad.id, url: `/userdata/${ad.image}`, durationSec: seconds(ad.durationSec, intervalSec) }]
  })
  return ads.length ? { intervalSec, ads } : null
}

/** loads and validates ads.json; null when missing, invalid or empty (the idle screen then shows only the event) */
export const fetchAds = async (): Promise<LkAds | null> => {
  try {
    const response = await fetch(ADS_URL, { cache: 'no-store' })
    if (!response.ok) return null
    return parseAds(await response.json())
  } catch {
    return null
  }
}
