import { buildReceipt, type ReceiptLocale } from "@/domain/booking-receipt";
import { DomainError } from "@/domain/appointment-rules";
import { fieldsForService } from "@/domain/appointment-items";
import { getAppointment, type Db } from "@/server/appointments";
import { companyBrand } from "@/server/companies";

export async function getReceipt(db: Db, companyId: string, appointmentId: string) {
  const [row, brand] = await Promise.all([getAppointment(db, companyId, appointmentId), companyBrand(db, companyId)]);
  if (row.status === "cancelled") {
    throw new DomainError("appointment_cancelled", "La cita está cancelada");
  }
  const locale: ReceiptLocale = brand.booking.locale;
  const receipt = buildReceipt(
    {
      code: row.code,
      date: row.date,
      startMin: row.startMin,
      durationMin: row.durationMin,
      priceCents: row.priceCents,
      paymentStatus: row.paymentStatus,
      specs: row.specs,
      customer: row.customer,
      address: row.address,
      service: { name: row.service.name, fields: fieldsForService(row.service) },
      items: row.items.map((item) => ({
        service: { name: item.service.name, fields: fieldsForService(item.service) },
        specs: item.specs,
        vehicle: item.vehicle,
        priceCents: item.priceCents,
      })),
    },
    locale,
  );
  return { receipt, brand };
}
