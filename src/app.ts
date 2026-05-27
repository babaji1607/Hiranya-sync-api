import express, { type Application } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { logger } from "./utils/logger.js";

// Import feature routes
import sampleRoutes from "./features/sample/routes/sample.routes.js";
import syncRoutes from "./features/sync/routes/sync.routes.js";
import accountsRoutes from "./features/accounts/routes/accounts.routes.js";
import salesInvoiceRoutes from "./features/sales_invoices/routes/sales_invoice.routes.js";
import voucherRoutes from "./features/vouchers/routes/voucher.routes.js";
import paymentRoutes from "./features/payments/routes/payment.routes.js";
import authRoutes from "./features/auth/routes/auth.routes.js";
import inventoryRoutes from "./features/inventory/routes/inventory.routes.js";

// Import middleware
import { errorHandler } from "./middleware/error.middleware.js";
import { protect } from "./middleware/auth.middleware.js";

// Import Swagger utilities
import swaggerUi from "swagger-ui-express";
import { getOpenApiSpec } from "./utils/swagger.js";

const app: Application = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
// @ts-ignore - pinoHttp ESM interop issue
app.use(pinoHttp({ logger }));

// Routes
app.get("/", (req, res) => {
  res.status(200).json({ status: "ok", message: "HiranyaAPI Server is operational." });
});

// Swagger API Docs
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(getOpenApiSpec()));

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/sample", protect, sampleRoutes);
app.use("/api/sync", syncRoutes);
app.use("/api/v1/accounts", protect, accountsRoutes);
app.use("/api/v1/inventory", protect, inventoryRoutes);
app.use("/api/v1/sales-invoices", protect, salesInvoiceRoutes);
app.use("/api/v1/vouchers", protect, voucherRoutes);
app.use("/api/v1/payments", protect, paymentRoutes);

// Global Error Handler (must be the last middleware)
app.use(errorHandler);

export default app;