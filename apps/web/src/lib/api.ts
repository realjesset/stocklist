import { type Treaty, treaty } from '@elysiajs/eden'
import type { App } from '@stocklist/api'
import { type TreatyQueryHelpers, createTreatyQuery } from 'treaty-query'

/** Typed client for the API, served on the web origin under `/api`. */
export const api = treaty<App>(window.location.origin)

/**
 * TanStack Query hooks and helpers over `api`. Hooks (`tq.<route>.get.useQuery()`)
 * need `tq.Provider`; outside React use `tq.createHelpers({ client: api })`.
 */
export const tq = createTreatyQuery<App>()

/** What `tq.createHelpers()` returns: query and mutation options per API route. */
export type ApiHelpers = TreatyQueryHelpers<Treaty.Create<App>>
