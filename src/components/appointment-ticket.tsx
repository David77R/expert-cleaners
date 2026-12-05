import Link from "next/link";
import type { CSSProperties } from "react";
import { serviceLabel } from "@/domain/appointment-items";
import { appointmentNeedsPickup } from "@/domain/pickup";
import { blocksOverlap, formatMinutes } from "@/domain/appointment-rules";
import { ticketSummary } from "@/domain/calendar-ticket";
import { formatDayLabel, formatDuration, formatRange, initialsOf, readableOn } from "@/domain/calendar-view";
import { hasDelivery } from "@/domain/delivery";
import { formatPhone } from "@/domain/customer-rules";
import { calendarHref } from "@/lib/calendar-links";
import { HoverHint } from "@/components/hover-hint";
import { Icon } from "@/components/icons";
import { StatusBadge } from "@/components/status-badge";
import type { CalendarAppointment, CalendarNav } from "@/components/calendar-types";

export type TicketDetail = "full" | "medium" | "minimal";

function conflictPartners(appointment: CalendarAppointment, peers: readonly CalendarAppointment[]) {
  return peers.filter(
    (peer) =>
      peer.id !== appointment.id &&
      peer.kind !== "delivery" &&
      peer.status !== "cancelled" &&
      peer.technicianId === appointment.technicianId &&
      peer.date === appointment.date &&
      blocksOverlap(peer, appointment),
  );
}

