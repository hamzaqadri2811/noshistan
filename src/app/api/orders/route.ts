import { OrderStatus } from "@/generated/prisma/enums";
import {
  calculatePlateUnitPrice,
  getAddonById,
  getPortionOption,
  type PortionId,
  type SelectedAddon,
} from "@/lib/plate-builder";
import { getPrismaClient } from "@/lib/prisma";

const MAX_DATABASE_INT = 2_147_483_647;

type OrderItemRequest = {
  menuItemId: string;
  quantity: number;
  portion?: PortionId;
  addonIds?: string[];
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

function isPortionId(value: unknown): value is PortionId {
  return value === "single" || value === "double" || value === "family";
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

  const validatedItems: OrderItemRequest[] = [];

  for (const item of items) {
    if (!isRecord(item)) {
      return { success: false, error: "The order contains an invalid item." };
    }

    const { menuItemId, quantity, portion, addonIds, note } = item;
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
    if (portion !== undefined && portion !== null && !isPortionId(portion)) {
      return {
        success: false,
        error: "Invalid portion size selected.",
      };
    }

    const normalizedAddonIds: string[] = [];
    if (addonIds !== undefined && addonIds !== null) {
      if (!Array.isArray(addonIds) || addonIds.length > 20) {
        return { success: false, error: "Invalid add-ons selected." };
      }
      const seenAddons = new Set<string>();
      for (const addonId of addonIds) {
        if (typeof addonId !== "string" || !getAddonById(addonId)) {
          return { success: false, error: "Unknown add-on selected." };
        }
        if (!seenAddons.has(addonId)) {
          seenAddons.add(addonId);
          normalizedAddonIds.push(addonId);
        }
      }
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

    validatedItems.push({
      menuItemId,
      quantity,
      portion: isPortionId(portion) ? portion : undefined,
      addonIds: normalizedAddonIds,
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
    return Response.json(
      { error: "Invalid JSON in order request." },
      { status: 400 },
    );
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

      const uniqueMenuItemIds = [
        ...new Set(orderRequest.items.map((item) => item.menuItemId)),
      ];

      const availableItems = await transaction.menuItem.findMany({
        where: {
          id: { in: uniqueMenuItemIds },
          isAvailable: true,
        },
        select: { id: true, price: true },
      });

      if (availableItems.length !== uniqueMenuItemIds.length) {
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

        const portionId: PortionId = requestedItem.portion ?? "single";
        const addonIds = requestedItem.addonIds ?? [];
        const selectedAddons: SelectedAddon[] = addonIds.flatMap((id) => {
          const addon = getAddonById(id);
          return addon
            ? [{ id: addon.id, name: addon.name, price: addon.price, group: addon.group }]
            : [];
        });

        const unitPrice = calculatePlateUnitPrice(
          menuItem.price,
          portionId,
          addonIds,
        );
        const lineTotal = unitPrice * requestedItem.quantity;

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

        const portionLabel = requestedItem.portion
          ? getPortionOption(requestedItem.portion).label
          : null;

        orderItems.push({
          menuItem: { connect: { id: menuItem.id } },
          quantity: requestedItem.quantity,
          priceAtOrder: unitPrice,
          portion: portionLabel,
          addons: selectedAddons.length > 0 ? selectedAddons : undefined,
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
