export type CashierOrderStatus = "READY" | "SERVED";

export type CashierOrder = {
  id: string;
  status: CashierOrderStatus;
  total: number;
  items: {
    id: string;
    name: string;
    quantity: number;
    note: string | null;
  }[];
};

export type CashierTable = {
  id: string;
  number: number;
  name: string | null;
  orders: CashierOrder[];
};

export type CashierData = {
  summary: {
    salesTotal: number;
    orderCount: number;
    cashTotal: number;
    cardTotal: number;
  };
  tables: CashierTable[];
};
