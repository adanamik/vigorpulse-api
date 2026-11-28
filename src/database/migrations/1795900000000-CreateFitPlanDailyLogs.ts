import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateFitPlanDailyLogs1795900000000 implements MigrationInterface {
  name = "CreateFitPlanDailyLogs1795900000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`fit_plan_daily_logs\` (
        \`id\` int NOT NULL AUTO_INCREMENT,
        \`userId\` int NOT NULL,
        \`date\` date NOT NULL,
        \`completedMealIds\` json NULL,
        \`extraFoods\` json NULL,
        \`workoutSets\` json NULL,
        \`waterMl\` int NOT NULL DEFAULT 0,
        \`iso100Taken\` tinyint NOT NULL DEFAULT 0,
        \`creatineTaken\` tinyint NOT NULL DEFAULT 0,
        \`weightKg\` decimal(5,2) NULL,
        \`waistCm\` decimal(5,2) NULL,
        \`notes\` text NULL,
        \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        UNIQUE INDEX \`IDX_fit_plan_user_date\` (\`userId\`, \`date\`),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`FK_fit_plan_user\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query("DROP TABLE `fit_plan_daily_logs`");
  }
}
