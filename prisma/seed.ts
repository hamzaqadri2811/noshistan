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

type SeedItem = {
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  isFeatured?: boolean;
  spiceLevel?: number;
};

type SeedCategory = {
  name: string;
  sortOrder: number;
  items: SeedItem[];
};

const categorySeeds: SeedCategory[] = [
  {
    name: "Biryani",
    sortOrder: 1,
    items: [
      {
        name: "Karachi Chicken Biryani",
        description:
          "Long-grain aged basmati layered with spiced chicken, saffron milk, golden fried onions, and cooling mint.",
        price: 650,
        imageUrl: "/images/biryani-chicken.jpg",
        isFeatured: true,
        spiceLevel: 2,
      },
      {
        name: "Sindhi Mutton Biryani",
        description:
          "Slow-braised mutton dum biryani with spiced potatoes, dried aloo bukhara plums, and fiery Karachi masala.",
        price: 980,
        imageUrl: "/images/biryani-mutton.jpg",
        isFeatured: true,
        spiceLevel: 3,
      },
      {
        name: "Beef Yakhni Pulao",
        description:
          "Fragrant bone-broth basmati rice studded with melt-in-mouth beef, whole spices, and caramelized onion.",
        price: 820,
        imageUrl: "/images/biryani-pulao.jpg",
        spiceLevel: 1,
      },
      {
        name: "Zafrani Paneer Biryani",
        description:
          "Charred cottage cheese cubes folded into saffron-tinted rice with toasted cashews and fresh herbs.",
        price: 680,
        imageUrl: "/images/biryani-paneer.jpg",
        spiceLevel: 1,
      },
    ],
  },
  {
    name: "Karahi",
    sortOrder: 2,
    items: [
      {
        name: "Shinwari Mutton Karahi",
        description:
          "Seared hot in a hammered iron wok with vine tomatoes, black pepper, green chillies, and fresh ginger.",
        price: 2450,
        imageUrl: "/images/karahi-mutton.jpg",
        isFeatured: true,
        spiceLevel: 2,
      },
      {
        name: "Butter Chicken Handi",
        description:
          "Smoky tandoori chicken simmered in velvety tomato, cultured butter, cream, and toasted kasuri methi.",
        price: 1450,
        imageUrl: "/images/karahi-butter-chicken.jpg",
        isFeatured: true,
        spiceLevel: 1,
      },
      {
        name: "Peshawari Charsi Karahi",
        description:
          "Blistered free-range chicken tossed with whole green chillies, crushed garlic, and charred tomatoes.",
        price: 1650,
        imageUrl: "/images/karahi-chicken.jpg",
        spiceLevel: 3,
      },
      {
        name: "Smoked Beef Nihari",
        description:
          "Overnight slow-cooked beef shank in spiced marrow gravy finished with ginger matchsticks, lime, and coriander.",
        price: 950,
        imageUrl: "/images/karahi-nihari.jpg",
        spiceLevel: 2,
      },
    ],
  },
  {
    name: "BBQ",
    sortOrder: 3,
    items: [
      {
        name: "Charcoal Seekh Kebab",
        description:
          "Hand-minced spiced beef skewers seared over glowing embers, glazed with butter and served with mint chutney.",
        price: 790,
        imageUrl: "/images/bbq-seekh.jpg",
        isFeatured: true,
        spiceLevel: 2,
      },
      {
        name: "Malai Boti Skewers",
        description:
          "Velvety cream-and-cardamom marinated chicken bites char-grilled till tender and lightly blistered.",
        price: 850,
        imageUrl: "/images/bbq-malai-boti.jpg",
        spiceLevel: 0,
      },
      {
        name: "Charcoal Roasted Chicken",
        description:
          "Whole spiced chicken slow-roasted in cast iron with green herbs, fiery chilli glaze, and warm jus.",
        price: 1180,
        imageUrl: "/images/bbq-tikka.jpg",
        spiceLevel: 2,
      },
      {
        name: "Chapli Kebab Trio",
        description:
          "Crisp Peshawari flat beef patties studded with crushed coriander, pomegranate seeds, and charred tomato.",
        price: 720,
        imageUrl: "/images/bbq-chapli.jpg",
        spiceLevel: 2,
      },
    ],
  },
  {
    name: "Breads",
    sortOrder: 4,
    items: [
      {
        name: "Garlic Butter Naan",
        description:
          "Blistered clay-oven naan brushed generously with roasted garlic butter and fresh chopped coriander.",
        price: 140,
        imageUrl: "/images/bread-garlic-naan.jpg",
        spiceLevel: 0,
      },
      {
        name: "Roghni Naan",
        description:
          "Fluffy traditional tandoori bread glazed with warm ghee and dusted with toasted white sesame seeds.",
        price: 120,
        imageUrl: "/images/bread-roghni-naan.jpg",
        spiceLevel: 0,
      },
      {
        name: "Flaky Laccha Paratha",
        description:
          "Golden spiral-layered whole wheat griddle bread — shatteringly crisp outside and cloud-soft inside.",
        price: 150,
        imageUrl: "/images/bread-paratha.jpg",
        spiceLevel: 0,
      },
    ],
  },
  {
    name: "Drinks",
    sortOrder: 5,
    items: [
      {
        name: "Mint Margarita",
        description:
          "Icy crushed garden mint, fresh key lime, black salt, and sparkling soda served tall over crushed ice.",
        price: 320,
        imageUrl: "/images/drink-mint-margarita.jpg",
        isFeatured: true,
        spiceLevel: 0,
      },
      {
        name: "Alphonso Mango Lassi",
        description:
          "Thick chilled yogurt whipped with ripe golden mango pulp and a fragrant whisper of green cardamom.",
        price: 390,
        imageUrl: "/images/drink-mango-lassi.jpg",
        spiceLevel: 0,
      },
      {
        name: "Kashmiri Pink Chai",
        description:
          "Velvety rose-hued noon chai crowned with crushed green pistachios and toasted slivered almonds.",
        price: 340,
        imageUrl: "/images/drink-kashmiri-chai.jpg",
        spiceLevel: 0,
      },
    ],
  },
  {
    name: "Desserts",
    sortOrder: 6,
    items: [
      {
        name: "Saffron Pistachio Baklava",
        description:
          "Crisp golden pastry layers drenched in saffron-rose syrup and generously packed with crushed green pistachios.",
        price: 450,
        imageUrl: "/images/dessert-shahi-tukray.jpg",
        isFeatured: true,
        spiceLevel: 0,
      },
      {
        name: "Warm Gulab Jamun",
        description:
          "Golden caramelized khoya dumplings bathed in warm rose-cardamom syrup with crushed almonds.",
        price: 360,
        imageUrl: "/images/dessert-gulab-jamun.jpg",
        spiceLevel: 0,
      },
    ],
  },
];

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (adminEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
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
    console.log(`Synced admin staff account: ${adminEmail}`);
  } else {
    const existingStaffCount = await prisma.staff.count();
    console.log(`ADMIN_EMAIL not set; preserving ${existingStaffCount} existing staff account(s).`);
  }

  // Upsert demo categories and rich 20-item menu
  const seededCategoryIds = new Set<string>();
  const seededItemIds = new Set<string>();

  for (const categorySeed of categorySeeds) {
    let category = await prisma.category.findFirst({
      where: { name: categorySeed.name },
    });

    if (!category) {
      category = await prisma.category.create({
        data: {
          name: categorySeed.name,
          sortOrder: categorySeed.sortOrder,
        },
      });
    } else if (category.sortOrder !== categorySeed.sortOrder) {
      category = await prisma.category.update({
        where: { id: category.id },
        data: { sortOrder: categorySeed.sortOrder },
      });
    }
    seededCategoryIds.add(category.id);

    for (const item of categorySeed.items) {
      const existingItem = await prisma.menuItem.findFirst({
        where: { name: item.name },
      });

      if (!existingItem) {
        const created = await prisma.menuItem.create({
          data: {
            name: item.name,
            description: item.description,
            price: item.price,
            imageUrl: item.imageUrl,
            isAvailable: true,
            isFeatured: item.isFeatured ?? false,
            spiceLevel: item.spiceLevel ?? 0,
            categoryId: category.id,
          },
        });
        seededItemIds.add(created.id);
      } else {
        const updated = await prisma.menuItem.update({
          where: { id: existingItem.id },
          data: {
            description: item.description,
            price: item.price,
            imageUrl: item.imageUrl,
            isAvailable: true,
            isFeatured: item.isFeatured ?? false,
            spiceLevel: item.spiceLevel ?? 0,
            categoryId: category.id,
          },
        });
        seededItemIds.add(updated.id);
      }
    }
  }

  // Hide legacy old demo items (e.g. "test fries", old burgers/pizza) without breaking historical OrderItem FKs
  const legacyItems = await prisma.menuItem.findMany({
    where: { id: { notIn: [...seededItemIds] } },
    select: { id: true, name: true },
  });
  for (const legacy of legacyItems) {
    try {
      await prisma.menuItem.delete({ where: { id: legacy.id } });
      console.log(`Removed legacy item: ${legacy.name}`);
    } catch {
      await prisma.menuItem.update({
        where: { id: legacy.id },
        data: { isAvailable: false, isFeatured: false },
      });
      console.log(`Marked legacy item with order history unavailable: ${legacy.name}`);
    }
  }

  // Remove empty legacy categories (Burgers, Pizza, Desi) if no items remain
  const legacyCategories = await prisma.category.findMany({
    where: { id: { notIn: [...seededCategoryIds] } },
    select: { id: true, name: true, _count: { select: { menuItems: true } } },
  });
  for (const cat of legacyCategories) {
    if (cat._count.menuItems === 0) {
      await prisma.category.delete({ where: { id: cat.id } });
      console.log(`Removed empty legacy category: ${cat.name}`);
    }
  }

  // Ensure 6 active tables
  for (let number = 1; number <= 6; number += 1) {
    await prisma.table.upsert({
      where: { number },
      create: { number, name: `Table ${number}`, isActive: true },
      update: { isActive: true },
    });
  }

  console.log(`Seed complete: ${seededCategoryIds.size} categories, ${seededItemIds.size} active items, 6 tables.`);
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
