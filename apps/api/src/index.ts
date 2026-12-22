import { app } from "./app";
import { env } from "./config/env";

// Loopback only: the provider's licence does not allow serving its data to others.
const { server } = app.listen({ hostname: "127.0.0.1", port: env.port });

if (server) {
  console.log(`API listening on ${server.url.href}`);
  console.log(`OpenAPI reference at ${server.url.href}openapi`);
}
