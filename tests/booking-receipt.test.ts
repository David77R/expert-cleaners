import { describe, expect, it } from "vitest";
import { buildReceipt, describeVehicle, type ReceiptSource } from "@/domain/booking-receipt";

const SOURCE: ReceiptSource = {
  code: "SVC-1042",
  date: "2026-12-05",
  startMin: 9 * 60,
  durationMin: 120,
  priceCents: 40000,
  paymentStatus: "unpaid",
  specs: {},
  customer: { firstName: "Mike", lastName: "Johnson" },
  address: { line1: "2100 W Broad St", unit: "Apt 4", city: "Richmond", state: "VA", zip: "23220" },
  service: { name: "Gold", fields: [] },
  items: [
    {
      service: { name: "Gold", fields: [] },
      specs: {},
      vehicle: { make: "Ford", model: "F-150", year: 2021, color: "Black", size: "pickup" },
      priceCents: 40000,
    },
  ],
};

describe("buildReceipt", () => {
  it("arma el comprobante en inglés con fecha, horario, vehículo y total", () => {
    const receipt = buildReceipt(SOURCE, "en");
    expect(receipt.dateLabel).toBe("Saturday, December 5, 2026");
    expect(receipt.timeLabel).toBe("9:00 AM – 11:00 AM");
    expect(receipt.address).toBe("2100 W Broad St, Apt 4, Richmond, VA 23220");
    expect(receipt.lines).toEqual([
      { name: "Gold", details: ["Vehicle: 2021 Ford F-150 · Black · Pickup / Truck"], priceCents: 40000 },
    ]);
    expect(receipt.paid).toBe(false);
  });

  it("usa español y el servicio principal cuando la cita no tiene renglones", () => {
    const receipt = buildReceipt(
      {
        ...SOURCE,
        items: [],
        specs: { bedrooms: 3 },
        service: {
          name: "Limpieza profunda",
          fields: [{ key: "bedrooms", label: "Habitaciones", type: "number", required: false }],
        },
        paymentStatus: "paid",
      },
      "es",
    );
    expect(receipt.dateLabel).toBe("Sábado, 5 de diciembre de 2026");
    expect(receipt.lines).toEqual([{ name: "Limpieza profunda", details: ["Habitaciones: 3"], priceCents: 40000 }]);
    expect(receipt.paid).toBe(true);
  });
});

describe("describeVehicle", () => {
  it("omite lo que falta", () => {
    expect(describeVehicle({ make: "", model: "", year: null, color: "", size: "suv" }, "es")).toBe("SUV");
  });
});
