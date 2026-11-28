import { MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule, JwtModuleOptions } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { ServeStaticModule } from "@nestjs/serve-static";
import { ScheduleModule } from "@nestjs/schedule";
import { ThrottlerGuard, ThrottlerModule, ThrottlerModuleOptions } from "@nestjs/throttler";
import { CacheModule } from "@nestjs/cache-manager";
import { join } from "path";

import { User } from "./entities/user.entity";
import { Exercise } from "./entities/exercise.entity";
import { Measurement } from "./entities/measurement.entity";
import { Workout } from "./entities/workout.entity";
import { NutritionLog } from "./entities/nutrition-log.entity";
import { WaterLog } from "./entities/water-log.entity";
import { Language } from "./entities/language.entity";
import { Translation } from "./entities/translation.entity";
import { BodyAnalysis } from "./entities/body-analysis.entity";
import { MealPlan } from "./entities/meal-plan.entity";
import { WorkoutPlan } from "./entities/workout-plan.entity";
import { ExerciseCategory } from "./entities/exercise-category.entity";
import { Recipe } from "./entities/recipe.entity";
import { MealEntry } from "./entities/meal-entry.entity";
import { SubscriptionPlan } from "./entities/subscription-plan.entity";
import { UserSubscription } from "./entities/user-subscription.entity";
import { Feedback } from "./entities/feedback.entity";
import { SocialProfile } from "./entities/social-profile.entity";
import { Follow } from "./entities/follow.entity";
import { Post } from "./entities/post.entity";
import { Story } from "./entities/story.entity";
import { StoryHighlight } from "./entities/story-highlight.entity";
import { StoryHighlightItem } from "./entities/story-highlight-item.entity";
import { StoryView } from "./entities/story-view.entity";
import { Like } from "./entities/like.entity";
import { Comment } from "./entities/comment.entity";
import { SocialReport } from "./entities/social-report.entity";
import { SocialBlock } from "./entities/social-block.entity";
import { StepGoal } from "./entities/step-goal.entity";
import { WalkSession } from "./entities/walk-session.entity";
import { FitPlanDailyLog } from "./entities/fit-plan-daily-log.entity";

import { AuthController } from "./controllers/auth.controller";
import { ExerciseController } from "./controllers/exercise.controller";
import { WorkoutController } from "./controllers/workout.controller";
import { AiController } from "./controllers/ai.controller";
import { AdminController } from "./controllers/admin.controller";
import { UserController } from "./controllers/user.controller";
import { WaterController } from "./controllers/water.controller";
import { MeasurementController } from "./controllers/measurement.controller";
import { NutritionController } from "./controllers/nutrition.controller";
import { LanguageController } from "./controllers/language.controller";
import { TranslationController } from "./controllers/translation.controller";
import { RecipeController } from "./controllers/recipe.controller";
import { SubscriptionController } from "./controllers/subscription.controller";
import { DashboardController } from "./controllers/dashboard.controller";
import { SocialController } from "./controllers/social.controller";
import { StepController } from "./controllers/step.controller";
import { FitPlanController } from "./controllers/fit-plan.controller";

import { AuthService } from "./services/auth.service";
import { AiService } from "./services/ai.service";
import { WorkoutService } from "./services/workout.service";
import { UserService } from "./services/user.service";
import { ExerciseService } from "./services/exercise.service";
import { SeederService } from "./database/seeder.service";
import { JwtStrategy } from "./auth/jwt.strategy";
import { MeasurementService } from "./services/measurement.service";
import { PlanCronService } from "./services/plan-cron.service";
import { ExerciseSyncService } from "./services/exercise-sync.service";
import { RecipeService } from "./services/recipe.service";
import { RecipeSyncService } from "./services/recipe-sync.service";
import { RecipeCategory } from "./entities/recipe-category.entity";
import { UserNotificationSetting } from "./entities/user-notification-setting.entity";
import { NotificationController } from "./controllers/notification.controller";
import { NotificationService } from "./services/notification.service";
import { NotificationSchedulerService } from "./services/notification-scheduler.service";
import { FirebaseService } from "./services/firebase.service";
import { NutritionService } from "./services/nutrition.service";
import { UserDevice } from "./entities/user-device.entity";
import { ActiveUsersGateway } from './gateways/active-users.gateway';
import { SubscriptionService } from "./services/subscription.service";
import { ClientAccessMiddleware } from "./middleware/client-access.middleware";
import { SubscriptionGuard } from "./auth/subscription.guard";
import { DashboardService } from "./services/dashboard.service";
import { SocialService } from "./services/social.service";
import { StorageService } from "./services/storage.service";
import { StepService } from "./services/step.service";
import { FitPlanService } from "./services/fit-plan.service";


