import { IsString, IsNumber, IsOptional, IsBoolean, IsObject, IsDateString, IsIn } from 'class-validator';
import { SubscriptionStatus } from '../entities/user-subscription.entity';

export class CreateSubscriptionPlanDto {
  @IsObject()
  name: Record<string, string>;

  @IsObject()
  @IsOptional()
  description?: Record<string, string>;

  @IsObject()
  @IsOptional()
  features?: Record<string, string[]>;

  @IsString()
  @IsOptional()
  appleProductId?: string;

  @IsString()
  @IsOptional()
  googleProductId?: string;

  @IsNumber()
  level: number;

  @IsNumber()
  @IsOptional()
  displayPrice?: number;

  @IsString()
  @IsOptional()
  currency?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class UpdateSubscriptionPlanDto {
  @IsObject()
  @IsOptional()
  name?: Record<string, string>;

  @IsObject()
  @IsOptional()
  description?: Record<string, string>;

  @IsObject()
  @IsOptional()
  features?: Record<string, string[]>;

  @IsString()
  @IsOptional()
  appleProductId?: string;

  @IsString()
  @IsOptional()
  googleProductId?: string;

  @IsNumber()
  @IsOptional()
  level?: number;

  @IsNumber()
  @IsOptional()
  displayPrice?: number;

  @IsString()
  @IsOptional()
  currency?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class VerifyReceiptDto {
  @IsString()
  receipt: string;
  
  @IsString()
  platform: 'ios' | 'android';
  
  @IsString()
  productId: string;
}

export class UpdateUserSubscriptionDto {
  @IsNumber()
  @IsOptional()
  planId?: number;

  @IsIn(Object.values(SubscriptionStatus))
  @IsOptional()
  status?: SubscriptionStatus;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @IsBoolean()
  @IsOptional()
  isAutoRenewing?: boolean;

  @IsString()
  @IsOptional()
  platform?: string;
}