export function AppointmentTicket({
  appointment,
  nav,
  conflicting,
  selected,
  detail,
  peers = [],
  className = "",
  style,
  rugPickup: rugEnabled,
  showTechnician = true,
}: {
  appointment: CalendarAppointment;
  nav: CalendarNav;
  conflicting: boolean;
  selected: boolean;
  detail: TicketDetail;
  peers?: readonly CalendarAppointment[];
  className?: string;
  style?: CSSProperties;
  rugPickup: boolean;
  showTechnician?: boolean;
}) {
  const cancelled = appointment.status === "cancelled";
  const delivery = appointment.kind === "delivery";
  const color = appointment.technician.color;
  const ink = readableOn(color);
  const customer = `${appointment.customer.firstName} ${appointment.customer.lastName}`.trim();
  const summary = ticketSummary(appointment);
  const shownItems = detail === "full" ? summary.items.slice(0, 4) : summary.items.slice(0, 1);
  const hiddenItems = summary.items.length - shownItems.length;
  const partners = conflicting ? conflictPartners(appointment, peers) : [];
  const dashed = delivery;
  const unconfirmed = !delivery && appointment.status === "not_confirmed";
  const rugPickup = !delivery && appointmentNeedsPickup(appointment, rugEnabled);
  const phone = appointment.customer.phone ? formatPhone(appointment.customer.phone) : "";

  const conflictHint = (
    <span className="flex flex-col gap-1">
      <span className="font-semibold">Conflicto de horario</span>
      <span>
        {appointment.technician.name} tiene otra cita a la misma hora
        {partners.length > 0 ? ":" : "."}
      </span>
      {partners.map((partner) => (
        <span key={partner.id} className="text-white/80">
          {partner.code} · {formatRange(partner.startMin, partner.durationMin)} · {serviceLabel(partner)}
        </span>
      ))}
      <span className="text-white/70">Ábrela para moverla o cambiar el técnico.</span>
    </span>
  );

  return (
    <Link
      href={calendarHref({ ...nav, appt: appointment.id })}
      scroll={false}
      draggable={false}
      aria-current={selected ? "true" : undefined}
      className={`group relative flex flex-col overflow-hidden rounded-md text-xs shadow-[0_1px_2px_rgba(18,24,31,0.08)] transition-shadow hover:shadow-md ${
        dashed ? "border-2 border-dashed" : "border"
      } ${unconfirmed ? "!border-2 !border-warning" : ""} ${conflicting ? "!border-2 !border-attention" : ""} ${cancelled ? "opacity-60" : ""} ${
        selected ? "ring-2 ring-ink ring-offset-1" : ""
      } ${className}`}
      style={{ ...style, backgroundColor: `${color}1f`, borderColor: conflicting ? undefined : `${color}99` }}
    >
      {(rugPickup || delivery) && (
        <span
          className={`flex shrink-0 items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white ${
            delivery ? "bg-success" : "bg-indigo"
          }`}
        >
          <Icon name={delivery ? "home" : "truck"} size={11} />
          {delivery ? "Alfombras · Entrega" : "Alfombras · Recogida"}
        </span>
      )}
      {unconfirmed && (
        <span className="flex shrink-0 items-center gap-1 bg-warning px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
          <Icon name="clock" size={11} />
          Sin confirmar
        </span>
      )}
      <span
        className={`flex shrink-0 items-center justify-between gap-1.5 px-2 ${detail === "minimal" ? "py-0.5" : "py-1"}`}
        style={{ backgroundColor: color, color: ink }}
      >
        <span className="font-display min-w-0 truncate whitespace-nowrap text-[12.5px] font-semibold tabular-nums">
          {detail === "minimal"
            ? formatMinutes(appointment.startMin)
            : formatRange(appointment.startMin, appointment.durationMin)}
          {detail !== "minimal" && (
            <span className="ml-1.5 font-sans text-[11px] font-medium opacity-80">
              {formatDuration(appointment.durationMin)}
            </span>
          )}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {!delivery && (appointment.address.lat == null || appointment.address.lng == null) && (
            <HoverHint
              hint={
                <span className="flex flex-col gap-1">
                  <span className="font-semibold">Dirección sin ubicar</span>
                  <span>No aparece en el mapa. Abre la cita y corrige la dirección.</span>
                </span>
              }
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-attention text-white shadow-sm">
                <Icon name="pin" size={12} />
                <span className="sr-only">Dirección sin ubicar</span>
              </span>
            </HoverHint>
          )}
          {conflicting && (
            <HoverHint hint={conflictHint}>
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-attention shadow-sm">
                <Icon name="alert" size={12} />
                <span className="sr-only">Conflicto de horario</span>
              </span>
            </HoverHint>
          )}
        </span>
      </span>

      {detail === "full" ? (
        <span className="flex min-h-0 flex-1 flex-col gap-1 overflow-hidden px-2 py-1.5 text-ink">
          <span className="flex min-h-0 flex-1 flex-col gap-1 overflow-hidden [&>*]:shrink-0">
            <span className="flex items-baseline justify-between gap-2">
              <span className={`min-w-0 truncate text-[12.5px] font-semibold ${cancelled ? "line-through" : ""}`}>
                {customer || "Sin nombre"}
              </span>
              {summary.priceLabel && (
                <span className="font-display shrink-0 text-[12px] font-semibold tabular-nums text-ink">
                  {summary.priceLabel}
                </span>
              )}
            </span>

            <span className="flex flex-col gap-1 rounded-[4px] border border-ink/10 bg-paper/75 px-1.5 py-1">
              {summary.sharedVehicle && (
                <span className="flex items-start gap-1 text-[11px] font-semibold leading-snug text-ink">
                  <Icon name="car" size={12} className="mt-0.5 shrink-0 text-brand-ink" />
                  <span className="min-w-0 line-clamp-2">{summary.sharedVehicle}</span>
                </span>
              )}
              {shownItems.map((item) => (
                <span key={item.key} className="flex flex-col gap-0.5">
                  <span className="flex items-baseline justify-between gap-1.5">
                    <span
                      className={`min-w-0 truncate text-[11.5px] font-semibold text-ink ${cancelled ? "line-through" : ""}`}
                    >
                      {item.name}
                      {item.count > 1 && <span className="ml-1 font-bold">×{item.count}</span>}
                      {item.category && <span className="ml-1 font-normal text-soft">· {item.category}</span>}
                    </span>
                    {item.minutes > 0 && (
                      <span className="shrink-0 text-[10.5px] tabular-nums text-soft">
                        {formatDuration(item.minutes)}
                      </span>
                    )}
                  </span>
                  {!summary.sharedVehicle && item.vehicle && (
                    <span className="flex items-start gap-1 text-[11px] font-medium leading-snug text-ink/90">
                      <Icon name="car" size={11} className="mt-0.5 shrink-0 text-brand-ink" />
                      <span className="min-w-0 line-clamp-2">{item.vehicle}</span>
                    </span>
                  )}
                  {item.details.length > 0 && (
                    <span className="line-clamp-2 text-[10.5px] leading-snug text-soft">
                      {item.details.join(" · ")}
                    </span>
                  )}
                </span>
              ))}
              {hiddenItems > 0 && <span className="text-[10.5px] font-medium text-brand-ink">+{hiddenItems} más</span>}
            </span>

            {rugPickup && (
              <span
                className={`flex items-center gap-1 truncate text-[11px] font-semibold ${
                  hasDelivery(appointment) ? "text-indigo" : "text-warning"
                }`}
              >
                <Icon name="home" size={11} className="shrink-0" />
                <span className="min-w-0 truncate">
                  {hasDelivery(appointment)
                    ? `Entrega: ${formatDayLabel(appointment.deliveryDate)} · ${formatMinutes(appointment.deliveryStartMin)}`
                    : "Entrega sin programar"}
                </span>
              </span>
            )}
            {delivery && appointment.destinationAddress && (
              <span className="flex items-center gap-1 truncate text-[11px] font-semibold text-success">
                <Icon name="pin" size={11} className="shrink-0" />
                <span className="min-w-0 truncate">
                  Entregar en: {appointment.destinationAddress.line1}, {appointment.destinationAddress.city}
                </span>
              </span>
            )}
            {!delivery && summary.address && (
              <span className="flex items-center gap-1 text-[11px] text-soft">
                <Icon name="pin" size={11} className="shrink-0 text-muted" />
                <span className="min-w-0 truncate">{summary.address}</span>
              </span>
            )}
            {(showTechnician || phone) && (
              <span className="flex items-center gap-1.5 text-[11px] text-soft">
                <span
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] text-[8px] font-bold"
                  style={{ backgroundColor: color, color: ink }}
                >
                  {initialsOf(appointment.technician.name)}
                </span>
                {(showTechnician || !phone) && <span className="min-w-0 truncate">{appointment.technician.name}</span>}
                {phone && (
                  <span className="min-w-0 truncate tabular-nums">{showTechnician ? `· ${phone}` : phone}</span>
                )}
              </span>
            )}
            {summary.notes && (
              <span className="flex items-start gap-1 text-[11px] leading-snug text-soft">
                <Icon name="note" size={11} className="mt-0.5 shrink-0 text-muted" />
                <span className="min-w-0 line-clamp-2">{summary.notes}</span>
              </span>
            )}
          </span>

          <span className="flex shrink-0 flex-wrap items-center justify-between gap-x-2 gap-y-0.5 pt-0.5">
            <span className="flex flex-wrap items-center gap-1">
              <StatusBadge status={appointment.status} compact />
              {summary.paymentBadge && (
                <span
                  className={`inline-flex shrink-0 items-center rounded-[3px] px-1.5 py-0.5 text-[10.5px] font-semibold ${
                    summary.paymentBadge === "paid"
                      ? "bg-success-soft text-success"
                      : "bg-attention-soft text-attention"
                  }`}
                >
                  {summary.paymentBadge === "paid" ? "Pagado" : "Sin pagar"}
                </span>
              )}
              {summary.checklistLabel && (
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded-[3px] bg-paper/80 px-1.5 py-0.5 text-[10.5px] font-medium tabular-nums text-soft">
                  <Icon name="check" size={10} />
                  {summary.checklistLabel}
                </span>
              )}
            </span>
            <span className="font-display text-[11px] tabular-nums text-muted">{appointment.code}</span>
          </span>
        </span>
      ) : (
        <span
          className={`flex min-h-0 flex-1 flex-col gap-0.5 overflow-hidden px-2 text-ink [&>*]:shrink-0 ${
            detail === "minimal" ? "py-0.5" : "py-1"
          }`}
        >
          <span className="flex items-baseline justify-between gap-1.5">
            <span className={`min-w-0 truncate text-[12px] font-semibold ${cancelled ? "line-through" : ""}`}>
              {customer || "Sin nombre"}
            </span>
            {summary.priceLabel && (
              <span className="font-display shrink-0 text-[11px] font-semibold tabular-nums text-ink">
                {summary.priceLabel}
              </span>
            )}
          </span>
          {shownItems.map((item) => (
            <span key={item.key} className="flex items-baseline justify-between gap-1.5">
              <span className={`min-w-0 truncate text-[11px] font-medium ${cancelled ? "line-through" : ""}`}>
                {item.name}
                {item.count > 1 && <span className="ml-1 font-semibold">×{item.count}</span>}
                {summary.inlineArticle && <span className="ml-1 font-normal text-soft">· {summary.inlineArticle}</span>}
                {hiddenItems > 0 && <span className="ml-1 text-brand-ink">+{hiddenItems}</span>}
              </span>
              {detail !== "minimal" && item.minutes > 0 && (
                <span className="shrink-0 text-[10.5px] tabular-nums text-soft">{formatDuration(item.minutes)}</span>
              )}
            </span>
          ))}
          {detail === "medium" && rugPickup && (
            <span
              className={`flex items-center gap-1 truncate text-[10.5px] font-semibold ${
                hasDelivery(appointment) ? "text-indigo" : "text-warning"
              }`}
            >
              <Icon name="home" size={10} className="shrink-0" />
              <span className="min-w-0 truncate">
                {hasDelivery(appointment)
                  ? `Entrega: ${formatDayLabel(appointment.deliveryDate)} · ${formatMinutes(appointment.deliveryStartMin)}`
                  : "Entrega sin programar"}
              </span>
            </span>
          )}
          {detail === "medium" && delivery && appointment.destinationAddress && (
            <span className="flex items-center gap-1 truncate text-[10.5px] font-semibold text-success">
              <Icon name="pin" size={10} className="shrink-0" />
              <span className="min-w-0 truncate">
                Entregar en: {appointment.destinationAddress.line1}, {appointment.destinationAddress.city}
              </span>
            </span>
          )}
          {detail === "medium" && !delivery && !rugPickup && summary.address && (
            <span className="flex items-center gap-1 truncate text-[10.5px] text-soft">
              <Icon name="pin" size={10} className="shrink-0 text-muted" />
              <span className="min-w-0 truncate">{summary.address}</span>
            </span>
          )}
        </span>
      )}
    </Link>
  );
}
