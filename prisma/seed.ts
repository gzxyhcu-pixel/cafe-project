import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL ?? "admin@restaurant.local";
  const password = process.env.ADMIN_PASSWORD ?? "Admin@12345";
  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, passwordHash, name: "Admin", role: Role.ADMIN },
  });

  const cats = [
    { nameAr: "مقبلات", nameEn: "Appetizers", slug: "appetizers", sortOrder: 1 },
    { nameAr: "أطباق رئيسية", nameEn: "Main Courses", slug: "main", sortOrder: 2 },
    { nameAr: "حلويات", nameEn: "Desserts", slug: "desserts", sortOrder: 3 },
    { nameAr: "مشروبات", nameEn: "Drinks", slug: "drinks", sortOrder: 4 },
  ];

  for (const c of cats) {
    await prisma.category.upsert({ where: { slug: c.slug }, update: {}, create: c });
  }

  const main = await prisma.category.findUniqueOrThrow({ where: { slug: "main" } });
  const apps = await prisma.category.findUniqueOrThrow({ where: { slug: "appetizers" } });

  const items = [
    { categoryId: apps.id, nameAr: "حمص", nameEn: "Hummus", price: 3.5, isFeatured: true },
    { categoryId: apps.id, nameAr: "تبولة", nameEn: "Tabbouleh", price: 4.0 },
    { categoryId: main.id, nameAr: "شاورما دجاج", nameEn: "Chicken Shawarma", price: 8.5, isFeatured: true },
    { categoryId: main.id, nameAr: "كباب لحم", nameEn: "Beef Kebab", price: 11.0 },
  ];

  for (const i of items) {
    await prisma.menuItem.create({ data: { ...i, price: i.price as any } });
  }

  const settings: Record<string, string> = {
    restaurant_name: "مطعم الشام",
    phone: "+963900000000",
    address: "دمشق - شارع الحمرا",
    working_hours: "12:00 - 23:30",
    instagram: "https://instagram.com/example",
    whatsapp: "https://wa.me/963900000000",
  };

  for (const [key, value] of Object.entries(settings)) {
    await prisma.siteSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }

  console.log("✅ Seed done. Admin:", email);
}

main().finally(() => prisma.$disconnect());
