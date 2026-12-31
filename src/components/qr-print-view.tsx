"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";

type QrPrintTable = {
  id: string;
  number: number;
};

export function QrPrintView({ tables }: { tables: QrPrintTable[] }) {
  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-5 py-8">
      <div className="qr-print-toolbar mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border-warm pb-5">
        <div>
          <Link
            href="/admin"
            className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted hover:text-charcoal"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Admin
          </Link>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-charcoal">
            Printable <em className="italic font-medium text-saffron">QR cards.</em>
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Ready-to-print table tents for all active tables.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-saffron px-6 text-xs font-bold uppercase tracking-[0.14em] text-charcoal shadow-warm-sm hover:bg-charcoal hover:text-cream"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          Print all QR codes
        </button>
      </div>

      <section className="qr-print-area" aria-label="Active table QR codes">
        {tables.length === 0 ? (
          <p className="qr-print-empty text-sm text-ink-muted">
            No active tables.
          </p>
        ) : (
          <div className="qr-print-grid grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {tables.map((table) => (
              <article
                key={table.id}
                className="qr-print-card space-y-3 rounded-3xl border-2 border-charcoal bg-cream-card p-6 text-center shadow-warm-sm"
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-saffron-deep">
                  Noshistan
                </p>
                <Image
                  src={`/api/admin/tables/${table.number}/qr`}
                  alt={`QR code for Table ${table.number}`}
                  width={260}
                  height={260}
                  unoptimized
                  loading="eager"
                  className="mx-auto block rounded-xl"
                />
                <h2 className="font-serif text-3xl font-bold text-charcoal">
                  Table {table.number}
                </h2>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-muted">
                  Scan to order
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
