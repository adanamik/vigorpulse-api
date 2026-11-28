export class DashboardStats {
  totalUsers: number;
  activeUsers: number;
  newUsersThisWeek: number;
  newUsersThisMonth: number;
  userLanguageDistribution: { [key: string]: number };
  userGoalDistribution: { [key: string]: number };
  androidUsers?: number;
  iosUsers?: number;

  totalActiveSubscriptions?: number;
  totalExpiredSubscriptions?: number;
  subscriptionPlanDistribution?: { [key: string]: number };
  estimatedMonthlyRevenue?: number;

  totalWorkouts: number;
  activeWorkouts: number;
  completedWorkouts: number;
  averageWorkoutDuration: number;

  totalExercises: number;
  exerciseCategoryDistribution: { [key: string]: number };
  topExercises: { name: string; count: number }[];

  aiAnalysisCount: number;
  nutritionLogsThisWeek: number;
  nutritionLogsThisMonth: number;
  averageCaloriesPerLog: number;

  totalMeasurements: number;
  averageMeasurementsPerUser: number;
  bmiDistribution: {
    underweight: number;
    normal: number;
    overweight: number;
    obese: number;
  };

  dailyActiveUsers: number;
  weeklyActiveUsers: number;
  monthlyActiveUsers: number;

  recentUsers: {
    id: number;
    fullName: string;
    email: string;
    createdAt: string;
  }[];
  recentNutritionLogs: {
    id: number;
    userName: string;
    calories: number;
    createdAt: string;
  }[];
  recentWorkouts: {
    id: number;
    userName: string;
    duration: number;
    createdAt: string;
  }[];

  startDate?: string;
  endDate?: string;
}
