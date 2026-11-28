import { Injectable, Logger, OnModuleInit } from "@nestjs/common";
import * as admin from "firebase-admin";
import { ConfigService } from "@nestjs/config";
import { createPrivateKey } from "crypto";

@Injectable()
export class FirebaseService implements OnModuleInit {
    private readonly logger = new Logger(FirebaseService.name);
    private initialized = false;

    constructor(private config: ConfigService) {
    }

    onModuleInit() {
        const serviceAccount = this.getServiceAccount();
        if (!serviceAccount) {
            this.logger.warn("Firebase push disabled: service account credentials are missing or invalid");
            return;
        }

        if (admin.apps.length === 0) {
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount),
            });
        }

        this.initialized = true;
    }

    async sendPush(token: string, title: string, body: string, data: Record<string, string> = {}) {
        if (!this.initialized) return;

        try {
            await admin.messaging().send({
                token,
                notification: { title, body },
                data,
                android: { priority: "high" },
                apns: { payload: { aps: { sound: "default" } } },
            });
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            this.logger.warn(`Push notification failed: ${ message }`);
        }
    }

    private getServiceAccount(): admin.ServiceAccount | null {
        const projectId = this.config.get<string>("FIREBASE_PROJECT_ID");
        const clientEmail = this.config.get<string>("FIREBASE_CLIENT_EMAIL");
        const privateKey = this.normalizePrivateKey(this.config.get<string>("FIREBASE_PRIVATE_KEY"));

        return this.createServiceAccount(projectId, clientEmail, privateKey);
    }

    private createServiceAccount(projectId?: string, clientEmail?: string, privateKey?: string): admin.ServiceAccount | null {
        if (!projectId || !clientEmail || !privateKey) return null;

        try {
            createPrivateKey(privateKey);
        } catch {
            return null;
        }

        return {
            projectId,
            clientEmail,
            privateKey,
        };
    }

    private normalizePrivateKey(value?: string): string | undefined {
        if (!value) return undefined;
        return value
            .trim()
            .replace(/^"|"$/g, "")
            .replace(/\\n/g, "\n")
            .split("\n")
            .map(line => line.trim())
            .join("\n");
    }
}
