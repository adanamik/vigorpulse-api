import { Injectable, BadRequestException, NotImplementedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SubscriptionPlan } from '../entities/subscription-plan.entity';
import { UserSubscription, SubscriptionStatus } from '../entities/user-subscription.entity';
import { User } from '../entities/user.entity';
import { CreateSubscriptionPlanDto, UpdateSubscriptionPlanDto, UpdateUserSubscriptionDto, VerifyReceiptDto } from '../dtos/subscription.dto';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { JWT } from 'google-auth-library';
import * as fs from 'fs';

interface ReceiptValidationResult {
  isValid: boolean;
  message?: string;
  transactionId?: string;
  originalTransactionId?: string;
  startDate?: Date;
  endDate?: Date;
  isAutoRenewing?: boolean;
}

interface GooglePlayServiceAccount {
  client_email: string;
  private_key: string;
}

interface GooglePlaySubscriptionPurchase {
  startTimeMillis?: string;
  expiryTimeMillis?: string;
  autoRenewing?: boolean;
  orderId?: string;
  linkedPurchaseToken?: string;
  purchaseState?: number;
  paymentState?: number;
}

@Injectable()
export class SubscriptionService {
  private readonly appleProdUrl = 'https://buy.itunes.apple.com/verifyReceipt';
  private readonly appleSandboxUrl = 'https://sandbox.itunes.apple.com/verifyReceipt';

  constructor(
    @InjectRepository(SubscriptionPlan)
    private readonly planRepository: Repository<SubscriptionPlan>,
    @InjectRepository(UserSubscription)
    private readonly userSubRepository: Repository<UserSubscription>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly configService: ConfigService,
  ) {}

  async getAllPlans(): Promise<SubscriptionPlan[]> {
    return this.planRepository.find({ order: { level: 'ASC' } });
  }

  async getActivePlans(): Promise<SubscriptionPlan[]> {
    return this.planRepository.find({ where: { isActive: true }, order: { level: 'ASC' } });
  }

  async createPlan(dto: CreateSubscriptionPlanDto): Promise<SubscriptionPlan> {
    const plan = this.planRepository.create(dto);
    return this.planRepository.save(plan);
  }

  async updatePlan(id: number, dto: UpdateSubscriptionPlanDto): Promise<SubscriptionPlan> {
    await this.planRepository.update(id, dto);
    return this.planRepository.findOneByOrFail({ id });
  }

  async deletePlan(id: number): Promise<{ deleted: boolean; deactivated: boolean }> {
    const linkedSubscriptions = await this.userSubRepository.count({ where: { plan: { id } } });
    if (linkedSubscriptions > 0) {
      await this.planRepository.update(id, { isActive: false });
      return { deleted: false, deactivated: true };
    }

    await this.planRepository.delete(id);
    return { deleted: true, deactivated: false };
  }

  async getUserSubscription(userId: number): Promise<UserSubscription | null> {
    const subscription = await this.userSubRepository.findOne({
      where: { user: { id: userId } },
      relations: ['plan'],
    });
    return this.normalizeExpiredSubscription(subscription);
  }

  async hasAccess(userId: number, requiredLevel: number): Promise<boolean> {
    if (requiredLevel <= 0) return true;

    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) return false;
    if (user.lifeTimeFree) return true;
    if (this.isTrialActive(user.createdAt)) return true;

    const subscription = await this.getUserSubscription(userId);
    if (!subscription?.plan) return false;
    if (subscription.status !== SubscriptionStatus.ACTIVE) return false;
    if (!this.isSubscriptionDateActive(subscription.endDate)) return false;

