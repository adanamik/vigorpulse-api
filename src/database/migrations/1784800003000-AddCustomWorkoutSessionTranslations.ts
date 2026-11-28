import { MigrationInterface, QueryRunner } from "typeorm";

const translations = [
  { key: "WORKOUT.CUSTOM_SESSION", values: { az: "Plan məşqi", tr: "Plan antrenmanı", en: "Plan workout", ru: "Тренировка по плану" } },
  { key: "WORKOUT.WORKOUT_SAVED", values: { az: "Məşq saxlanıldı", tr: "Antrenman kaydedildi", en: "Workout saved", ru: "Тренировка сохранена" } },
];

export class AddCustomWorkoutSessionTranslations1784800003000 implements MigrationInterface {
  name = "AddCustomWorkoutSessionTranslations1784800003000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const item of translations) {
      for (const [code, value] of Object.entries(item.values)) {
        await queryRunner.query(
          "INSERT INTO `translations` (`key`, `value`, `languageId`) SELECT ?, ?, `id` FROM `languages` WHERE `code` = ? ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)",
          [item.key, value, code],
        );
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const item of translations) {
      await queryRunner.query("DELETE FROM `translations` WHERE `key` = ?", [item.key]);
    }
  }
}
