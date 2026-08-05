import { createServerFn } from "@tanstack/react-start";
import { computeVcmIndex, type VcmIndex } from "./vcm-index.server";

export type { VcmIndex };

export const getVcmIndex = createServerFn({ method: "GET" }).handler(
  async (): Promise<VcmIndex | null> => computeVcmIndex(),
);
