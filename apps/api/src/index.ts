import { app } from "./app";
import { env } from "./config/env";

const { server } = app.listen(env.port);

if (server) {
  console.log(`API listening on ${server.url.href}`);
  console.log(`OpenAPI reference at ${server.url.href}openapi`);
}
