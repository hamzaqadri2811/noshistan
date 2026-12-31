"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Plus,
  Printer,
} from "lucide-react";
import { createTable, setTableActive } from "@/app/admin/actions";
import type { AdminTable } from "@/lib/admin-types";

function subscribeToOrigin() {
  return () => {};
}

function getBrowserOrigin() {
  return window.location.origin;
}

function getServerOrigin() {
  return "";
}

function getConfiguredAppOrigin() {
  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!configuredUrl) {
    return { origin: "", error: null };
  }

  try {
    const parsedUrl = new URL(configuredUrl);
    if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
      throw new Error("The app URL must use HTTP or HTTPS.");
    }
    return { origin: parsedUrl.origin, error: null };
  } catch {
    return {
      origin: "",
      error: "Could not resolve the site URL. Check NEXT_PUBLIC_APP_URL.",
    };
  }
}

export function AdminTablesSection({
  tables,
  onChanged,
}: {
  tables: AdminTable[];
  onChanged: () => Promise<void>;
}) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [copiedTableId, setCopiedTableId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const configuredAppUrl = getConfiguredAppOrigin();
  const browserOrigin = useSyncExternalStore(
    subscribeToOrigin,
    getBrowserOrigin,
    getServerOrigin,
  );
  const appOrigin = configuredAppUrl.origin || browserOrigin;
  const nextNumber =
    tables.reduce((maximum, table) => Math.max(maximum, table.number), 0) + 1;

  async function addTable() {
    setError(null);
    setPendingId("create");
    try {
      const result = await createTable();
      if (!result.success) {
        setError(result.error);
        return;
      }
      await onChanged();
    } catch (actionError) {
      console.error("Could not create admin table.", actionError);
      setError("Could not create the next table. Please try again.");
    } finally {
      setPendingId(null);
    }
  }

  async function toggleActive(table: AdminTable) {
    setError(null);
    setPendingId(table.id);
    try {
      const result = await setTableActive(table.id, !table.isActive);
      if (!result.success) {
        setError(result.error);
        return;
      }
      await onChanged();
    } catch (actionError) {
      console.error("Could not change admin table status.", actionError);
      setError("Could not update this table. Please try again.");
    } finally {
      setPendingId(null);
    }
  }

  async function copyTableLink(table: AdminTable) {
    const path = `/menu/${table.number}`;
    const url = `${appOrigin || window.location.origin}${path}`;
    setError(null);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedTableId(table.id);
      window.setTimeout(() => {
        setCopiedTableId((current) => (current === table.id ? null : current));
      }, 2000);
    } catch (copyError) {
      console.error("Could not copy customer table link.", copyError);
      setError(`Could not copy the link. Copy it manually: ${url}`);
    }
  }

  return (
    <section aria-labelledby="tables-heading" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-saffron-deep">
            04 / Dining Room &amp; QRs
          </p>
          <h2
            id="tables-heading"
            className="mt-1 font-serif text-3xl font-semibold text-charcoal"
          >
            Tables &amp; QR cards
          </h2>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/qr-print"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-charcoal px-5 text-xs font-bold uppercase tracking-[0.14em] text-charcoal transition-colors hover:bg-charcoal hover:text-cream"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print all QR codes
          </Link>
          <button
            type="button"
            disabled={pendingId !== null}
            onClick={() => void addTable()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-saffron px-5 text-xs font-bold uppercase tracking-[0.14em] text-charcoal transition-colors hover:bg-charcoal hover:text-cream disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>
              {pendingId === "create" ? "Adding..." : `Add table #${nextNumber}`}
            </span>
          </button>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-2xl bg-status-new-bg px-4 py-3 text-sm font-medium text-status-new"
        >
          {error}
        </p>
      )}
      {configuredAppUrl.error && (
        <p
          role="alert"
          className="rounded-2xl bg-saffron-soft px-4 py-3 text-sm font-medium text-charcoal"
        >
          {configuredAppUrl.error}
        </p>
      )}

      {tables.length === 0 ? (
        <p className="text-sm text-ink-muted">No tables yet.</p>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {tables.map((table) => {
            const path = `/menu/${table.number}`;
            const customerUrl = appOrigin ? `${appOrigin}${path}` : "";
            const qrPath = `/api/admin/tables/${table.number}/qr`;
            const isCopied = copiedTableId === table.id;

            return (
              <li
                key={table.id}
                className="overflow-hidden rounded-3xl bg-charcoal p-5 text-cream shadow-warm"
              >
                <div className="flex items-center justify-between gap-2 pb-4">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-saffron">
                      Noshistan
                    </p>
                    <h3 className="font-serif text-3xl font-bold leading-tight">
                      Table {table.number}
                    </h3>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] ${
                      table.isActive
                        ? "bg-status-ready-bg text-status-ready"
                        : "bg-charcoal-soft text-cream/60"
                    }`}
                  >
                    {table.isActive ? "Active" : "Inactive"}
                  </span>
                </div>

                {/* Crisp White QR Frame inside Charcoal Card */}
                <div className="mx-auto w-fit rounded-2xl bg-cream-card p-3 shadow-warm-sm">
                  <Image
                    src={qrPath}
                    alt={`QR code for Table ${table.number}`}
                    width={184}
                    height={184}
                    unoptimized
                    className="block rounded-lg"
                  />
                </div>

                <p className="mt-3 truncate text-center text-[11px] text-cream/60">
                  {customerUrl ? (
                    <a
                      href={customerUrl}
                      className="inline-flex items-center gap-1 hover:text-saffron"
                    >
                      <span>{path}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  ) : (
                    "Resolving URL..."
                  )}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <a
                    href={`${qrPath}?download=1`}
                    download={`noshistan-table-${table.number}.png`}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-saffron px-3 text-xs font-bold text-charcoal transition-colors hover:bg-cream"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    PNG
                  </a>
                  <button
                    type="button"
                    onClick={() => void copyTableLink(table)}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border border-cream/25 bg-charcoal-soft px-3 text-xs font-semibold text-cream transition-colors hover:border-saffron hover:text-saffron"
                  >
                    {isCopied ? (
                      <Check className="h-3.5 w-3.5 text-saffron" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {isCopied ? "Copied" : "Copy link"}
                  </button>
                </div>

                <button
                  type="button"
                  aria-pressed={table.isActive}
                  disabled={pendingId !== null}
                  onClick={() => void toggleActive(table)}
                  className="mt-2 min-h-[40px] w-full rounded-full border border-cream/15 text-xs font-semibold uppercase tracking-[0.14em] text-cream/75 transition-colors hover:border-cream/50 hover:text-cream disabled:opacity-50"
                >
                  {pendingId === table.id
                    ? "Updating..."
                    : table.isActive
                      ? "Deactivate table"
                      : "Activate table"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
