/** Prototypes of the pixel skin's getting started. Once one is chosen, the others go. */
export const IDEAS = [
  { id: "city", name: "City" },
  { id: "vending", name: "Vending machine" },
  { id: "blocks", name: "Falling blocks" },
] as const;

export type IdeaId = (typeof IDEAS)[number]["id"];

/** The idea an address asks for, and the first one if it asks for none there is. */
export const ideaOf = (value: unknown): IdeaId =>
  IDEAS.find(({ id }) => id === value)?.id ?? IDEAS[0].id;
