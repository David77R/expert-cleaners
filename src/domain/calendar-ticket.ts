import type { AddressSnapshot, AppointmentStatus, ServiceField } from "@/db/schema";
import { describeDetails, fieldsForService, type ItemDetails } from "@/domain/appointment-items";
import { describeSpecs, formatMoney } from "@/domain/invoice";
import { slugify } from "@/domain/service-rules";
import { checklistProgress, type ChecklistGroup, type ChecklistProgress } from "@/domain/vehicle-care";
import { vehicleName, vehicleSummary, type VehicleLike } from "@/domain/vehicles";

type TicketServiceSource = {
  id: string;
  name: string;
  slug?: string;
  category?: string | null;
  durationMin: number;
  fields: readonly ServiceField[];
  checklist?: readonly ChecklistGroup[];
};

type TicketItemSource = {
  service: TicketServiceSource;
  specs: Record<string, string | number>;
  details?: ItemDetails | null;
  vehicle?: VehicleLike | null;
  priceCents: number;
  checklist?: ChecklistProgress | null;
};

export type TicketAppointmentSource = {
  durationMin: number;
  priceCents: number;
  status: AppointmentStatus;
  paymentStatus: "unpaid" | "paid";
  notes?: string | null;
  specs: Record<string, string | number>;
  address?: Pick<AddressSnapshot, "line1" | "unit" | "city" | "state"> | null;
  service: TicketServiceSource;
  items?: readonly TicketItemSource[];
};

export type TicketItemLine = {
  key: string;
  name: string;
  category: string | null;
  count: number;
  minutes: number;
  priceCents: number;
  vehicle: string | null;
  vehicleShort: string | null;
  details: string[];
};

export type TicketSummary = {
  items: TicketItemLine[];
  sharedVehicle: string | null;
  inlineArticle: string | null;
  address: string | null;
  notes: string | null;
  priceLabel: string | null;
  paymentBadge: "paid" | "unpaid" | null;
  checklistLabel: string | null;
};

export function formatTicketPrice(cents: number): string | null {
  if (cents <= 0) return null;
  if (cents % 100 === 0) {
    return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  }
  return formatMoney(cents);
}

export function shortAddress(
  address: Pick<AddressSnapshot, "line1" | "unit" | "city" | "state"> | null | undefined,
): string | null {
  if (!address) return null;
  const line1 = address.line1.trim();
  const unit = address.unit.trim();
  const city = address.city.trim();
  const state = address.state.trim();
  const street = [line1, unit].filter(Boolean).join(" ");
  if (street && city) return `${street}, ${city}`;
  if (street) return street;
  if (city) return [city, state].filter(Boolean).join(", ");
  return null;
}

export function distinctCategory(name: string, category: string | null | undefined): string | null {
  const clean = (category ?? "").trim();
  if (!clean) return null;
  const nameSlug = slugify(name);
  const catSlug = slugify(clean);
  if (!catSlug || nameSlug.includes(catSlug) || catSlug.includes(nameSlug)) return null;
  const nameWords = new Set(nameSlug.split("-").filter(Boolean));
  const catWords = catSlug.split("-").filter((word) => word.length >= 4);
  if (catWords.length > 0 && catWords.some((word) => nameWords.has(word))) return null;
  return clean;
}

function itemAttributes(item: Pick<TicketItemSource, "service" | "specs" | "details">): string[] {
  const specs = describeSpecs(item.specs, fieldsForService(item.service)).map((spec) => `${spec.label}: ${spec.value}`);
  const details = describeDetails(item.details).map((detail) =>
    detail.label === "Notas" ? detail.value : `${detail.label}: ${detail.value}`,
  );
  return [...specs, ...details];
}

export function ticketSummary(appointment: TicketAppointmentSource): TicketSummary {
  const sourceItems: readonly TicketItemSource[] =
    appointment.items && appointment.items.length > 0
      ? appointment.items
      : [
          {
            service: { ...appointment.service, durationMin: appointment.durationMin },
            specs: appointment.specs,
            details: null,
            vehicle: null,
            priceCents: appointment.priceCents,
            checklist: null,
          },
        ];

  const grouped = new Map<string, TicketItemLine>();
  for (const item of sourceItems) {
    const vehicle = item.vehicle ? vehicleSummary(item.vehicle) : null;
    const vehicleShort = item.vehicle ? vehicleName(item.vehicle) : null;
    const details = itemAttributes(item);
    const key = `${item.service.id}|${vehicle ?? ""}|${details.join("\u001f")}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.count += 1;
      existing.minutes += item.service.durationMin;
      existing.priceCents += item.priceCents;
    } else {
      grouped.set(key, {
        key,
        name: item.service.name,
        category: distinctCategory(item.service.name, item.service.category),
        count: 1,
        minutes: item.service.durationMin,
        priceCents: item.priceCents,
        vehicle,
        vehicleShort,
        details,
      });
    }
  }

  const items = [...grouped.values()];
  const vehicleValues = items.map((line) => line.vehicle).filter((value): value is string => value !== null);
  const uniqueVehicles = [...new Set(vehicleValues)];
  const sharedVehicle =
    items.length > 1 && uniqueVehicles.length === 1 && vehicleValues.length === items.length
      ? uniqueVehicles[0]
      : null;

  const inlineArticle =
    items.find((line) => line.vehicleShort)?.vehicleShort ??
    items.find((line) => line.details.length > 0)?.details[0] ??
    items.find((line) => line.category)?.category ??
    null;

  let checklistTotal = 0;
  let checklistDone = 0;
  for (const item of appointment.items ?? []) {
    if (!item.service.checklist || item.service.checklist.length === 0) continue;
    const progress = checklistProgress(item.service.checklist, item.checklist ?? {});
    checklistTotal += progress.total;
    checklistDone += progress.completed;
  }

  const notes = (appointment.notes ?? "").trim() || null;
  const paymentBadge =
    appointment.paymentStatus === "paid"
      ? "paid"
      : appointment.status === "completed" && appointment.paymentStatus === "unpaid"
        ? "unpaid"
        : null;

  return {
    items,
    sharedVehicle,
    inlineArticle,
    address: shortAddress(appointment.address),
    notes,
    priceLabel: formatTicketPrice(appointment.priceCents),
    paymentBadge,
    checklistLabel: checklistTotal > 0 && checklistDone > 0 ? `${checklistDone}/${checklistTotal}` : null,
  };
}
