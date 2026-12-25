import { useEffect, useRef, useState } from "react";

import { findSamples } from "./samples";

/** The search on the phone, apart from how it looks. The field has the focus from the start. */
export const useSampleSearch = () => {
  const fieldRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const found = findSamples(query);

  useEffect(() => {
    fieldRef.current?.focus({ preventScroll: true });
  }, []);

  return {
    fieldRef,
    found,
    query,
    /** For those who cannot see the list. */
    said: found.length === 1 ? "1 result" : `${found.length} results`,
    setQuery,
  };
};
