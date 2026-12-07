"use client";

import { useActionState, useEffect } from "react";
import { deleteCustomerAction, type DeleteCustomerState } from "@/app/customers/[id]/actions";
import { forgetTrailPath } from "@/components/back-link";

export function DeleteCustomerForm({
  customerId,
  customerCode,
  fullName,
  appointmentCount,
}: {
  customerId: string;
  customerCode: string;
  fullName: string;
  appointmentCount: number;
}) {
  const [state, action, pending] = useActionState(
    deleteCustomerAction.bind(null, customerId),
    {} as DeleteCustomerState,
  );
  const done = Boolean(state.ok);

  useEffect(() => {
    if (!done) return;
    forgetTrailPath(`/customers/${customerId}`);
    window.location.replace("/customers?aviso=eliminado");
  }, [done, customerId]);

  const hasAppointments = appointmentCount > 0;

  return (
    <form action={action} className="flex flex-col gap-3 border-t border-hair px-4 py-4">
      {hasAppointments ? (
        <>
          <p className="rounded-md bg-attention-soft px-3 py-2.5 text-sm text-attention">
            Este cliente tiene <strong>{appointmentCount}</strong> {appointmentCount === 1 ? "cita" : "citas"}. Se
            borrarán definitivamente el cliente, sus direcciones, sus notas y <strong>todas sus citas</strong> con sus
            fotos, facturas e historial. No se puede deshacer.
          </p>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Para confirmar, escribe su código: {customerCode}
            <input
              name="confirmCode"
              required
              autoComplete="off"
              placeholder={customerCode}
              className="rounded-md border border-hair bg-paper px-3 py-2 text-sm uppercase focus:border-attention focus:outline-none"
            />
          </label>
        </>
      ) : (
        <p className="text-sm text-soft">Se borran definitivamente el cliente, sus direcciones y sus notas.</p>
      )}
      {state.error && (
        <p role="alert" className="text-sm font-medium text-attention">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending || done}
        className="w-fit rounded-md border border-attention/50 bg-paper px-4 py-2 text-sm font-semibold text-attention transition-colors hover:bg-attention-soft disabled:opacity-60"
      >
        {pending || done ? "Eliminando…" : `Sí, eliminar a ${fullName}`}
      </button>
    </form>
  );
}
