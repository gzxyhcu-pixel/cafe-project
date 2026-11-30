import { app } from "./app";
import { env } from "./env";
import { prisma } from "./db";

async function main() {
  await prisma.$connect();
  app.listen(env.PORT, () => {
    console.log(`🚀 API up on http://localhost:${env.PORT}`);
    console.log(`📖 Try: GET /health`);
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
