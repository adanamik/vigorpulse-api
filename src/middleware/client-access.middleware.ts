import { Injectable, NestMiddleware, ForbiddenException, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NextFunction, Request, Response } from "express";
import * as admin from "firebase-admin";

@Injectable()
export class ClientAccessMiddleware implements NestMiddleware {
  private readonly logger = new Logger(ClientAccessMiddleware.name);

  constructor(private readonly config: ConfigService) {}

  async use(req: Request, _res: Response, next: NextFunction) {
    if (req.method === "OPTIONS") {
      return next();
    }

    const enabled =
      this.config.get<string>("CLIENT_ACCESS_ENABLED") === "true" ||
      (this.config.get<string>("NODE_ENV") === "production" &&
        this.config.get<string>("CLIENT_ACCESS_ENABLED") !== "false");

    if (!enabled) {
      return next();
    }

    const allowedClients = (this.config.get<string>("ALLOWED_CLIENT_IDS") || "")
      .split(",")
      .map(client => client.trim())
      .filter(Boolean);

    const clientId = req.header("x-vigorpulse-client");

    if (!clientId || !allowedClients.includes(clientId)) {
      throw new ForbiddenException("Client is not allowed to access this API.");
    }

    const adminClientIds = (this.config.get<string>("ADMIN_CLIENT_IDS") || "")
      .split(",")
      .map(client => client.trim())
      .filter(Boolean);

    if (adminClientIds.includes(clientId) && this.config.get<string>("ADMIN_ORIGIN_REQUIRED") === "true") {
      const allowedAdminOrigins = (this.config.get<string>("CORS_ORIGINS") || "")
        .split(",")
        .map(origin => origin.trim())
        .filter(Boolean);
      const requestOrigin = req.header("origin");

      if (!requestOrigin || !allowedAdminOrigins.includes(requestOrigin)) {
        throw new ForbiddenException("Admin client origin is not allowed.");
      }
    }

    const appCheckClientIds = (this.config.get<string>("APP_CHECK_CLIENT_IDS") || "")
      .split(",")
      .map(client => client.trim())
      .filter(Boolean);

    const appCheckPlatforms = (this.config.get<string>("APP_CHECK_PLATFORMS") || "")
      .split(",")
      .map(platform => platform.trim().toLowerCase())
      .filter(Boolean);
    const requestPlatform = (req.header("x-vigorpulse-platform") || "").toLowerCase();
    const shouldVerifyAppCheck =
      this.config.get<string>("APP_CHECK_ENABLED") === "true" &&
      appCheckClientIds.includes(clientId) &&
      (!appCheckPlatforms.length || appCheckPlatforms.includes(requestPlatform));

    if (shouldVerifyAppCheck) {
      const appCheckToken = req.header("x-firebase-appcheck");

      if (!appCheckToken) {
        throw new ForbiddenException("App attestation token is required.");
      }

      try {
        await admin.appCheck().verifyToken(appCheckToken);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        this.logger.warn(`App Check verification failed for ${req.method} ${req.originalUrl}: ${message}`);
        throw new ForbiddenException("App attestation token is invalid.");
      }
    }

    return next();
  }
}
