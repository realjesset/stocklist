import { Elysia } from 'elysia'
import { health } from './modules/health'
import { openapiPlugin } from './openapi'

export const app = new Elysia()
  .use(openapiPlugin)
  .group('/api', (api) => api.use(health))

/** Route types for typed clients (Eden Treaty). Import as a type only. */
export type App = typeof app
