import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { requireActor } from "@/server/auth";
import { handle } from "@/server/http";
import { renderReceiptImage } from "@/server/receipt-image";
import { getReceipt } from "@/server/receipts";

export function GET(request: Request, ctx: RouteContext<"/api/appointments/[id]/receipt/image">) {
  return handle(async () => {
    const { companyId } = await requireActor();
    const { id } = await ctx.params;
    const { receipt, brand } = await getReceipt(getDb(), companyId, id);
    const image = await renderReceiptImage(receipt, brand, new URL(request.url).origin);
    return new NextResponse(await image.arrayBuffer(), {
      headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store" },
    });
  });
}
