import type { AddressSnapshot, ServiceField } from "@/db/schema";
import { formatMinutes } from "@/domain/appointment-rules";
import { BOOKING_COPY } from "@/domain/booking-copy";
import { describeSpecs, formatAddress } from "@/domain/invoice";
import { isVehicleSize } from "@/domain/vehicles";

export type ReceiptLocale = "es" | "en";

export const RECEIPT_COPY = {
  en: {
    title: "Booking confirmation",
    heading: "BOOKING CONFIRMATION",
    hello: (name: string) => `Hi ${name}, your appointment is booked.`,
    date: "Date",
    time: "Time",
    code: "Booking #",
    address: "Service address",
    services: "Services",
    vehicle: "Vehicle",
    total: "Total",
    paid: "PAID",
    pending: "PAYMENT DUE AT SERVICE",
    contact: "Questions or changes?",
    thanks: (brand: string) => `Thank you for choosing ${brand}.`,
    fileName: "booking",
    dateLocale: "en-US",
  },
  es: {
    title: "Comprobante de cita",
    heading: "COMPROBANTE DE CITA",
    hello: (name: string) => `Hola ${name}, tu cita quedó agendada.`,
    date: "Fecha",
    time: "Hora",
    code: "Cita #",
    address: "Dirección del servicio",
    services: "Servicios",
    vehicle: "Vehículo",
    total: "Total",
    paid: "PAGADO",
    pending: "PAGO AL MOMENTO DEL SERVICIO",
    contact: "¿Dudas o cambios?",
    thanks: (brand: string) => `Gracias por confiar en ${brand}.`,
    fileName: "comprobante",
    dateLocale: "es-US",
  },
} as const;

export type ReceiptVehicle = {
  make: string;
  model: string;
  year: number | null;
  color: string;
  size: string;
};

export type ReceiptSource = {
  code: string;
  date: string;
  startMin: number;
  durationMin: number;
  priceCents: number;
  paymentStatus: "unpaid" | "paid";
  specs: Record<string, string | number>;
  customer: { firstName: string; lastName: string };
  address: Pick<AddressSnapshot, "line1" | "unit" | "city" | "state" | "zip">;
  service: { name: string; fields: readonly ServiceField[] };
  items: {
    service: { name: string; fields: readonly ServiceField[] };
    specs: Record<string, string | number>;
    vehicle: ReceiptVehicle | null;
    priceCents: number;
  }[];
};

export type ReceiptLine = { name: string; details: string[]; priceCents: number };

export type ReceiptData = {
  locale: ReceiptLocale;
  code: string;
  customerName: string;
  firstName: string;
  dateLabel: string;
  timeLabel: string;
  address: string;
  lines: ReceiptLine[];
  priceCents: number;
  paid: boolean;
};

export function describeVehicle(vehicle: ReceiptVehicle, locale: ReceiptLocale): string {
  const name = [vehicle.year ? String(vehicle.year) : "", vehicle.make, vehicle.model]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ");
  const size = isVehicleSize(vehicle.size) ? BOOKING_COPY[locale].sizes[vehicle.size] : "";
  return [name, vehicle.color.trim(), size].filter(Boolean).join(" · ");
}

export function buildReceipt(source: ReceiptSource, locale: ReceiptLocale): ReceiptData {
  const copy = RECEIPT_COPY[locale];
  const items =
    source.items.length > 0
      ? source.items
      : [{ service: source.service, specs: source.specs, vehicle: null, priceCents: source.priceCents }];
  const lines = items.map((item) => ({
    name: item.service.name,
    details: [
      ...(item.vehicle ? [`${copy.vehicle}: ${describeVehicle(item.vehicle, locale)}`] : []),
      ...describeSpecs(item.specs, item.service.fields).map((spec) => `${spec.label}: ${spec.value}`),
    ],
    priceCents: item.priceCents,
  }));
  const dateLabel = new Intl.DateTimeFormat(copy.dateLocale, {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${source.date}T12:00:00Z`));
  return {
    locale,
    code: source.code,
    customerName: `${source.customer.firstName} ${source.customer.lastName}`.trim(),
    firstName: source.customer.firstName.trim(),
    dateLabel: dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1),
    timeLabel: `${formatMinutes(source.startMin)} – ${formatMinutes(source.startMin + source.durationMin)}`,
    address: formatAddress(source.address),
    lines,
    priceCents: source.priceCents,
    paid: source.paymentStatus === "paid",
  };
}
