"use client";

import { useEffect, useState } from "react";
import { Banknote, CreditCard, Radio, Receipt } from "lucide-react";
import { markTablePaid } from "@/app/cashier/actions";
import { AnimatedCounter } from "@/components/animated-counter";
import { formatPKR, parseOrderAddons } from "@/lib/plate-builder";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import type {
  CashierData,
  CashierOrder,
  CashierTable,
} from "@/lib/cashier-types";

type RealtimeStatus = "connecting" | "connected" | "disconnected" | "unconfigured";
type PaymentMethod = "CASH" | "CARD";

function isCashierOrder(value: unknown): value is CashierOrder {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  return (
    "id" in value &&
    typeof value.id === "string" &&
    "status" in value &&
    (value.status === "READY" || value.status === "SERVED") &&
    "total" in value &&
    typeof value.total === "number" &&
    "items" in value &&
    Array.isArray(value.items)
  );
}

function isCashierTable(value: unknown): value is CashierTable {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "number" in value &&
    typeof value.number === "number" &&
    "name" in value &&
    (typeof value.name === "string" || value.name === null) &&
    "orders" in value &&
    Array.isArray(value.orders) &&
    value.orders.every(isCashierOrder)
  );
}

function isCashierData(value: unknown): value is CashierData {
  if (
    typeof value !== "object" ||
    value === null ||
    !("summary" in value) ||
    typeof value.summary !== "object" ||
    value.summary === null ||
    !("salesTotal" in value.summary) ||
    typeof value.summary.salesTotal !== "number" ||
    !("orderCount" in value.summary) ||
    typeof value.summary.orderCount !== "number" ||
    !("cashTotal" in value.summary) ||
    typeof value.summary.cashTotal !== "number" ||
    !("cardTotal" in value.summary) ||
    typeof value.summary.cardTotal !== "number" ||
    !("tables" in value) ||
    !Array.isArray(value.tables)
  ) {
    return false;
  }

  return value.tables.every(isCashierTable);
}

