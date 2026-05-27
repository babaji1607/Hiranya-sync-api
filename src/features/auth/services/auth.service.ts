import { db } from '../../../db/index.js';
import { appSettings } from '../../../db/schema/schema.js';
import { eq } from 'drizzle-orm';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { BaseError } from '../../../utils/baseError.js';
import { HTTP_STATUS } from '../../../utils/statusCodes.js';
import { logger } from '../../../utils/logger.js';

const MASTER_PASSWORD = "HIRANYA@MASTER2025";
const JWT_SECRET = process.env.JWT_SECRET || "hiranya-secret-key-2026";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

export class AuthService {
  /**
   * Login using password/pin.
   * Checks against master password override or the hash stored in app_settings.
   */
  public async login(password: string) {
    logger.debug("AuthService.login called");

    // 1. Check Master Password override
    if (password === MASTER_PASSWORD) {
      logger.info("Master password login successful");
      return this.generateToken({ role: 'admin', isMaster: true });
    }

    // 2. Get hash from DB
    const settings = await db
      .select()
      .from(appSettings)
      .where(eq(appSettings.key, 'auth.password_hash'))
      .limit(1);

    const setting = settings[0];
    if (!setting) {
      logger.error("auth.password_hash not found in app_settings table");
      throw new BaseError("Authentication system not initialized on server.", HTTP_STATUS.INTERNAL_SERVER_ERROR);
    }

    const hash = setting.value;

    // 3. Verify Argon2 hash (matching Tauri's auth_service.rs)
    try {
      const isValid = await argon2.verify(hash, password);
      if (!isValid) {
        throw new BaseError("Invalid credentials", HTTP_STATUS.UNAUTHORIZED);
      }
    } catch (err: any) {
      logger.error({ err: err.message }, "Argon2 verification error");
      throw new BaseError("Authentication failed", HTTP_STATUS.UNAUTHORIZED);
    }

    return this.generateToken({ role: 'admin', isMaster: false });
  }

  /**
   * Generate a JWT for the authenticated session
   */
  private generateToken(payload: object) {
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN as any });
    return { token };
  }
}

export const authService = new AuthService();
