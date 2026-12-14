import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { createApp } from "./app.js";

const { DATABASE_URL, JWT_SECRET, PORT = "3000", WEB_ORIGINS = "" } = process.env;
const port = Number(PORT);
if (!DATABASE_URL || !JWT_SECRET || Buffer.byteLength(JWT_SECRET) < 32 || /^REPLACE_WITH_/.test(JWT_SECRET)) {
  throw new Error("Set DATABASE_URL and a random JWT_SECRET of at least 32 bytes in server/.env.");
}
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT must be between 1 and 65535.");

const prisma = new PrismaClient();
try {
  await prisma.$connect();
} catch (error) {
  await prisma.$disconnect();
  console.error("Could not connect to PostgreSQL. Check the database and DATABASE_URL.", error.errorCode ?? error.name);
  process.exit(1);
}

const server = createApp(prisma, JWT_SECRET, WEB_ORIGINS.split(",").map((value) => value.trim()).filter(Boolean))
  .listen(port, "0.0.0.0", () => console.log("Gambit API listening on port", port));

function stop() {
  server.close(async () => {
    await prisma.$disconnect();
  });
}
process.once("SIGINT", stop);
process.once("SIGTERM", stop);
