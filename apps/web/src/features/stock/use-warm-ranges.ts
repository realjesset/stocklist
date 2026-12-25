import { useEffect } from "react";

import { historyQuery } from "@/lib/api/queries";
import { queryClient } from "@/lib/api/query-client";

import { rangesShown } from "./view";

/** The page itself comes first, and whoever scrolls through a list is past it by then. */
const REST_MS = 600;

/** Whether the browser was told to load as little as it can. */
const isSaving = () =>
  "connection" in navigator &&
  typeof navigator.connection === "object" &&
  navigator.connection !== null &&
  "saveData" in navigator.connection &&
  navigator.connection.saveData === true;

/**
 * Loads the bars of the other ranges ahead, one request after the other, so that choosing one
 * shows it at once. `blocks` are the stocks of each request, none for not yet: the same array for
 * as long as they are the same.
 */
export const useWarmRanges = (blocks: readonly (readonly string[])[]) => {
  useEffect(() => {
    let isOn = true;
    const warm = async () => {
      const queries = blocks.flatMap((block) =>
        rangesShown().map((range) => historyQuery(block, range))
      );
      for (const query of queries) {
        if (!isOn) {
          return;
        }
        try {
          // One at a time, on purpose: what is asked for by a press goes first.
          // oxlint-disable-next-line no-await-in-loop
          await queryClient.query(query);
        } catch {
          // Whoever chooses that range asks again, and is told if it fails.
          return;
        }
      }
    };
    const timer =
      blocks.length === 0 || isSaving()
        ? undefined
        : window.setTimeout(() => {
            void warm();
          }, REST_MS);
    return () => {
      isOn = false;
      window.clearTimeout(timer);
    };
  }, [blocks]);
};
