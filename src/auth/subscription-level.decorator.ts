import { SetMetadata } from "@nestjs/common";

export const SUBSCRIPTION_LEVEL_KEY = "subscriptionLevel";

export const RequiredSubscriptionLevel = (level: number) => SetMetadata(SUBSCRIPTION_LEVEL_KEY, level);
