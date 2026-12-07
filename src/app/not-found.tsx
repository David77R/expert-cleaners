import Link from "next/link";
import { Icon } from "@/components/icons";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col items-center justify-center px-6 py-12 text-center">
      <div className="flex w-full flex-col items-center gap-4 rounded-xl border border-hair bg-paper p-8 shadow-sm">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand-ink">
          <Icon name="search" size={22} />
        </span>
        <div className="flex flex-col gap-1.5">
          <p className="font-display text-xs font-semibold uppercase tracking-wider text-muted">Error 404</p>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">No encontramos esta página</h1>
          <p className="text-sm text-soft">
            Es posible que el cliente o la cita hayan sido eliminados, unidos con otro registro o pertenezcan a otra
            empresa.
          </p>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            href="/customers"
            className="flex items-center gap-2 rounded-md bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            <Icon name="users" size={16} />
            Ir a clientes
          </Link>
          <Link
            href="/calendar"
            className="flex items-center gap-2 rounded-md border border-hair bg-paper px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-canvas"
          >
            <Icon name="calendar" size={16} />
            Ir al calendario
          </Link>
        </div>
      </div>
    </main>
  );
}
