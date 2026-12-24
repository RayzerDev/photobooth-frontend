/** looks offered on the result screen, by backend filter name (PATCH /api/filter); the first one is the photo as taken */
export const LK_FILTERS = ['original', 'FilterPilgram2.inkwell', 'FilterPilgram2.reyes'] as const
export type LkFilter = (typeof LK_FILTERS)[number]
