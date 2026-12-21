import { app } from './app'
import { env } from './config/env'

app.listen(env.port)

console.log(`API listening on ${app.server?.url}`)
console.log(`OpenAPI reference at ${app.server?.url}openapi`)
