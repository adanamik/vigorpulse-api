import { Controller, Get, Post, Body, Put, Param, Delete, UseGuards, Req, SetMetadata, ParseIntPipe } from '@nestjs/common';
import { SubscriptionService } from '../services/subscription.service';
import { CreateSubscriptionPlanDto, UpdateSubscriptionPlanDto, UpdateUserSubscriptionDto, VerifyReceiptDto } from '../dtos/subscription.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Throttle } from '@nestjs/throttler';
import { RequestWithUser } from '../auth/interfaces/request-with-user.interface';

@Controller('subscriptions')
export class SubscriptionController {
  constructor(private readonly subscriptionService: SubscriptionService) {}

  @Get('plans')
  async getActivePlans() {
    return this.subscriptionService.getActivePlans();
  }

  @UseGuards(JwtAuthGuard)
  @Post('verify')
  @Throttle({ default: { limit: 10, ttl: 60 * 60 * 1000, blockDuration: 30 * 60 * 1000 } })
  async verifyReceipt(@Req() req: RequestWithUser, @Body() dto: VerifyReceiptDto) {
    return this.subscriptionService.verifyReceipt(req.user.userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('my-status')
  async getMyStatus(@Req() req: RequestWithUser) {
    return this.subscriptionService.getUserSubscription(req.user.userId);
  }

  // Admin routes
  @UseGuards(JwtAuthGuard, RolesGuard)
  @SetMetadata("roles", ["admin"])
  @Get('admin/plans')
  async getAllPlans() {
    return this.subscriptionService.getAllPlans();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @SetMetadata("roles", ["admin"])
  @Post('admin/plans')
  async createPlan(@Body() dto: CreateSubscriptionPlanDto) {
    return this.subscriptionService.createPlan(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @SetMetadata("roles", ["admin"])
  @Put('admin/plans/:id')
  async updatePlan(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateSubscriptionPlanDto) {
    return this.subscriptionService.updatePlan(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @SetMetadata("roles", ["admin"])
  @Delete('admin/plans/:id')
  async deletePlan(@Param('id', ParseIntPipe) id: number) {
    return this.subscriptionService.deletePlan(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @SetMetadata("roles", ["admin"])
  @Get('admin/users/:userId')
  async getUserSubscriptions(@Param('userId', ParseIntPipe) userId: number) {
    return this.subscriptionService.getUserSubscription(userId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @SetMetadata("roles", ["admin"])
  @Put('admin/users/:userId')
  async updateUserSubscription(@Param('userId', ParseIntPipe) userId: number, @Body() dto: UpdateUserSubscriptionDto) {
    return this.subscriptionService.updateUserSubscription(userId, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @SetMetadata("roles", ["admin"])
  @Post('admin/users/:userId/cancel')
  async cancelUserSubscription(@Param('userId', ParseIntPipe) userId: number) {
    return this.subscriptionService.cancelUserSubscription(userId);
  }
}
