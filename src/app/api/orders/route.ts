import { OrderStatus } from "@/generated/prisma/enums";
import { getPrismaClient } from "@/lib/prisma";

const MAX_DATABASE_INT = 2_147_483_647;

type OrderItemRequest = {
  menuItemId: string;
  quantity: number;
  note?: string;
};

type OrderRequest = {
  tableNumber: number;
  customerName: string | null;
  items: OrderItemRequest[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseOrderRequest(
  value: unknown,
):
  | { success: true; data: OrderRequest }
  | { success: false; error: string } {
  if (!isRecord(value)) {
    return { success: false, error: "Invalid order request." };
  }

  const { tableNumber, customerName, items } = value;
  if (
    typeof tableNumber !== "number" ||
    !Number.isSafeInteger(tableNumber) ||
    tableNumber < 1
  ) {
    return { success: false, error: "A valid table number is required." };
  }
  if (
    customerName !== undefined &&
    customerName !== null &&
    (typeof customerName !== "string" || customerName.length > 100)
  ) {
    return {
      success: false,
      error: "Your name must be 100 characters or fewer.",
    };
  }
  if (!Array.isArray(items) || items.length === 0) {
    return {
      success: false,
      error: "Add at least one menu item to your order.",
    };
  }
  if (items.length > 100) {
    return {
      success: false,
      error: "An order cannot contain more than 100 different items.",
    };
  }

  const seenItemIds = new Set<string>();
  const validatedItems: OrderItemRequest[] = [];

  for (const item of items) {
    if (!isRecord(item)) {
      return { success: false, error: "The order contains an invalid item." };
    }

    const { menuItemId, quantity, note } = item;
    if (
      typeof menuItemId !== "string" ||
      menuItemId.length === 0 ||
      menuItemId.length > 100
    ) {
      return {
        success: false,
        error: "The order contains an invalid menu item.",
      };
    }
    if (seenItemIds.has(menuItemId)) {
      return {
        success: false,
        error: "Each menu item can only appear once in an order.",
      };
    }
    if (
      typeof quantity !== "number" ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      quantity > MAX_DATABASE_INT
    ) {
      return {
        success: false,
        error: "Each item quantity must be a positive whole number.",
      };
    }
    if (
      note !== undefined &&
      note !== null &&
      (typeof note !== "string" || note.length > 500)
    ) {
      return {
        success: false,
        error: "Item notes must be 500 characters or fewer.",
      };
    }

    seenItemIds.add(menuItemId);
    validatedItems.push({
      menuItemId,
      quantity,
      note: typeof note === "string" ? note.trim() || undefined : undefined,
    });
  }

  return {
    success: true,
    data: {
      tableNumber,
      customerName:
        typeof customerName === "string" ? customerName.trim() || null : null,
      items: validatedItems,
    },
  };
}

export async function POST(request: Request) {
  let requestBody: unknown;
  try {
    requestBody = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON in order request." }, { status: 400 });
  }

  const parsedRequest = parseOrderRequest(requestBody);
  if (!parsedRequest.success) {
    return Response.json({ error: parsedRequest.error }, { status: 400 });
  }
  const orderRequest = parsedRequest.data;

  try {
    const result = await getPrismaClient().$transaction(async (transaction) => {
      const table = await transaction.table.findUnique({
        where: { number: orderRequest.tableNumber },
        select: { id: true, isActive: true },
      });

      if (!table?.isActive) {
        return {
          error: "This table is not available.",
          status: 404,
        } as const;
      }

      const availableItems = await transaction.menuItem.findMany({
        where: {
          id: { in: orderRequest.items.map((item) => item.menuItemId) },
          isAvailable: true,
        },
        select: { id: true, price: true },
      });

      if (availableItems.length !== orderRequest.items.length) {
        return {
          error:
            "One or more menu items are no longer available. Refresh the menu and try again.",
          status: 409,
        } as const;
      }

      const availableItemsById = new Map(
        availableItems.map((item) => [item.id, item]),
      );
      let total = 0;
      const orderItems = [];

      for (const requestedItem of orderRequest.items) {
        const menuItem = availableItemsById.get(requestedItem.menuItemId);
        if (!menuItem) {
          return {
            error:
              "One or more menu items are no longer available. Refresh the menu and try again.",
            status: 409,
          } as const;
        }
        if (menuItem.price < 0) {
          return {
            error: "A menu item has invalid pricing and cannot be ordered.",
            status: 409,
          } as const;
        }

        const lineTotal = menuItem.price * requestedItem.quantity;
        if (
          !Number.isSafeInteger(lineTotal) ||
          lineTotal > MAX_DATABASE_INT - total
        ) {
          return {
            error: "The order total exceeds the supported limit.",
            status: 400,
          } as const;
        }
        total += lineTotal;

        orderItems.push({
          menuItem: { connect: { id: menuItem.id } },
          quantity: requestedItem.quantity,
          priceAtOrder: menuItem.price,
          note: requestedItem.note ?? null,
        });
      }

      const order = await transaction.order.create({
        data: {
          tableId: table.id,
          customerName: orderRequest.customerName,
          total,
          status: OrderStatus.NEW,
          items: { create: orderItems },
        },
        select: { id: true },
      });

      return { orderId: order.id } as const;
    });

    if ("error" in result) {
      return Response.json(
        { error: result.error },
        { status: result.status },
      );
    }
    return Response.json({ orderId: result.orderId }, { status: 201 });
  } catch (error) {
    console.error("Order creation failed.", error);
    return Response.json(
      { error: "Unable to place your order right now. Please try again." },
      { status: 500 },
    );
  }
}
