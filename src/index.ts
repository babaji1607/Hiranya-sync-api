import "dotenv/config";
import app from "./app.js";
import { logger } from "./utils/logger.js";
import { db } from "./db/index.js";

const PORT = process.env.PORT || 3000;

app.listen(PORT, async () => {
  try {
    // Optionally check if DB is accessible
    await db.execute("SELECT 1");
    logger.info("Database connection established successfully.");
  } catch (err) {
    logger.error("Failed to connect to the database:", err as any);
  }
  logger.info(`Server is running on http://localhost:${PORT}`);
});