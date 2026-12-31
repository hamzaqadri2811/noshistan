import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { Pool } from "pg";

config({ path: ".env.local" });

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is missing. Set it in .env.local before seeding.");
}

const pool = new Pool({ connectionString });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

const categorySeeds = [
  {
    name: "Burgers",
    sortOrder: 1,
    items: [
      { name: "Burns Road Smash Burger", description: "Double beef patty, cheddar, onion, and house sauce.", price: 950 },
      { name: "Gulshan Zinger", description: "Crispy chicken fillet, lettuce, and spicy mayo.", price: 750 },
      { name: "Clifton BBQ Chicken Burger", description: "Grilled chicken, smoky BBQ sauce, and pickles.", price: 850 },
    ],
  },
  {
    name: "Desi",
    sortOrder: 2,
    items: [
      { name: "Karachi Chicken Biryani", description: "Spiced basmati rice with tender chicken and raita.", price: 650 },
      { name: "Burns Road Beef Nihari", description: "Slow-cooked beef nihari served with naan.", price: 900 },
      { name: "Malai Boti Paratha Roll", description: "Creamy grilled chicken boti wrapped in a flaky paratha.", price: 550 },
    ],
  },
  {
    name: "Pizza",
    sortOrder: 3,
    items: [
      { name: "Defence Fajita Pizza", description: "Chicken fajita, capsicum, onion, and mozzarella.", price: 1250 },
      { name: "Karachi Tikka Pizza", description: "Chicken tikka, green chilli, and a tangy tomato base.", price: 1200 },
      { name: "Sea View Margherita", description: "Mozzarella, tomato, and fresh basil.", price: 1000 },
    ],
  },
  {
    name: "Drinks",
    sortOrder: 4,
    items: [
      { name: "Lyari Mint Lemonade", description: "Fresh lemon, mint, and a hint of black salt.", price: 250 },
      { name: "Mango Lassi", description: "Chilled yogurt blended with sweet mango.", price: 350 },
      { name: "Cold Coffee", description: "Iced coffee blended with milk.", price: 400 },
    ],
  },
];

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
    throw new Error("Set a valid ADMIN_EMAIL before seeding the admin staff account.");
  }

  await prisma.staff.upsert({
    where: { email: adminEmail },
    create: {
      email: adminEmail,
      name: process.env.ADMIN_NAME?.trim() || adminEmail.split("@")[0],
      role: "ADMIN",
    },
    update: {
      name: process.env.ADMIN_NAME?.trim() || adminEmail.split("@")[0],
      role: "ADMIN",
    },
  });

  for (const categorySeed of categorySeeds) {
    const existingCategory = await prisma.category.findFirst({
      where: { name: categorySeed.name },
    });
    const category =
      existingCategory ??
      (await prisma.category.create({
        data: {
          name: categorySeed.name,
          sortOrder: categorySeed.sortOrder,
        },
      }));

    for (const item of categorySeed.items) {
      const existingItem = await prisma.menuItem.findFirst({
        where: { name: item.name, categoryId: category.id },
      });
      if (!existingItem) {
        await prisma.menuItem.create({
          data: { ...item, categoryId: category.id },
        });
      }
    }
  }

  for (let number = 1; number <= 6; number += 1) {
    const existingTable = await prisma.table.findUnique({ where: { number } });
    if (!existingTable) {
      await prisma.table.create({
        data: { number, name: `Table ${number}` },
      });
    }
  }
}

main()
  .catch((error: unknown) => {
    console.error("Database seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
