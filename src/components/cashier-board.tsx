"use client";

import { useEffect, useState } from "react";
import { markTablePaid } from "@/app/cashier/actions";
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
    Array.isArray(value.items) &&
    value.items.every(
      (item: unknown) =>
        typeof item === "object" &&
        item !== null &&
        "id" in item &&
        typeof item.id === "string" &&
        "name" in item &&
        typeof item.name === "string" &&
        "quantity" in item &&
        typeof item.quantity === "number" &&
        "note" in item &&
        (typeof item.note === "string" || item.note === null),
    )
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

function formatRupees(amount: number) {
  return `Rs. ${amount.toLocaleString("en-PK")}`;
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
      `Mark ${formatRupees(total)} paid by ${methodLabel} for Table ${table.number}?`,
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
        `Recorded ${formatRupees(result.paidTotal)} for ${result.paidOrderCount} ${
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

  const realtimeMessage =
    realtimeStatus === "connected"
      ? "Realtime connected; polling every 15 seconds."
      : realtimeStatus === "connecting"
        ? "Connecting to Realtime; polling every 15 seconds."
        : realtimeStatus === "unconfigured"
          ? "Realtime is not configured; polling every 15 seconds."
          : "Realtime disconnected; polling every 15 seconds.";

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl space-y-8 px-4 py-6">
      <header className="border-b border-black pb-4">
        <h1 className="text-2xl font-semibold">Noshistan Cashier</h1>
        <p className="mt-1 text-sm" role="status" aria-live="polite">
          {realtimeMessage}
        </p>
      </header>

      {refreshError && (
        <p role="alert" className="border border-black p-3 text-sm">
          {refreshError}
        </p>
      )}
      {paymentNotice && (
        <p role="status" className="border border-black p-3 text-sm">
          {paymentNotice}
        </p>
      )}

      <section aria-labelledby="summary-heading">
        <h2 id="summary-heading" className="mb-4 text-xl font-semibold">
          Today&apos;s summary
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <article className="border border-black p-3">
            <h3 className="text-sm">Total sales</h3>
            <p className="mt-1 text-lg font-semibold">
              {formatRupees(data.summary.salesTotal)}
            </p>
          </article>
          <article className="border border-black p-3">
            <h3 className="text-sm">Orders today</h3>
            <p className="mt-1 text-lg font-semibold">
              {data.summary.orderCount}
            </p>
          </article>
          <article className="border border-black p-3">
            <h3 className="text-sm">Cash</h3>
            <p className="mt-1 text-lg font-semibold">
              {formatRupees(data.summary.cashTotal)}
            </p>
          </article>
          <article className="border border-black p-3">
            <h3 className="text-sm">Card</h3>
            <p className="mt-1 text-lg font-semibold">
              {formatRupees(data.summary.cardTotal)}
            </p>
          </article>
        </div>
      </section>

      <section aria-labelledby="bills-heading">
        <h2 id="bills-heading" className="mb-4 text-xl font-semibold">
          Unpaid bills
        </h2>
        {data.tables.length === 0 ? (
          <p>No unpaid bills</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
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
                  className="space-y-4 border border-black p-4"
                >
                  <header>
                    <h3 className="text-3xl font-semibold">
                      Table {table.number}
                    </h3>
                    {table.name && <p className="mt-1">{table.name}</p>}
                  </header>

                  <ul className="space-y-4 border-y border-gray-400 py-3">
                    {table.orders.map((order) => (
                      <li key={order.id} className="space-y-2">
                        <p className="break-all text-sm">
                          Order #{order.id} ·{" "}
                          {order.status === "READY"
                            ? "Not served yet"
                            : "Served · Unpaid"}
                        </p>
                        <ul className="space-y-1">
                          {order.items.map((item) => (
                            <li key={item.id}>
                              {item.quantity} × {item.name}
                              {item.note && (
                                <p className="ml-4 text-sm">Note: {item.note}</p>
                              )}
                            </li>
                          ))}
                        </ul>
                        <p className="text-sm">
                          Order total: {formatRupees(order.total)}
                        </p>
                      </li>
                    ))}
                  </ul>

                  <p className="flex justify-between font-semibold">
                    <span>Total due for served orders</span>
                    <span>{formatRupees(total)}</span>
                  </p>

                  {readyOrders.length > 0 && (
                    <p className="text-sm">
                      {readyOrders.length}{" "}
                      {readyOrders.length === 1 ? "order is" : "orders are"} not
                      served yet and excluded from this bill.
                    </p>
                  )}
                  {actionErrors[table.id] && (
                    <p role="alert" className="border border-black p-2 text-sm">
                      {actionErrors[table.id]}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => void payTable(table, "CASH")}
                      disabled={isPending || servedOrders.length === 0}
                      className="border border-black px-3 py-3 disabled:opacity-50"
                    >
                      {isPending ? "Processing..." : "Mark Paid (Cash)"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void payTable(table, "CARD")}
                      disabled={isPending || servedOrders.length === 0}
                      className="border border-black px-3 py-3 disabled:opacity-50"
                    >
                      {isPending ? "Processing..." : "Mark Paid (Card)"}
                    </button>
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
