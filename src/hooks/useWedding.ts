import { useContext } from "react";
import { WeddingContext, type WeddingContextValue } from "./WeddingContext";

export function useWedding(): WeddingContextValue {
  const ctx = useContext(WeddingContext);
  if (!ctx) throw new Error("useWedding must be used inside <WeddingProvider>");
  return ctx;
}
