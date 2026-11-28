import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Request } from "express";
import { SubscriptionService } from "../services/subscription.service";
import { SUBSCRIPTION_LEVEL_KEY } from "./subscription-level.decorator";

interface SubscriptionRequest extends Request {
  user?: {
    userId: number;
    email: string;
    role: "user" | "admin";
  };
}

@Injectable()
export class SubscriptionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly subscriptionService: SubscriptionService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredLevel = this.reflector.getAllAndOverride<number>(SUBSCRIPTION_LEVEL_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredLevel) return true;

    const request = context.switchToHttp().getRequest<SubscriptionRequest>();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException("SUBSCRIPTION.ACCESS_REQUIRED");
    }

    if (user.role === "admin") return true;

    const hasAccess = await this.subscriptionService.hasAccess(user.userId, requiredLevel);
    if (!hasAccess) {
      throw new ForbiddenException("SUBSCRIPTION.ACCESS_REQUIRED");
    }

    return true;
  }
}
