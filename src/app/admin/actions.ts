"use server";

import { getPrismaClient } from "@/lib/prisma";
import { StaffRole } from "@/generated/prisma/enums";
import { getStaffActionAuthorizationError } from "@/lib/staff-auth";

type ActionFailure = { success: false; error: string };
type ActionResult = { success: true } | ActionFailure;
type MenuItemValues = {
  name: string;
  description: string;
  price: number;
  categoryId: string;
};

function isValidId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 100;
}

function validateName(value: unknown): string | null {
  if (typeof value !== "string" || value.trim().length === 0) {
    return "Name is required.";
  }
  if (value.trim().length > 120) {
    return "Name must be 120 characters or fewer.";
  }
  return null;
}

function validateMenuItemValues(input: unknown):
  | { success: true; values: MenuItemValues }
  | ActionFailure {
  if (typeof input !== "object" || input === null) {
    return { success: false, error: "Enter valid menu item details." };
  }

  if (!("name" in input) || !("description" in input) || !("price" in input) || !("categoryId" in input)) {
    return { success: false, error: "Enter valid menu item details." };
  }

  const nameError = validateName(input.name);
  if (nameError) {
    return { success: false, error: nameError };
  }
  const normalizedName =
    typeof input.name === "string" ? input.name.trim() : "";
  if (
    typeof input.description !== "string" ||
    input.description.length > 2000
  ) {
    return {
      success: false,
      error: "Description must be 2,000 characters or fewer.",
    };
  }
  if (
    typeof input.price !== "number" ||
    !Number.isSafeInteger(input.price) ||
    input.price <= 0 ||
    input.price > 2_147_483_647
  ) {
    return {
      success: false,
      error: "Price must be a positive whole number in rupees.",
    };
  }
  if (!isValidId(input.categoryId)) {
    return { success: false, error: "Choose a category." };
  }

  return {
    success: true,
    values: {
      name: normalizedName,
      description: input.description.trim(),
      price: input.price,
      categoryId: input.categoryId,
    },
  };
}

function hasPrismaErrorCode(error: unknown, code: string) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code
  );
}

async function categoryExists(categoryId: string) {
  return Boolean(
    await getPrismaClient().category.findUnique({
      where: { id: categoryId },
      select: { id: true },
    }),
  );
}

export async function createMenuItem(input: unknown): Promise<ActionResult> {
  const authorizationError = await getStaffActionAuthorizationError([
    StaffRole.ADMIN,
  ]);
  if (authorizationError) {
    return { success: false, error: authorizationError };
  }

  const validation = validateMenuItemValues(input);
  if (!validation.success) {
    return validation;
  }

  try {
    if (!(await categoryExists(validation.values.categoryId))) {
      return { success: false, error: "Choose an existing category." };
    }

    await getPrismaClient().menuItem.create({ data: validation.values });
    return { success: true };
  } catch (error) {
    console.error("Admin menu item creation failed.", error);
    return {
      success: false,
      error: "Could not create this menu item. Please try again.",
    };
  }
}

export async function updateMenuItem(
  id: unknown,
  input: unknown,
): Promise<ActionResult> {
  const authorizationError = await getStaffActionAuthorizationError([
    StaffRole.ADMIN,
  ]);
  if (authorizationError) {
    return { success: false, error: authorizationError };
  }

  if (!isValidId(id)) {
    return { success: false, error: "Invalid menu item." };
  }
  const validation = validateMenuItemValues(input);
  if (!validation.success) {
    return validation;
  }

  try {
    if (!(await categoryExists(validation.values.categoryId))) {
      return { success: false, error: "Choose an existing category." };
    }

    const result = await getPrismaClient().menuItem.updateMany({
      where: { id },
      data: validation.values,
    });
    if (result.count !== 1) {
      return { success: false, error: "Menu item not found." };
    }
    return { success: true };
  } catch (error) {
    console.error("Admin menu item update failed.", error);
    return {
      success: false,
      error: "Could not update this menu item. Please try again.",
    };
  }
}

export async function deleteMenuItem(id: unknown): Promise<ActionResult> {
  const authorizationError = await getStaffActionAuthorizationError([
    StaffRole.ADMIN,
  ]);
  if (authorizationError) {
    return { success: false, error: authorizationError };
  }

  if (!isValidId(id)) {
    return { success: false, error: "Invalid menu item." };
  }

  try {
    const result = await getPrismaClient().menuItem.deleteMany({ where: { id } });
    if (result.count !== 1) {
      return { success: false, error: "Menu item not found." };
    }
    return { success: true };
  } catch (error) {
    if (hasPrismaErrorCode(error, "P2003")) {
      return {
        success: false,
        error:
          "This item is in order history and cannot be deleted. Mark it unavailable instead.",
      };
    }
    console.error("Admin menu item deletion failed.", error);
    return {
      success: false,
      error: "Could not delete this menu item. Please try again.",
    };
  }
}

