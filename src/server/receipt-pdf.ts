import { RECEIPT_COPY, type ReceiptData } from "@/domain/booking-receipt";
import type { Brand } from "@/domain/companies";
import { formatMoney } from "@/domain/invoice";
import {
  COLORS,
  CONTENT_WIDTH,
  MARGIN,
  PAGE,
  createDrawer,
  createPdf,
  drawBrandHeader,
  drawFooter,
  pdfPalette,
  wrap,
} from "@/server/pdf-kit";

export async function renderReceiptPdf(receipt: ReceiptData, brand: Brand, issuedAt: Date): Promise<Uint8Array> {
  const copy = RECEIPT_COPY[receipt.locale];
  const { pdf, regular, bold, supported } = await createPdf(`${copy.title} ${receipt.code}`, issuedAt, brand);
  const palette = pdfPalette(brand);
  let page = pdf.addPage([PAGE.width, PAGE.height]);
  const draw = createDrawer(() => page, regular, supported);

  drawBrandHeader(page, draw, bold, copy.heading, receipt.code, brand);

  let y = PAGE.height - 128;
  draw(copy.hello(receipt.firstName || receipt.customerName), MARGIN, y, { size: 14, font: bold });

  y -= 36;
  const columns = [
    { label: copy.date, value: receipt.dateLabel },
    { label: copy.time, value: receipt.timeLabel },
    { label: copy.code, value: receipt.code },
  ];
  page.drawRectangle({ x: MARGIN, y: y - 34, width: CONTENT_WIDTH, height: 54, color: palette.brandSoft });
  columns.forEach((column, index) => {
    const x = MARGIN + 14 + index * (CONTENT_WIDTH / 3);
    draw(column.label.toUpperCase(), x, y + 2, { size: 7.5, font: bold, color: palette.brand });
    wrap(column.value, bold, 10.5, CONTENT_WIDTH / 3 - 20).forEach((line, lineIndex) =>
      draw(line, x, y - 14 - lineIndex * 13, { size: 10.5, font: bold }),
    );
  });

  y -= 66;
  draw(copy.address.toUpperCase(), MARGIN, y, { size: 7.5, font: bold, color: COLORS.muted });
  for (const line of wrap(receipt.address, regular, 11, CONTENT_WIDTH)) {
    y -= 15;
    draw(line, MARGIN, y, { size: 11 });
  }

  y -= 30;
  draw(copy.services.toUpperCase(), MARGIN, y, { size: 7.5, font: bold, color: COLORS.muted });
  y -= 6;
  for (const line of receipt.lines) {
    if (y < 200) {
      page = pdf.addPage([PAGE.width, PAGE.height]);
      y = PAGE.height - 60;
    }
    y -= 20;
    draw(line.name, MARGIN, y, { size: 12, font: bold });
    draw(formatMoney(line.priceCents), MARGIN + CONTENT_WIDTH, y, { size: 12, font: bold, align: "right" });
    for (const detail of line.details) {
      for (const text of wrap(detail, regular, 9.5, CONTENT_WIDTH - 110)) {
        y -= 13;
        draw(text, MARGIN, y, { size: 9.5, color: COLORS.muted });
      }
    }
    y -= 8;
    page.drawLine({
      start: { x: MARGIN, y },
      end: { x: MARGIN + CONTENT_WIDTH, y },
      thickness: 0.75,
      color: COLORS.hair,
    });
  }

  y -= 32;
  draw(copy.total.toUpperCase(), MARGIN, y + 4, { size: 9, font: bold, color: COLORS.muted });
  draw(formatMoney(receipt.priceCents), MARGIN + CONTENT_WIDTH, y, { size: 22, font: bold, align: "right" });

  y -= 30;
  const statusText = receipt.paid ? copy.paid : copy.pending;
  const statusColor = receipt.paid ? COLORS.success : palette.brand;
  const statusWidth = bold.widthOfTextAtSize(statusText, 8.5) + 20;
  page.drawRectangle({
    x: MARGIN + CONTENT_WIDTH - statusWidth,
    y: y - 6,
    width: statusWidth,
    height: 21,
    borderColor: statusColor,
    borderWidth: 1,
    color: COLORS.white,
  });
  draw(statusText, MARGIN + CONTENT_WIDTH - statusWidth + 10, y + 1, { size: 8.5, font: bold, color: statusColor });

  const contact = [brand.contact.phone, brand.contact.email].filter((value) => value.trim() !== "");
  if (contact.length > 0) {
    y -= 46;
    draw(copy.contact, MARGIN, y, { size: 10, font: bold });
    draw(contact.join("  ·  "), MARGIN, y - 15, { size: 10, color: COLORS.muted });
  }

  drawFooter(page, draw, copy.thanks(brand.name));

  return pdf.save();
}
