import { ProviderError } from "../error";

export interface Credentials {
  keyId: string;
  secretKey: string;
}

export const readCredentials = (): Credentials => {
  const keyId = Bun.env.ALPACA_API_KEY_ID ?? "";
  const secretKey = Bun.env.ALPACA_API_SECRET_KEY ?? "";
  if (keyId === "" || secretKey === "") {
    throw new ProviderError(
      "not_configured",
      "Set ALPACA_API_KEY_ID and ALPACA_API_SECRET_KEY in apps/api/.env, then restart the API."
    );
  }
  return { keyId, secretKey };
};
