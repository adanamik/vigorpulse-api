import { MigrationInterface, QueryRunner } from "typeorm";

export class AddStepTracking1784800000000 implements MigrationInterface {
  name = "AddStepTracking1784800000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query("CREATE TABLE `step_goals` (`id` int NOT NULL AUTO_INCREMENT, `period` enum ('WEEKLY', 'MONTHLY') NOT NULL, `targetSteps` int NOT NULL, `createdAt` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), `updatedAt` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), `userId` int NULL, UNIQUE INDEX `IDX_step_goals_user_period` (`userId`, `period`), PRIMARY KEY (`id`)) ENGINE=InnoDB");
    await queryRunner.query("CREATE TABLE `walk_sessions` (`id` int NOT NULL AUTO_INCREMENT, `steps` int NOT NULL, `distanceMeters` float NOT NULL, `caloriesBurned` float NOT NULL, `durationSeconds` int NOT NULL, `route` json NOT NULL, `startedAt` timestamp NOT NULL, `endedAt` timestamp NOT NULL, `createdAt` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), `userId` int NULL, PRIMARY KEY (`id`)) ENGINE=InnoDB");
    await queryRunner.query("ALTER TABLE `step_goals` ADD CONSTRAINT `FK_step_goals_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION");
    await queryRunner.query("ALTER TABLE `walk_sessions` ADD CONSTRAINT `FK_walk_sessions_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION");
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query("ALTER TABLE `walk_sessions` DROP FOREIGN KEY `FK_walk_sessions_user`");
    await queryRunner.query("ALTER TABLE `step_goals` DROP FOREIGN KEY `FK_step_goals_user`");
    await queryRunner.query("DROP TABLE `walk_sessions`");
    await queryRunner.query("DROP INDEX `IDX_step_goals_user_period` ON `step_goals`");
    await queryRunner.query("DROP TABLE `step_goals`");
  }
}
