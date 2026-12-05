import { describe, expect, it } from "vitest";
import type { ServiceField } from "@/db/schema";
import {
  distinctCategory,
  formatTicketPrice,
  shortAddress,
  ticketSummary,
  type TicketAppointmentSource,
} from "@/domain/calendar-ticket";

const premiumService = {
  id: "svc-premium",
  name: "Premium",
  slug: "premium",
  category: "Full Detail",
  durationMin: 120,
  fields: [] as ServiceField[],
  checklist: [{ title: "Exterior", items: ["Lavado a mano", "Secado", "Llantas"] }],
};

const petHairService = {
  id: "svc-pet",
  name: "Pet Hair Removal",
  slug: "pet-hair",
  category: "Extras",
  durationMin: 30,
  fields: [] as ServiceField[],
  checklist: [],
};

const sofaService = {
  id: "svc-sofa",
  name: "Limpieza de Sofás",
  slug: "sofa",
  category: "Sofás y Otros",
  durationMin: 60,
  fields: [
    { key: "sofaType", label: "Tipo de sofá", type: "select", required: true, options: ["Tela", "Cuero"] },
    { key: "seats", label: "Asientos", type: "number", required: true },
  ] as ServiceField[],
  checklist: [],
};

function baseAppointment(overrides: Partial<TicketAppointmentSource> = {}): TicketAppointmentSource {
  return {
    durationMin: 180,
    priceCents: 18000,
    status: "not_confirmed",
    paymentStatus: "unpaid",
    notes: "",
    specs: {},
    address: { line1: "2410 W Broad St", unit: "", city: "Richmond", state: "VA" },
    service: premiumService,
    items: [],
    ...overrides,
  };
}

describe("formato auxiliar de la tarjeta del calendario", () => {
  it("formatea precios sin decimales cuando son exactos y con centavos cuando hace falta", () => {
    expect(formatTicketPrice(18000)).toBe("$180");
    expect(formatTicketPrice(18050)).toBe("$180.50");
    expect(formatTicketPrice(125000)).toBe("$1,250");
    expect(formatTicketPrice(0)).toBeNull();
  });

  it("resume la dirección en una línea compacta", () => {
    expect(shortAddress({ line1: "2410 W Broad St", unit: "", city: "Richmond", state: "VA" })).toBe(
      "2410 W Broad St, Richmond",
    );
    expect(shortAddress({ line1: "2410 W Broad St", unit: "Apt 4", city: "Richmond", state: "VA" })).toBe(
      "2410 W Broad St Apt 4, Richmond",
    );
    expect(shortAddress({ line1: "", unit: "", city: "Richmond", state: "VA" })).toBe("Richmond, VA");
    expect(shortAddress(null)).toBeNull();
  });

  it("solo muestra la categoría cuando aporta contexto y no repite el nombre", () => {
    expect(distinctCategory("Premium", "Full Detail")).toBe("Full Detail");
    expect(distinctCategory("Premium", "Lavado")).toBe("Lavado");
    expect(distinctCategory("Limpieza de Sofás", "Sofás y Otros")).toBeNull();
    expect(distinctCategory("Limpieza de Alfombras", "Alfombras")).toBeNull();
    expect(distinctCategory("SUV Wash", "SUV")).toBeNull();
  });
});