    return subscription.plan.level >= requiredLevel;
  }

  async verifyReceipt(userId: number, dto: VerifyReceiptDto): Promise<UserSubscription> {
    const { receipt, platform, productId } = dto;
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new BadRequestException('USER.NOT_FOUND');
    }

    const validationResult = await this.validateReceiptWithStore(receipt, platform, productId);
    if (!validationResult.isValid) {
      throw new BadRequestException(`Receipt validation failed: ${validationResult.message}`);
    }

    const plan = await this.planRepository.findOne({
      where: platform === 'ios' ? { appleProductId: productId } : { googleProductId: productId },
    });

    if (!plan) {
      throw new BadRequestException('Subscription plan not found for the given product ID.');
    }

    let subscription = await this.getUserSubscription(user.id);

    const startDate = validationResult.startDate || new Date();
    const endDate = validationResult.endDate || new Date(new Date().setMonth(new Date().getMonth() + 1));

    if (subscription) {
      if (subscription.transactionId === validationResult.transactionId) {
        return subscription;
      }
      
      subscription.plan = plan;
      subscription.status = SubscriptionStatus.ACTIVE;
      subscription.startDate = startDate;
      subscription.endDate = endDate;
      subscription.transactionId = validationResult.transactionId;
      subscription.originalTransactionId = validationResult.originalTransactionId || subscription.originalTransactionId;
      subscription.isAutoRenewing = validationResult.isAutoRenewing;
      subscription.platform = platform;
    } else {
      subscription = this.userSubRepository.create({
        user,
        plan,
        status: SubscriptionStatus.ACTIVE,
        startDate,
        endDate,
        transactionId: validationResult.transactionId,
        originalTransactionId: validationResult.originalTransactionId,
        isAutoRenewing: validationResult.isAutoRenewing,
        platform,
      });
    }

    return this.userSubRepository.save(subscription);
  }

  async updateUserSubscription(userId: number, dto: UpdateUserSubscriptionDto): Promise<UserSubscription> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new BadRequestException('USER.NOT_FOUND');
    }

    let subscription = await this.userSubRepository.findOne({
      where: { user: { id: userId } },
      relations: ['plan'],
    });
    const plan = dto.planId ? await this.planRepository.findOne({ where: { id: dto.planId } }) : subscription?.plan;

    if (!plan) {
      throw new BadRequestException('SUBSCRIPTION.PLAN_REQUIRED');
    }

    if (!subscription) {
      subscription = this.userSubRepository.create({
        user,
        plan,
        status: dto.status || SubscriptionStatus.ACTIVE,
        startDate: new Date(),
        endDate: dto.endDate ? new Date(dto.endDate) : null,
        isAutoRenewing: dto.isAutoRenewing || false,
        platform: dto.platform || 'admin',
      });
    } else {
      subscription.plan = plan;
      subscription.status = dto.status || subscription.status;
      subscription.endDate = dto.endDate ? new Date(dto.endDate) : subscription.endDate;
      subscription.isAutoRenewing = dto.isAutoRenewing ?? subscription.isAutoRenewing;
      subscription.platform = dto.platform || subscription.platform;
    }

    return this.userSubRepository.save(subscription);
  }

  async cancelUserSubscription(userId: number): Promise<UserSubscription> {
    const subscription = await this.userSubRepository.findOne({
      where: { user: { id: userId } },
      relations: ['plan'],
    });

    if (!subscription) {
      throw new BadRequestException('SUBSCRIPTION.NOT_FOUND');
    }

    subscription.status = SubscriptionStatus.CANCELED;
    subscription.isAutoRenewing = false;
    return this.userSubRepository.save(subscription);
  }

  private async validateReceiptWithStore(receipt: string, platform: 'ios' | 'android', productId: string): Promise<ReceiptValidationResult> {
    if (platform === 'ios') {
      const secret = this.configService.get<string>('APPLE_SHARED_SECRET');
      if (!secret) {
        throw new NotImplementedException('Apple shared secret is not configured.');
      }
      try {
        const payload = {
            'receipt-data': receipt,
            password: secret,
            'exclude-old-transactions': true,
        };
        
        const response = await axios.post(this.appleProdUrl, payload);

        let data = response.data;
        if (data.status === 21007) {
          const sandboxResponse = await axios.post(this.appleSandboxUrl, payload);
          data = sandboxResponse.data;
        }

        if (data.status !== 0) {
          return { isValid: false, message: `Apple validation failed with status ${data.status}` };
        }

        const latestReceipt = data.latest_receipt_info[0];
        return {
          isValid: true,
          transactionId: latestReceipt.transaction_id,
          originalTransactionId: latestReceipt.original_transaction_id,
          startDate: new Date(parseInt(latestReceipt.purchase_date_ms, 10)),
          endDate: new Date(parseInt(latestReceipt.expires_date_ms, 10)),
          isAutoRenewing: data.pending_renewal_info?.[0]?.auto_renew_status === '1',
        };
      } catch (error) {
        throw new BadRequestException('Failed to communicate with Apple servers.');
      }
    } else if (platform === 'android') {
      return this.validateAndroidReceipt(receipt, productId);
    }

    return { isValid: false, message: 'Unsupported platform.' };
  }

  private async validateAndroidReceipt(receipt: string, productId: string): Promise<ReceiptValidationResult> {
    const packageName = this.configService.get<string>('GOOGLE_PLAY_PACKAGE_NAME') || 'com.vigorpulseai';
    const client = this.createGooglePlayClient();
    const credentials = await client.authorize();
    const accessToken = credentials.access_token;

    if (!accessToken) {
      throw new NotImplementedException('GOOGLE_PLAY.ACCESS_TOKEN_MISSING');
    }

    try {
      const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(packageName)}/purchases/subscriptions/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(receipt)}`;
      const response = await axios.get<GooglePlaySubscriptionPurchase>(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      const purchase = response.data;
      const expiryTime = Number(purchase.expiryTimeMillis || 0);
      const startTime = Number(purchase.startTimeMillis || Date.now());
      const isPaymentPending = purchase.paymentState === 0;
      const isCanceledBeforeActivation = purchase.purchaseState === 1;

      if (!expiryTime || expiryTime <= Date.now() || isPaymentPending || isCanceledBeforeActivation) {
        return { isValid: false, message: 'GOOGLE_PLAY.SUBSCRIPTION_INACTIVE' };
      }

      return {
        isValid: true,
        transactionId: purchase.orderId || receipt,
        originalTransactionId: purchase.linkedPurchaseToken || purchase.orderId || receipt,
        startDate: new Date(startTime),
        endDate: new Date(expiryTime),
        isAutoRenewing: purchase.autoRenewing || false,
      };
    } catch (error) {
      throw new BadRequestException('GOOGLE_PLAY.VERIFY_FAILED');
    }
  }

  private createGooglePlayClient(): JWT {
    const credentials = this.getGooglePlayServiceAccount();
    return new JWT({
      email: credentials.client_email,
      key: credentials.private_key.replace(/\\n/g, '\n'),
      scopes: ['https://www.googleapis.com/auth/androidpublisher'],
    });
  }

  private getGooglePlayServiceAccount(): GooglePlayServiceAccount {
    const json = this.configService.get<string>('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON');
    const base64Json = this.configService.get<string>('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON_BASE64');
    const filePath = this.configService.get<string>('GOOGLE_PLAY_SERVICE_ACCOUNT_FILE');

    if (json) {
      return this.parseGooglePlayServiceAccount(json);
    }

    if (base64Json) {
      return this.parseGooglePlayServiceAccount(Buffer.from(base64Json, 'base64').toString('utf8'));
    }

    if (filePath) {
      return this.parseGooglePlayServiceAccount(fs.readFileSync(filePath, 'utf8'));
    }

    throw new NotImplementedException('GOOGLE_PLAY.SERVICE_ACCOUNT_MISSING');
  }

  private parseGooglePlayServiceAccount(value: string): GooglePlayServiceAccount {
    const parsed = JSON.parse(value) as Partial<GooglePlayServiceAccount>;
    if (!parsed.client_email || !parsed.private_key) {
      throw new NotImplementedException('GOOGLE_PLAY.SERVICE_ACCOUNT_INVALID');
    }
    return {
      client_email: parsed.client_email,
      private_key: parsed.private_key,
    };
  }

  private async normalizeExpiredSubscription(subscription: UserSubscription | null): Promise<UserSubscription | null> {
    if (!subscription) return null;
    if (subscription.status !== SubscriptionStatus.ACTIVE) return subscription;
    if (this.isSubscriptionDateActive(subscription.endDate)) return subscription;

    subscription.status = SubscriptionStatus.EXPIRED;
    return this.userSubRepository.save(subscription);
  }

  private isTrialActive(createdAt: Date): boolean {
    const trialDurationMs = 7 * 24 * 60 * 60 * 1000;
    return Date.now() - new Date(createdAt).getTime() < trialDurationMs;
  }

  private isSubscriptionDateActive(endDate: Date | null): boolean {
    if (!endDate) return false;
    return new Date(endDate).getTime() > Date.now();
  }
}
