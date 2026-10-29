"use server";

import { revalidatePath } from "next/cache";
import { type ActionResult, fail } from "@/lib/action-result";
import { db } from "@/lib/db";
import { idSchema } from "@/lib/validation";
import { getAdmin } from "../guard";

export async function markOrderShipped(orderId: unknown): Promise<ActionResult> {
  if (!(await getAdmin())) return fail("You need to be an admin to do that.");
  const parsed = idSchema.safeParse(orderId);
  if (!parsed.success) return fail("Unknown order.");
  const { count } = await db.order.updateMany({
    where: { id: parsed.data, status: "PAID" },
    data: { status: "SHIPPED" },
  });
  if (count === 0) return fail("Only paid orders can be marked as shipped.");
  revalidatePath("/admin/orders");
  return { ok: true, message: "Marked as shipped." };
}