const entities = [
  User, Exercise, Measurement, Workout, NutritionLog,
  WaterLog, Language, Translation, BodyAnalysis,
  MealPlan, WorkoutPlan, ExerciseCategory,
  Recipe, MealEntry, RecipeCategory, UserNotificationSetting, UserDevice,
  SubscriptionPlan, UserSubscription, Feedback,
  SocialProfile, Follow, Post, Story, StoryHighlight, StoryHighlightItem, StoryView, Like, Comment, SocialReport, SocialBlock,
  StepGoal, WalkSession, FitPlanDailyLog,
];

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ".env" }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService): ThrottlerModuleOptions => ({
        throttlers: [
          {
            ttl: (config.get<number>("THROTTLE_TTL") || 60) * 1000,
            limit: config.get<number>("THROTTLE_LIMIT") || 10,
          },
        ],
      }),
      inject: [ConfigService],
    }),
    CacheModule.register({
      ttl: 300,
      max: 100,
    }),
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', '..', 'public'),
      serveRoot: '/',
    }),
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService): JwtModuleOptions => ({
        secret: config.get<string>("JWT_SECRET"),
        signOptions: {
          expiresIn: (config.get<string>("JWT_EXPIRE") as any) || "7d",
        },
      }),
      inject: [ConfigService],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        type: "mysql",
        host: config.get<string>("DB_HOST"),
        port: config.get<number>("DB_PORT"),
        username: config.get<string>("DB_USER"),
        password: config.get<string>("DB_PASS"),
        database: config.get<string>("DB_NAME"),
        entities,
        migrations: [join(__dirname, "database/migrations/*{.ts,.js}")],
        migrationsRun: true,
        synchronize: config.get<string>("DB_SYNC") === "true",
        charset: "utf8mb4",
      }),
      inject: [ConfigService],
    }),
    TypeOrmModule.forFeature(entities),
  ],
  controllers: [
    AuthController,
    ExerciseController,
    WorkoutController,
    AiController,
    AdminController,
    UserController,
    WaterController,
    MeasurementController,
    NutritionController,
    LanguageController,
    TranslationController,
    RecipeController,
    NotificationController,
    SubscriptionController,
    DashboardController,
    SocialController,
    StepController,
    FitPlanController,
  ],
  providers: [
    AuthService,
    AiService,
    WorkoutService,
    UserService,
    ExerciseService,
    SeederService,
    JwtStrategy,
    MeasurementService,
    PlanCronService,
    ExerciseSyncService,
    RecipeService,
    RecipeSyncService,
    NotificationService,
    NotificationSchedulerService,
    FirebaseService,
    NutritionService,
    ActiveUsersGateway,
    SubscriptionService,
    SubscriptionGuard,
    DashboardService,
    SocialService,
    StorageService,
    StepService,
    FitPlanService,
    ClientAccessMiddleware,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(ClientAccessMiddleware).forRoutes(
      AuthController,
      ExerciseController,
      WorkoutController,
      AiController,
      AdminController,
      UserController,
      WaterController,
      MeasurementController,
      NutritionController,
      LanguageController,
      TranslationController,
      RecipeController,
      NotificationController,
      SubscriptionController,
      DashboardController,
      SocialController,
      StepController,
      FitPlanController,
    );
  }
}
