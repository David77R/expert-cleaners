import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { RECEIPT_COPY } from "@/domain/booking-receipt";
import { requireActor } from "@/server/auth";
import { handle } from "@/server/http";
import { renderReceiptPdf } from "@/server/receipt-pdf";
import { getReceipt } from "@/server/receipts";

export function GET(_request: Request, ctx: RouteContext<"/api/appointments/[id]/receipt">) {
  return handle(async () => {
    const { companyId } = await requireActor();
    const { id } = await ctx.params;
    const { receipt, brand } = await getReceipt(getDb(), companyId, id);
    const pdf = await renderReceiptPdf(receipt, brand, new Date());
    return new NextResponse(Buffer.from(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${RECEIPT_COPY[receipt.locale].fileName}-${receipt.code}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  });
}
