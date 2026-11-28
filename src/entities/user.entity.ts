import { Column, CreateDateColumn, Entity, OneToMany, OneToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { Measurement } from "./measurement.entity";
import { Workout } from "./workout.entity";
import { WaterLog } from "./water-log.entity";
import { NutritionLog } from "./nutrition-log.entity";
import { BodyAnalysis } from "./body-analysis.entity";
import { MealPlan } from "./meal-plan.entity";
import { WorkoutPlan } from "./workout-plan.entity";
import { UserNotificationSetting } from "./user-notification-setting.entity";
import { UserDevice } from "./user-device.entity";
import { UserSubscription } from "./user-subscription.entity";
import { Feedback } from "./feedback.entity";
import { SocialProfile } from "./social-profile.entity";
import { Follow } from "./follow.entity";
import { Post } from "./post.entity";
import { Story } from "./story.entity";
import { StoryHighlight } from "./story-highlight.entity";
import { StoryView } from "./story-view.entity";
import { Like } from "./like.entity";
import { Comment } from "./comment.entity";

export enum UserGoal {
  WEIGHT_LOSS = "WEIGHT_LOSS",
  MUSCLE_BUILDING = "MUSCLE_BUILDING",
  HEALTHY_LIVING = "HEALTHY_LIVING"
}

export enum ActivityLevel {
  SEDENTARY = "SEDENTARY",
  LIGHT = "LIGHT",
  MODERATE = "MODERATE",
  ACTIVE = "ACTIVE",
  VERY_ACTIVE = "VERY_ACTIVE"
}

export enum Gender {
  MALE = "MALE",
  FEMALE = "FEMALE",
  OTHER = "OTHER"
}

@Entity("users")
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  email: string;

  @Column()
  fullName: string;

  @Column({ nullable: true })
  firstName: string;

  @Column({ nullable: true })
  lastName: string;

  @Column({ type: "text", nullable: true })
  avatarUrl: string;

  @Column({ nullable: true, select: false })
  password?: string;

  @Column({ default: "az" })
  language: string;

  @Column({ type: "enum", enum: UserGoal, default: UserGoal.HEALTHY_LIVING })
  goal: UserGoal;

  @Column({ type: "enum", enum: Gender, nullable: true })
  gender: Gender;

  @Column({ type: "enum", enum: ActivityLevel, default: ActivityLevel.MODERATE })
  activityLevel: ActivityLevel;

  @Column({ type: "float", nullable: true })
  height: number;

  @Column({ type: "float", nullable: true })
  targetWeight: number;

  @Column({ type: "date", nullable: true })
  targetDate: Date;

  @Column({ type: "date", nullable: true })
  birthDate: Date;

  @Column({ nullable: true })
  diet: string;

  @Column({ nullable: true })
  motivation: string;

  @Column({ type: "float", default: 0.5 })
  pace: number;

  @Column({ default: false })
  hasCoach: boolean;

  @Column({ nullable: true })
  exerciseFreq: string;

  @Column({ default: false })
  lifeTimeFree: boolean;

  @Column({ default: false })
  isOnboardingCompleted: boolean;

  @Column({ default: "onboarding" })
  onboardingStep: "onboarding" | "meal" | "workout" | "completed";

  @Column({ type: "int", nullable: true })
  dailyWaterTarget: number | null;

  @Column({ type: "int", default: 2000 })
  dailyCalorieTarget: number;

  @Column({ type: "int", default: 8000 })
  dailyStepTarget: number;

  @Column({ type: "int", default: 150 })
  dailyProteinTarget: number;

  @Column({ type: "int", default: 250 })
  dailyCarbsTarget: number;

  @Column({ type: "int", default: 70 })
  dailyFatTarget: number;

  @Column({ type: "json", nullable: true })
  smartAdviceCache: Record<string, any>;

  @Column({ nullable: true })
  providerId: string;

  @Column({ nullable: true })
  authProvider: string;

  @Column({ default: "user" })
  role: "user" | "admin";

  @Column({ nullable: true })
  country: string;

  @Column({ nullable: true })
  os: string;

  @OneToMany(() => Measurement, (m) => m.user)
  measurements: Measurement[];

  @OneToMany(() => Workout, (w) => w.user)
  workouts: Workout[];

  @OneToMany(() => WaterLog, (wl) => wl.user)
  waterLogs: WaterLog[];

  @OneToMany(() => NutritionLog, (nl) => nl.user)
  nutritionLogs: NutritionLog[];

  @OneToMany(() => BodyAnalysis, (ba) => ba.user)
  bodyAnalyses: BodyAnalysis[];

  @OneToMany(() => MealPlan, (mp) => mp.user)
  mealPlans: MealPlan[];

  @OneToMany(() => WorkoutPlan, (wp) => wp.user)
  workoutPlans: WorkoutPlan[];

  @OneToOne(() => UserNotificationSetting, (setting) => setting.user)
  notificationSetting: UserNotificationSetting;

  @OneToOne(() => UserDevice, (device) => device.user)
  device: UserDevice;
  
  @OneToOne(() => UserSubscription, (sub) => sub.user)
  subscription: UserSubscription;

  @OneToMany(() => Feedback, (feedback) => feedback.user)
  feedbacks: Feedback[];

  @OneToOne(() => SocialProfile, profile => profile.user)
  socialProfile: SocialProfile;

  @OneToMany(() => Follow, follow => follow.follower)
  following: Follow[];

  @OneToMany(() => Follow, follow => follow.following)
  followers: Follow[];

  @OneToMany(() => Post, post => post.user)
  posts: Post[];

  @OneToMany(() => Story, story => story.user)
  stories: Story[];

  @OneToMany(() => StoryHighlight, highlight => highlight.user)
  storyHighlights: StoryHighlight[];

  @OneToMany(() => StoryView, view => view.user)
  storyViews: StoryView[];

  @OneToMany(() => Like, like => like.user)
  likes: Like[];

  @OneToMany(() => Comment, comment => comment.user)
  comments: Comment[];

  @CreateDateColumn({ type: "timestamp" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamp", nullable: true })
  updatedAt: Date;

  @Column({ type: "timestamp", nullable: true })
  lastLoginAt: Date;
}
