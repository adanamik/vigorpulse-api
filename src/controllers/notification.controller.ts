import { Body, Controller, Get, Patch, Req, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RequestWithUser } from "../auth/interfaces/request-with-user.interface";
import { NotificationService } from "../services/notification.service";
import { UpdateNotificationDto } from "../dtos/user-settings.dto";

@Controller("notifications")
@UseGuards(JwtAuthGuard)
export class NotificationController {
    constructor(private notificationService: NotificationService) {
    }

    @Get("settings")
    async getSettings(@Req() req: RequestWithUser) {
        return this.notificationService.getSettingsByUserId(req.user.userId);
    }

    @Patch("settings")
    async updateSettings(@Req() req: RequestWithUser, @Body() dto: UpdateNotificationDto) {
        return this.notificationService.updateSettings(req.user.userId, dto);
    }

    @Patch("fcm-token")
    async updateFcmToken(@Req() req: RequestWithUser, @Body("token") token: string) {
        return this.notificationService.updateSettings(req.user.userId, { fcmToken: token });
    }
}