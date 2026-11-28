import { MigrationInterface, QueryRunner } from "typeorm";

const translations = [
  { key: "PLAN.MARK_EATEN", values: { az: "Yedim", tr: "Yedim", en: "I ate this", ru: "Съедено" } },
  { key: "PLAN.EATEN", values: { az: "Yeyilənlərə əlavə edildi", tr: "Yenilenlere eklendi", en: "Added to eaten meals", ru: "Добавлено в съеденные блюда" } },
  { key: "PLAN.START_WORKOUT", values: { az: "Məşqə başla", tr: "Antrenmana başla", en: "Start workout", ru: "Начать тренировку" } },
];

export class AddPlanTrackingTranslations1784800004000 implements MigrationInterface {
  name = "AddPlanTrackingTranslations1784800004000";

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