async function fetchCashierData(): Promise<CashierData> {
  const response = await fetch("/api/cashier/data", { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Cashier refresh failed with HTTP ${response.status}.`);
  }

  const result: unknown = await response.json();
  if (!isCashierData(result)) {
    throw new Error("The server returned invalid cashier data.");
  }
  return result;
}

export function CashierBoard({ initialData }: { initialData: CashierData }) {
  const [data, setData] = useState(initialData);
  const [realtimeStatus, setRealtimeStatus] =
    useState<RealtimeStatus>("connecting");
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [paymentNotice, setPaymentNotice] = useState<string | null>(null);
  const [pendingTableIds, setPendingTableIds] = useState<string[]>([]);
  const [actionErrors, setActionErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;

    async function refreshData() {
      try {
        const latestData = await fetchCashierData();
        if (!active) {
          return;
        }
        setData(latestData);
        setRefreshError(null);
      } catch (error) {
        console.error("Could not refresh cashier data.", error);
        if (active) {
          setRefreshError("Could not refresh cashier data. Retrying automatically.");
        }
      }
    }

    const pollingTimer = window.setInterval(() => {
      void refreshData();
    }, 15_000);

    let removeChannel: (() => void) | null = null;
    async function subscribeToRealtime() {
      try {
        const supabase = await getSupabaseBrowserClient();
        if (!active) {
          return;
        }
        if (!supabase) {
          setRealtimeStatus("unconfigured");
          return;
        }

        const channel = supabase
          .channel("cashier-orders")
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "Order" },
            () => {
              void refreshData();
            },
          )
          .subscribe((status, error) => {
            if (!active) {
              return;
            }
            if (status === "SUBSCRIBED") {
              setRealtimeStatus("connected");
            } else if (
              status === "CHANNEL_ERROR" ||
              status === "TIMED_OUT" ||
              status === "CLOSED"
            ) {
              setRealtimeStatus("disconnected");
              if (error) {
                console.error("Supabase Realtime subscription failed.", error);
              }
            }
          });
        removeChannel = () => {
          void supabase.removeChannel(channel);
        };
      } catch (error) {
        console.error("Could not initialize Supabase Realtime.", error);
        if (active) {
          setRealtimeStatus("disconnected");
        }
      }
    }

    void subscribeToRealtime();

    return () => {
      active = false;
      window.clearInterval(pollingTimer);
      removeChannel?.();
    };
  }, []);

  async function payTable(table: CashierTable, method: PaymentMethod) {
    const servedOrders = table.orders.filter(
      (order) => order.status === "SERVED",
    );
    const orderIds = servedOrders.map((order) => order.id);
    if (orderIds.length === 0) {
      return;
    }

    const total = servedOrders.reduce((sum, order) => sum + order.total, 0);
    const methodLabel = method === "CASH" ? "Cash" : "Card";
    const confirmed = window.confirm(
      `Mark ${formatPKR(total)} paid by ${methodLabel} for Table ${table.number}?`,
    );
    if (!confirmed) {
      return;
    }

    setPendingTableIds((current) => [...current, table.id]);
    setPaymentNotice(null);
    setActionErrors((current) => {
      const next = { ...current };
      delete next[table.id];
      return next;
    });

    try {
      const result = await markTablePaid(table.id, method, orderIds);
      if (!result.success) {
        setActionErrors((current) => ({ ...current, [table.id]: result.error }));
        return;
      }
      setPaymentNotice(
        `Recorded ${formatPKR(result.paidTotal)} for ${result.paidOrderCount} ${
          result.paidOrderCount === 1 ? "order" : "orders"
        }.`,
      );

      try {
        setData(await fetchCashierData());
        setRefreshError(null);
      } catch (error) {
        console.error("Payment was recorded but cashier refresh failed.", error);
        setData((current) => ({
          ...current,
          tables: current.tables.map((currentTable) =>
            currentTable.id === table.id
              ? {
                  ...currentTable,
                  orders: currentTable.orders.filter(
                    (order) => !orderIds.includes(order.id),
                  ),
                }
              : currentTable,
          ),
        }));
        setRefreshError(
          "Payment was recorded, but totals could not refresh. Retrying automatically.",
        );
      }
    } catch (error) {
      console.error("Could not record cashier payment.", error);
      setActionErrors((current) => ({
        ...current,
        [table.id]: "Could not record this payment. Please try again.",
      }));
    } finally {
      setPendingTableIds((current) =>
        current.filter((pendingId) => pendingId !== table.id),
      );
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-7xl space-y-10 px-4 py-6 sm:px-6 sm:py-8">
      <header className="border-b border-border-warm pb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-saffron-deep">
          Point of Sale · {data.tables.length} Open Bill
          {data.tables.length === 1 ? "" : "s"}
        </p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight text-charcoal sm:text-5xl">
          Cashier <em className="italic font-medium text-saffron">Desk.</em>
        </h1>
        <p
          className="mt-2 inline-flex items-center gap-2 text-xs font-medium text-ink-muted"
          role="status"
          aria-live="polite"
        >
          <Radio
            className={`h-3.5 w-3.5 ${
              realtimeStatus === "connected"
                ? "text-status-ready"
                : "text-saffron"
            }`}
            aria-hidden="true"
          />
          {realtimeStatus === "connected"
            ? "Realtime live"
            : realtimeStatus === "connecting"
              ? "Connecting realtime..."
              : "Polling every 15s"}
        </p>
      </header>

      {refreshError && (
        <p role="alert" className="rounded-2xl bg-saffron-soft px-4 py-3 text-sm text-charcoal">
          {refreshError}
        </p>
      )}
      {paymentNotice && (
        <p role="status" className="rounded-2xl bg-status-ready-bg px-4 py-3 text-sm font-medium text-status-ready">
          {paymentNotice}
        </p>
      )}

      {/* Daily Summary */}
      <section aria-labelledby="summary-heading">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-saffron-deep">
          01 / Today&apos;s Register
        </p>
        <h2 id="summary-heading" className="sr-only">
          Today&apos;s summary
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <article className="rounded-3xl bg-charcoal p-5 text-cream shadow-warm">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-saffron">
              Total Sales
            </h3>
            <p className="mt-2 font-serif text-3xl font-bold sm:text-4xl">
              <AnimatedCounter value={data.summary.salesTotal} prefix="Rs. " />
            </p>
          </article>
          <article className="rounded-3xl border border-border-warm bg-cream-card p-5 shadow-warm-sm">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
              Orders Today
            </h3>
            <p className="mt-2 font-serif text-3xl font-bold text-charcoal sm:text-4xl">
              <AnimatedCounter value={data.summary.orderCount} />
            </p>
          </article>
          <article className="rounded-3xl border border-border-warm bg-cream-card p-5 shadow-warm-sm">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
              Cash
            </h3>
            <p className="mt-2 font-serif text-3xl font-bold text-charcoal sm:text-4xl">
              <AnimatedCounter value={data.summary.cashTotal} prefix="Rs. " />
            </p>
          </article>
          <article className="rounded-3xl border border-border-warm bg-cream-card p-5 shadow-warm-sm">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
              Card
            </h3>
            <p className="mt-2 font-serif text-3xl font-bold text-charcoal sm:text-4xl">
              <AnimatedCounter value={data.summary.cardTotal} prefix="Rs. " />
            </p>
          </article>
        </div>
      </section>

      {/* Unpaid Bills */}
      <section aria-labelledby="bills-heading">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-saffron-deep">
          02 / Open Bills
        </p>
        <h2 id="bills-heading" className="mt-1 font-serif text-2xl font-semibold text-charcoal">
          Unpaid tables
        </h2>

        {data.tables.length === 0 ? (
          <div className="mt-4 flex flex-col items-center justify-center rounded-3xl border border-dashed border-border-warm bg-cream-card px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-cream-soft text-ink-muted">
              <Receipt className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-3 font-serif text-xl font-semibold text-charcoal">
              No unpaid bills
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              Every served table has been settled.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {data.tables.map((table) => {
              const servedOrders = table.orders.filter(
                (order) => order.status === "SERVED",
              );
              const readyOrders = table.orders.filter(
                (order) => order.status === "READY",
              );
              const total = servedOrders.reduce(
                (sum, order) => sum + order.total,
                0,
              );
              const isPending = pendingTableIds.includes(table.id);

              return (
                <article
                  key={table.id}
                  className="flex flex-col justify-between overflow-hidden rounded-3xl border border-border-warm bg-cream-card shadow-warm-sm"
                >
                  <div>
                    <header className="flex items-center justify-between bg-charcoal px-6 py-4 text-cream">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-saffron">
                          {table.name ?? `Table ${table.number}`}
                        </p>
                        <h3 className="font-serif text-4xl font-bold leading-none">
                          Table {table.number}
                        </h3>
                      </div>
                      <div className="text-right">
                        <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-cream/65">
                          Total Due
                        </span>
                        <span className="font-serif text-3xl font-bold text-saffron">
                          {formatPKR(total)}
                        </span>
                      </div>
                    </header>

                    <ul className="divide-y divide-dashed divide-border-warm px-6 py-2">
                      {table.orders.map((order) => (
                        <li key={order.id} className="py-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-ink-muted">
                              Order #{order.id.slice(-5).toUpperCase()}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] ${
                                order.status === "READY"
                                  ? "bg-saffron-soft text-saffron-deep"
                                  : "bg-status-ready-bg text-status-ready"
                              }`}
                            >
                              {order.status === "READY"
                                ? "Not served yet"
                                : "Served"}
                            </span>
                          </div>
                          <ul className="mt-2 space-y-1.5">
                            {order.items.map((item) => {
                              const addons = parseOrderAddons(item.addons);
                              return (
                                <li key={item.id} className="text-sm text-charcoal">
                                  <span className="font-semibold">
                                    {item.quantity}× {item.name}
                                  </span>
                                  {item.portion && (
                                    <span className="ml-1.5 text-xs text-saffron-deep">
                                      ({item.portion})
                                    </span>
                                  )}
                                  {addons.length > 0 && (
                                    <span className="block pl-4 text-xs text-ink-muted">
                                      + {addons.map((addon) => addon.name).join(", ")}
                                    </span>
                                  )}
                                  {item.note && (
                                    <span className="block pl-4 text-xs italic text-ink-muted">
                                      Note: {item.note}
                                    </span>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                          <p className="mt-2 text-right font-serif text-base font-semibold text-charcoal">
                            {formatPKR(order.total)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-3 border-t border-border-warm bg-cream-soft/50 p-5">
                    {readyOrders.length > 0 && (
                      <p className="text-xs font-medium text-ink-muted">
                        {readyOrders.length}{" "}
                        {readyOrders.length === 1 ? "order is" : "orders are"} not
                        served yet and excluded from this total.
                      </p>
                    )}
                    {actionErrors[table.id] && (
                      <p
                        role="alert"
                        className="rounded-xl bg-status-new-bg px-3 py-2 text-xs text-status-new"
                      >
                        {actionErrors[table.id]}
                      </p>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => void payTable(table, "CASH")}
                        disabled={isPending || servedOrders.length === 0}
                        className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-saffron px-4 text-xs font-bold uppercase tracking-[0.14em] text-charcoal shadow-warm-sm transition-colors hover:bg-charcoal hover:text-cream disabled:opacity-45"
                      >
                        <Banknote className="h-4 w-4" aria-hidden="true" />
                        <span>{isPending ? "Saving..." : "Paid (Cash)"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void payTable(table, "CARD")}
                        disabled={isPending || servedOrders.length === 0}
                        className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-charcoal px-4 text-xs font-bold uppercase tracking-[0.14em] text-cream transition-colors hover:bg-saffron hover:text-charcoal disabled:opacity-45"
                      >
                        <CreditCard className="h-4 w-4" aria-hidden="true" />
                        <span>{isPending ? "Saving..." : "Paid (Card)"}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
