import { Body, Controller, HttpCode, HttpStatus, Ip, Post, Req, UnauthorizedException, UseGuards } from "@nestjs/common";
import { AuthService } from "../services/auth.service";
import { AppleLoginDto, GoogleLoginDto, LoginDto, OnboardingDto, OnboardingPreviewDto, RegisterDto } from "../dtos/auth.dto";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RequestWithUser } from "../auth/interfaces/request-with-user.interface";
import { Throttle } from "@nestjs/throttler";
import * as geoip from "geoip-lite";

@Controller("auth")
export class AuthController {
    constructor(private authService: AuthService) {
    }

    @Post("register")
    @Throttle({ default: { limit: 5, ttl: 15 * 60 * 1000, blockDuration: 30 * 60 * 1000 } })
    async register(@Body() dto: RegisterDto, @Ip() clientIP: string) {
        const responseCountry = geoip.lookup(clientIP);
        const country = responseCountry?.country || "US";
        return this.authService.register(dto, country);
    }

    @Post("login")
    @Throttle({ default: { limit: 10, ttl: 15 * 60 * 1000, blockDuration: 30 * 60 * 1000 } })
    async login(@Body() dto: LoginDto, @Ip() clientIP: string) {
        const responseCountry = geoip.lookup(clientIP);
        const country = responseCountry?.country || "US";
        return this.authService.login(dto, country);
    }

    @Post("admin/login")
    @Throttle({ default: { limit: 5, ttl: 15 * 60 * 1000, blockDuration: 30 * 60 * 1000 } })
    async adminLogin(@Body() dto: LoginDto, @Ip() clientIP: string) {
        const responseCountry = geoip.lookup(clientIP);
        const country = responseCountry?.country || "US";
        const result = await this.authService.login(dto, country);
        if (result.user.role !== "admin") {
            throw new UnauthorizedException("Admin access required");
        }
        return result;
    }

    @Post("google")
    @Throttle({ default: { limit: 20, ttl: 15 * 60 * 1000, blockDuration: 15 * 60 * 1000 } })
    async googleLogin(@Body() dto: GoogleLoginDto, @Ip() clientIP: string) {
        const responseCountry = geoip.lookup(clientIP);
        const country = responseCountry?.country || "US";
        return this.authService.validateGoogleLogin(dto, country);
    }

    @Post("apple")
    @Throttle({ default: { limit: 20, ttl: 15 * 60 * 1000, blockDuration: 15 * 60 * 1000 } })
    async appleLogin(@Body() dto: AppleLoginDto, @Ip() clientIP: string) {
        const responseCountry = geoip.lookup(clientIP);
        const country = responseCountry?.country || "US";
        return this.authService.validateAppleLogin(dto, country);
    }

    @Post("onboarding")
    @UseGuards(JwtAuthGuard)
    async onboarding(@Req() req: RequestWithUser, @Body() dto: OnboardingDto) {
        return this.authService.onboarding(req.user.userId, dto);
    }

    @Post("onboarding-preview")
    @Throttle({ default: { limit: 5, ttl: 60 * 60 * 1000, blockDuration: 60 * 60 * 1000 } })
    async onboardingPreview(@Body() dto: OnboardingPreviewDto) {
        return this.authService.onboardingPreview(dto);
    }

    @Post("logout")
    @HttpCode(HttpStatus.OK)
    async logout() {
        return { success: true };
    }
}
