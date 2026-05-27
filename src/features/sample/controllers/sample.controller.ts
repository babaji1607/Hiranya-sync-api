import type { Request, Response } from "express";
import { asyncHandler } from "../../../middleware/asyncHandler.js";
import { HTTP_STATUS } from "../../../utils/statusCodes.js";
import { logger } from "../../../utils/logger.js";
import { db } from "../../../db/index.js";

export const getSampleMessage = asyncHandler(async (req: Request, res: Response) => {
  // Using all log levels to demonstrate the colorful output
  logger.debug("Debug: Checking sample endpoint...");
  
  // Example of using db
  // const users = await db.query.users.findMany();
  
  logger.info("Info: Sample message retrieved successfully.");
  logger.warn("Warn: This is a sample warning.");
  logger.error(new Error("Error: Simulating a sample error!"));
  logger.fatal("Fatal: A simulated critical issue occurred!");

  res.status(HTTP_STATUS.OK).json({
    success: true,
    message: "Hello from the sample controller!",
  });
});