describe("resumen de tarjeta del calendario", () => {
  it("muestra vehículo, categoría, dirección, precio y notas en una cita de RVA", () => {
    const summary = ticketSummary(
      baseAppointment({
        notes: "Entrar por el portón lateral",
        paymentStatus: "paid",
        items: [
          {
            service: premiumService,
            specs: {},
            details: { notes: "Mucho pelo de perro atrás" },
            vehicle: { make: "Honda", model: "CR-V", year: 2022, color: "Blanco", plate: "VA-123", size: "suv" },
            priceCents: 18000,
            checklist: { "Lavado a mano": { at: "2026-12-05T10:00:00Z", by: "T1" } },
          },
        ],
      }),
    );

    expect(summary.sharedVehicle).toBeNull();
    expect(summary.inlineArticle).toBe("Honda CR-V 2022");
    expect(summary.address).toBe("2410 W Broad St, Richmond");
    expect(summary.notes).toBe("Entrar por el portón lateral");
    expect(summary.priceLabel).toBe("$180");
    expect(summary.paymentBadge).toBe("paid");
    expect(summary.checklistLabel).toBe("1/3");
    expect(summary.items).toEqual([
      {
        key: expect.any(String),
        name: "Premium",
        category: "Full Detail",
        count: 1,
        minutes: 120,
        priceCents: 18000,
        vehicle: "Honda CR-V 2022 · Blanco · Placa VA-123 · SUV",
        vehicleShort: "Honda CR-V 2022",
        details: ["Mucho pelo de perro atrás"],
      },
    ]);
  });

  it("evita repetir el mismo vehículo cuando varios servicios son para el mismo carro", () => {
    const suv = { make: "Toyota", model: "RAV4", year: 2023, color: "Gris", plate: "", size: "suv" };
    const summary = ticketSummary(
      baseAppointment({
        priceCents: 22000,
        items: [
          { service: premiumService, specs: {}, details: {}, vehicle: suv, priceCents: 18000 },
          { service: petHairService, specs: {}, details: {}, vehicle: suv, priceCents: 4000 },
        ],
      }),
    );

    expect(summary.sharedVehicle).toBe("Toyota RAV4 2023 · Gris · SUV");
    expect(summary.items).toHaveLength(2);
    expect(summary.items.map((item) => item.name)).toEqual(["Premium", "Pet Hair Removal"]);
  });

  it("mantiene separados dos vehículos distintos aunque lleven el mismo paquete", () => {
    const summary = ticketSummary(
      baseAppointment({
        priceCents: 36000,
        items: [
          {
            service: premiumService,
            specs: {},
            details: {},
            vehicle: { make: "Honda", model: "Civic", year: 2021, color: "Negro", plate: "", size: "sedan" },
            priceCents: 16000,
          },
          {
            service: premiumService,
            specs: {},
            details: {},
            vehicle: { make: "Ford", model: "F-150", year: 2020, color: "Azul", plate: "", size: "pickup" },
            priceCents: 20000,
          },
        ],
      }),
    );

    expect(summary.sharedVehicle).toBeNull();
    expect(summary.items).toHaveLength(2);
    expect(summary.items[0].vehicle).toContain("Honda Civic 2021");
    expect(summary.items[1].vehicle).toContain("Ford F-150 2020");
  });

  it("muestra especificaciones y detalles de artículos en servicios de limpieza y agrupa artículos idénticos", () => {
    const summary = ticketSummary(
      baseAppointment({
        status: "completed",
        paymentStatus: "unpaid",
        priceCents: 19000,
        service: sofaService,
        items: [
          {
            service: sofaService,
            specs: { sofaType: "Cuero", seats: 3 },
            details: { color: "Gris", size: "Grande" },
            vehicle: null,
            priceCents: 9500,
          },
          {
            service: sofaService,
            specs: { sofaType: "Cuero", seats: 3 },
            details: { color: "Gris", size: "Grande" },
            vehicle: null,
            priceCents: 9500,
          },
        ],
      }),
    );

    expect(summary.paymentBadge).toBe("unpaid");
    expect(summary.items).toHaveLength(1);
    expect(summary.items[0]).toMatchObject({
      name: "Limpieza de Sofás",
      category: null,
      count: 2,
      minutes: 120,
      details: ["Tipo de sofá: Cuero", "Asientos: 3", "Color: Gris", "Tamaño: Grande"],
    });
    expect(summary.inlineArticle).toBe("Tipo de sofá: Cuero");
  });

  it("resuelve citas heredadas sin lista de artículos", () => {
    const summary = ticketSummary(
      baseAppointment({
        service: sofaService,
        specs: { sofaType: "Tela", seats: 2 },
        items: [],
      }),
    );

    expect(summary.items).toHaveLength(1);
    expect(summary.items[0]).toMatchObject({
      name: "Limpieza de Sofás",
      count: 1,
      minutes: 180,
      details: ["Tipo de sofá: Tela", "Asientos: 2"],
    });
  });
});
