import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActivityLevel, User, UserGoal } from '../entities/user.entity';
import { Measurement } from '../entities/measurement.entity';
import {
  AppleLoginDto,
  GoogleLoginDto,
  LoginDto,
  OnboardingDto,
  OnboardingPreviewDto,
  RegisterDto,
} from '../dtos/auth.dto';
import * as bcrypt from 'bcrypt';
import { OAuth2Client } from 'google-auth-library';
import * as appleSignin from 'apple-signin-auth';
import { Language } from '../entities/language.entity';
import { AiService } from './ai.service';

@Injectable()
export class AuthService {
  private googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
  private readonly maintainGoalAliases = new Set<string>(['MAINTAIN']);
  private readonly muscleGoalAliases = new Set<string>([
    'WEIGHT_GAIN',
    'GOAL_MUSCLE',
  ]);

  private getGoogleAudiences(): string[] {
    return (process.env.GOOGLE_CLIENT_IDS || process.env.GOOGLE_CLIENT_ID || '')
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean);
  }

  private getAppleAudiences(): string[] {
    return (process.env.APPLE_CLIENT_IDS || process.env.APPLE_CLIENT_ID || '')
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean);
  }

  private splitFullName(fullName?: string): {
    firstName?: string;
    lastName?: string;
  } {
    if (!fullName) return {};
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return {};
    return {
      firstName: parts[0],
      lastName: parts.length > 1 ? parts.slice(1).join(' ') : undefined,
    };
  }

  private normalizeGoal(
    goal: string,
    weight: number,
    targetWeight: number,
  ): UserGoal {
    if (Object.values(UserGoal).includes(goal as UserGoal))
      return goal as UserGoal;
    if (this.maintainGoalAliases.has(goal)) return UserGoal.HEALTHY_LIVING;
    if (this.muscleGoalAliases.has(goal)) return UserGoal.MUSCLE_BUILDING;
    if (targetWeight < weight) return UserGoal.WEIGHT_LOSS;
    if (targetWeight > weight) return UserGoal.MUSCLE_BUILDING;
    return UserGoal.HEALTHY_LIVING;
  }

  private normalizeActivityLevel(
    activityLevel?: ActivityLevel,
    exerciseFreq?: string,
  ): ActivityLevel {
    if (activityLevel && Object.values(ActivityLevel).includes(activityLevel))
      return activityLevel;
    if (!exerciseFreq) return ActivityLevel.MODERATE;

    const weeklyTrainingDays = Number(exerciseFreq.replace(/\D+/g, ''));
    if (!Number.isFinite(weeklyTrainingDays)) return ActivityLevel.MODERATE;
    if (weeklyTrainingDays <= 2) return ActivityLevel.LIGHT;
    if (weeklyTrainingDays <= 5) return ActivityLevel.MODERATE;
    return ActivityLevel.ACTIVE;
  }

  private buildPreviewPayload(dto: OnboardingPreviewDto) {
    return {
      ...dto,
      goal: this.normalizeGoal(dto.goal, dto.weight, dto.targetWeight),
      activityLevel: this.normalizeActivityLevel(
        dto.activityLevel,
        dto.exerciseFreq,
      ),
    };
  }

  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Measurement) private measureRepo: Repository<Measurement>,
    @InjectRepository(Language) private langRepo: Repository<Language>,
    private jwtService: JwtService,
    private aiService: AiService,
  ) {}

  async onboarding(userId: number, dto: OnboardingDto) {
    const user = await this.userRepo.findOneOrFail({ where: { id: userId } });
    const langs = await this.langRepo.find();
    const codes = langs.map((l) => l.code);

    const bmiValue = dto.weight / (dto.height / 100) ** 2;
    const measurement = this.measureRepo.create({
      height: dto.height,
      weight: dto.weight,
      bmi: Number(bmiValue.toFixed(2)),
      user: { id: userId },
      date: new Date(),
    });
    if (dto.arm !== undefined) measurement.arm = dto.arm;
    await this.measureRepo.save(measurement);

    user.goal = dto.goal;
    user.gender = dto.gender;
    user.height = dto.height;
    user.activityLevel = dto.activityLevel;
    user.dailyWaterTarget = dto.dailyWaterTarget;
    user.dailyStepTarget = dto.dailyStepTarget;
    user.targetWeight = dto.targetWeight;
    user.targetDate = new Date(dto.targetDate);
    if (dto.diet !== undefined) user.diet = dto.diet;
    if (dto.pace !== undefined) user.pace = dto.pace;
    if (dto.exerciseFreq !== undefined) user.exerciseFreq = dto.exerciseFreq;
    if (dto.motivation !== undefined) user.motivation = dto.motivation;

    const advice = await this.aiService.getHealthSuggestionsMultiLang(
      dto,
      codes,
    );
    user.smartAdviceCache = advice;

    const currentLang =
      user.language && codes.includes(user.language) ? user.language : codes[0];
    const langAdvice = advice[currentLang] || advice[codes[0]];

    user.dailyCalorieTarget = langAdvice.dailyCalories;
    user.dailyProteinTarget = langAdvice.dailyProtein;
    user.dailyCarbsTarget = langAdvice.dailyCarbs;
    user.dailyFatTarget = langAdvice.dailyFat;
    user.onboardingStep = 'meal';

    const savedUser = await this.userRepo.save(user);
    return this.generateToken(savedUser);
  }

  async onboardingPreview(dto: OnboardingPreviewDto) {
    const langs = await this.langRepo.find();
    const codes = langs.map((language) => language.code).filter(Boolean);
    const payload = this.buildPreviewPayload(dto);
    const analysis = await this.aiService.getHealthSuggestionsMultiLang(
      payload,
      codes,
    );
    const bmi = dto.weight / (dto.height / 100) ** 2;

    return {
      ...analysis,
      bmi: Number(bmi.toFixed(2)),
    };
  }

  async register(dto: RegisterDto, country: string) {
    const existing = await this.userRepo.findOne({
      where: { email: dto.email },
    });
    if (existing) throw new ConflictException('Email already exists');
    const parsedName = this.splitFullName(dto.fullName);

    const user = this.userRepo.create({
      ...dto,
      firstName: dto.firstName || parsedName.firstName,
      lastName: dto.lastName || parsedName.lastName,
      providerId: 'local',
      authProvider: 'local',
      role: 'user',
      dailyWaterTarget: null,
      dailyStepTarget: 8000,
      lifeTimeFree: false,
      country,
      os: dto.os,
    });
    if (dto.password) user.password = await bcrypt.hash(dto.password, 10);
    return this.generateToken(await this.userRepo.save(user));
  }

  async login(dto: LoginDto, country: string) {
    const user = await this.userRepo.findOne({
      where: { email: dto.email },
      select: [
        'id',
        'email',
        'fullName',
        'password',
        'role',
        'language',
        'dailyWaterTarget',
        'dailyCalorieTarget',
        'dailyStepTarget',
        'smartAdviceCache',
        'goal',
        'lifeTimeFree',
        'gender',
        'activityLevel',
        'targetWeight',
        'targetDate',
      ],
    });
    if (!user) throw new UnauthorizedException('Invalid credentials');
    if (dto.password && user.password) {
      const isMatch = await bcrypt.compare(dto.password, user.password);
      if (!isMatch) throw new UnauthorizedException('Invalid credentials');
    }

    await this.userRepo.update(user.id, {
      language: dto.language,
      country,
      os: dto.os,
    });
    user.language = dto.language;
    user.country = country;
    if (dto.os) user.os = dto.os;

    return this.generateToken(user);
  }

  async validateGoogleLogin(dto: GoogleLoginDto, country: string) {
    try {
      const ticket = await this.googleClient.verifyIdToken({
        idToken: dto.token,
        audience: this.getGoogleAudiences(),
      });
      const payload = ticket.getPayload();
      if (!payload || !payload.email) throw new UnauthorizedException();
      return this.validateOAuthUser({
        email: payload.email,
        name: payload.name || payload.email,
        firstName: payload.given_name,
        lastName: payload.family_name,
        avatarUrl: payload.picture,
        providerId: payload.sub,
        provider: 'google',
        country,
        os: dto.os,
      });
    } catch {
      throw new UnauthorizedException('Invalid Google Token');
    }
  }

  async validateAppleLogin(dto: AppleLoginDto, country: string) {
    try {
      const { email, sub } = await appleSignin.verifyIdToken(
        dto.identityToken,
        { audience: this.getAppleAudiences() },
      );
      const parsedName = this.splitFullName(dto.fullName);
      return this.validateOAuthUser({
        email: email || `${sub}@apple.com`,
        name: dto.fullName || 'User',
        firstName: parsedName.firstName,
        lastName: parsedName.lastName,
        providerId: sub,
        provider: 'apple',
        country,
        os: dto.os,
      });
    } catch {
      throw new UnauthorizedException('Invalid Apple Token');
    }
  }

  private generateToken(user: User) {
    const payload = { email: user.email, sub: user.id, role: user.role };
    console.log({ payload });
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        language: user.language,
        firstName: user.firstName,
        lastName: user.lastName,
        avatarUrl: user.avatarUrl,
        providerId: user.providerId,
        authProvider: user.authProvider,
        dailyWaterTarget: user.dailyWaterTarget,
        dailyCalorieTarget: user.dailyCalorieTarget,
        dailyStepTarget: user.dailyStepTarget,
        smartAdviceCache: user.smartAdviceCache,
        goal: user.goal,
        lifeTimeFree: user.lifeTimeFree,
        gender: user.gender,
        activityLevel: user.activityLevel,
        targetWeight: user.targetWeight,
        targetDate: user.targetDate,
        isOnboardingCompleted: user.isOnboardingCompleted,
        onboardingStep: user.onboardingStep,
        country: user.country,
        os: user.os,
      },
    };
  }

  private async validateOAuthUser(profile: {
    email: string;
    name: string;
    firstName?: string;
    lastName?: string;
    avatarUrl?: string;
    providerId: string;
    provider: string;
    country: string;
    os?: string;
  }) {
    let user = await this.userRepo.findOne({ where: { email: profile.email } });
    const parsedName = this.splitFullName(profile.name);
    const firstName = profile.firstName || parsedName.firstName;
    const lastName = profile.lastName || parsedName.lastName;

    if (!user) {
      user = await this.userRepo.save(
        this.userRepo.create({
          email: profile.email,
          fullName: profile.name,
          firstName,
          lastName,
          avatarUrl: profile.avatarUrl,
          providerId: profile.providerId,
          authProvider: profile.provider,
          role: 'user',
          language: 'az',
          dailyWaterTarget: null,
          dailyStepTarget: 8000,
          lifeTimeFree: false,
          country: profile.country,
          os: profile.os,
        }),
      );
    } else {
      const updateData: Partial<User> = {
        country: profile.country,
        os: profile.os,
        providerId: profile.providerId,
        authProvider: profile.provider,
      };

      if (firstName && !user.firstName) updateData.firstName = firstName;
      if (lastName && !user.lastName) updateData.lastName = lastName;
      if (profile.avatarUrl) updateData.avatarUrl = profile.avatarUrl;
      if (profile.name && (!user.fullName || user.fullName === 'User'))
        updateData.fullName = profile.name;

      await this.userRepo.update(user.id, {
        ...updateData,
      });
      Object.assign(user, updateData);
    }
    return this.generateToken(user);
  }
}
