"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";

type ShareState = "idle" | "working" | "shared" | "downloaded" | "error";

const LINK =
  "flex items-center justify-center gap-1.5 rounded-md border border-hair px-3 py-2 text-sm font-medium text-soft transition-colors hover:border-brand/40 hover:text-brand-ink";

export function ReceiptActions({ appointmentId, code }: { appointmentId: string; code: string }) {
  const [state, setState] = useState<ShareState>("idle");
  const base = `/api/appointments/${appointmentId}/receipt`;

  async function share() {
    setState("working");
    try {
      const response = await fetch(`${base}/image`, { cache: "no-store" });
      if (!response.ok) throw new Error(String(response.status));
      const blob = await response.blob();
      const file = new File([blob], `${code}.png`, { type: "image/png" });
      if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: code });
          setState("shared");
        } catch (error) {
          setState(error instanceof DOMException && error.name === "AbortError" ? "idle" : "error");
        }
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.click();
      URL.revokeObjectURL(url);
      setState("downloaded");
    } catch {
      setState("error");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={share}
        disabled={state === "working"}
        className="flex items-center justify-center gap-2 rounded-md bg-brand px-3 py-2.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        <Icon name="up" size={16} />
        {state === "working" ? "Preparando…" : "Enviar comprobante al cliente"}
      </button>
      <div className="grid grid-cols-2 gap-2">
        <a href={`${base}/image`} target="_blank" rel="noreferrer" className={LINK}>
          <Icon name="eye" size={15} />
          Ver imagen
        </a>
        <a href={base} target="_blank" rel="noreferrer" className={LINK}>
          <Icon name="report" size={15} />
          Ver PDF
        </a>
      </div>
      <p role="status" className="text-xs text-muted">
        {state === "shared"
          ? "Listo, se compartió el comprobante."
          : state === "downloaded"
            ? "Se descargó la imagen. Adjúntala en el chat del cliente."
            : state === "error"
              ? "No se pudo preparar el comprobante. Intenta de nuevo."
              : "En el celular abre WhatsApp directo; en la computadora descarga la imagen."}
      </p>
    </div>
  );
}