export async function setMenuItemAvailability(
  id: unknown,
  isAvailable: unknown,
): Promise<ActionResult> {
  const authorizationError = await getStaffActionAuthorizationError([
    StaffRole.ADMIN,
  ]);
  if (authorizationError) {
    return { success: false, error: authorizationError };
  }

  if (!isValidId(id) || typeof isAvailable !== "boolean") {
    return { success: false, error: "Invalid menu item availability update." };
  }

  try {
    const result = await getPrismaClient().menuItem.updateMany({
      where: { id },
      data: { isAvailable },
    });
    if (result.count !== 1) {
      return { success: false, error: "Menu item not found." };
    }
    return { success: true };
  } catch (error) {
    console.error("Admin menu item availability update failed.", error);
    return {
      success: false,
      error: "Could not update menu item availability. Please try again.",
    };
  }
}

export async function createCategory(name: unknown): Promise<ActionResult> {
  const authorizationError = await getStaffActionAuthorizationError([
    StaffRole.ADMIN,
  ]);
  if (authorizationError) {
    return { success: false, error: authorizationError };
  }

  const nameError = validateName(name);
  if (nameError) {
    return { success: false, error: nameError };
  }
  const normalizedName = typeof name === "string" ? name.trim() : "";

  try {
    const prisma = getPrismaClient();
    const result = await prisma.category.aggregate({
      _max: { sortOrder: true },
    });
    await prisma.category.create({
      data: {
        name: normalizedName,
        sortOrder: (result._max.sortOrder ?? 0) + 1,
      },
    });
    return { success: true };
  } catch (error) {
    console.error("Admin category creation failed.", error);
    return {
      success: false,
      error: "Could not create this category. Please try again.",
    };
  }
}

export async function renameCategory(
  id: unknown,
  name: unknown,
): Promise<ActionResult> {
  const authorizationError = await getStaffActionAuthorizationError([
    StaffRole.ADMIN,
  ]);
  if (authorizationError) {
    return { success: false, error: authorizationError };
  }

  if (!isValidId(id)) {
    return { success: false, error: "Invalid category." };
  }
  const nameError = validateName(name);
  if (nameError) {
    return { success: false, error: nameError };
  }
  const normalizedName = typeof name === "string" ? name.trim() : "";

  try {
    const result = await getPrismaClient().category.updateMany({
      where: { id },
      data: { name: normalizedName },
    });
    if (result.count !== 1) {
      return { success: false, error: "Category not found." };
    }
    return { success: true };
  } catch (error) {
    console.error("Admin category rename failed.", error);
    return {
      success: false,
      error: "Could not rename this category. Please try again.",
    };
  }
}

export async function deleteCategory(id: unknown): Promise<ActionResult> {
  const authorizationError = await getStaffActionAuthorizationError([
    StaffRole.ADMIN,
  ]);
  if (authorizationError) {
    return { success: false, error: authorizationError };
  }

  if (!isValidId(id)) {
    return { success: false, error: "Invalid category." };
  }

  try {
    return await getPrismaClient().$transaction(async (transaction) => {
      const category = await transaction.category.findUnique({
        where: { id },
        select: { _count: { select: { menuItems: true } } },
      });
      if (!category) {
        return { success: false, error: "Category not found." };
      }
      if (category._count.menuItems > 0) {
        return {
          success: false,
          error: "Delete or move this category's menu items before deleting it.",
        };
      }

      await transaction.category.delete({ where: { id } });
      return { success: true };
    });
  } catch (error) {
    if (hasPrismaErrorCode(error, "P2003")) {
      return {
        success: false,
        error: "This category has menu items and cannot be deleted.",
      };
    }
    console.error("Admin category deletion failed.", error);
    return {
      success: false,
      error: "Could not delete this category. Please try again.",
    };
  }
}

export async function createTable(): Promise<
  | { success: true; tableNumber: number }
  | ActionFailure
> {
  const authorizationError = await getStaffActionAuthorizationError([
    StaffRole.ADMIN,
  ]);
  if (authorizationError) {
    return { success: false, error: authorizationError };
  }

  try {
    const table = await getPrismaClient().$transaction(async (transaction) => {
      const result = await transaction.table.aggregate({
        _max: { number: true },
      });
      const number = (result._max.number ?? 0) + 1;
      if (number > 2_147_483_647) {
        return null;
      }
      return transaction.table.create({ data: { number } });
    });
    if (!table) {
      return {
        success: false,
        error: "The maximum table number has been reached.",
      };
    }
    return { success: true, tableNumber: table.number };
  } catch (error) {
    if (hasPrismaErrorCode(error, "P2002")) {
      return {
        success: false,
        error: "The next table number was just taken. Refresh and try again.",
      };
    }
    console.error("Admin table creation failed.", error);
    return {
      success: false,
      error: "Could not create the next table. Please try again.",
    };
  }
}

export async function setTableActive(
  id: unknown,
  isActive: unknown,
): Promise<ActionResult> {
  const authorizationError = await getStaffActionAuthorizationError([
    StaffRole.ADMIN,
  ]);
  if (authorizationError) {
    return { success: false, error: authorizationError };
  }

  if (!isValidId(id) || typeof isActive !== "boolean") {
    return { success: false, error: "Invalid table status update." };
  }

  try {
    const result = await getPrismaClient().table.updateMany({
      where: { id },
      data: { isActive },
    });
    if (result.count !== 1) {
      return { success: false, error: "Table not found." };
    }
    return { success: true };
  } catch (error) {
    console.error("Admin table status update failed.", error);
    return {
      success: false,
      error: "Could not update this table. Please try again.",
    };
  }
}
