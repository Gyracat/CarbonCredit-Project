import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  createOrder,
  createQuote,
  fetchProjectListings,
  findOrderByQuote,
  normalizeOrder,
} from "./carbonmark.server";

export const getCarbonmarkPrice = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) => z.object({ projectKey: z.string().min(1).max(64) }).parse(i))
  .handler(async ({ data }) => {
    try {
      const listings = await fetchProjectListings(data.projectKey);
      return { listings: listings.slice(0, 5) };
    } catch {
      return { listings: [] };
    }
  });

export const createCarbonmarkQuote = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) =>
    z
      .object({
        projectKey: z.string().min(1).max(64),
        tonnes: z.number().positive().max(100),
      })
      .parse(i),
  )
  .handler(async ({ data }) => {
    const listings = await fetchProjectListings(data.projectKey);
    const pick = listings.find((l) => l.supply >= data.tonnes && data.tonnes >= l.minFill);
    if (!pick) {
      throw new Error("No listing has enough supply for that amount. Try a smaller quantity.");
    }
    const q = await createQuote(pick.sourceId, data.tonnes);
    return {
      uuid: String(q.uuid),
      tonnes: Number(q.quantity_tonnes),
      costUsd: Number(q.cost_usdc),
      pricePerTonne: pick.pricePerTonne,
      vintage: pick.vintage,
    };
  });

export const placeCarbonmarkOrder = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) =>
    z
      .object({
        quoteUuid: z.string().uuid(),
        beneficiaryName: z.string().trim().max(120).optional().default(""),
        retirementMessage: z.string().trim().max(300).optional().default(""),
      })
      .parse(i),
  )
  .handler(async ({ data }) => {
    const o = await createOrder({
      quoteUuid: data.quoteUuid,
      beneficiaryName: data.beneficiaryName,
      retirementMessage: data.retirementMessage,
    });
    return normalizeOrder(o);
  });

export const getCarbonmarkOrderStatus = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) => z.object({ quoteUuid: z.string().uuid() }).parse(i))
  .handler(async ({ data }) => {
    try {
      return normalizeOrder(await findOrderByQuote(data.quoteUuid));
    } catch {
      return null;
    }
  });
