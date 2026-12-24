// The API's own pattern (apps/api/src/modules/market/model.ts): one symbol outside it fails a
// whole request.
const SYMBOL = /^[A-Z0-9][A-Z0-9./-]{0,14}$/u;

export const isSymbol = (text: string) => SYMBOL.test(text);
