import { MigrationInterface, QueryRunner } from "typeorm";

interface TranslationSeed {
  key: string;
  values: {
    az: string;
    tr: string;
    en: string;
    ru: string;
  };
}

const translations: TranslationSeed[] = [
  { key: "NUTRITION.FOOD_NOTE_PLACEHOLDER", values: { az: "Yemək haqqında əlavə məlumat yazın", tr: "Yemek hakkında ek bilgi yazın", en: "Add extra food details", ru: "Добавьте детали о еде" } },
  { key: "WORKOUT.CUSTOM_PLAN", values: { az: "Öz planım", tr: "Kendi planım", en: "My plan", ru: "Мой план" } },
  { key: "WORKOUT.CUSTOM_PLAN_SUB", values: { az: "Exercise listindən gün-gün plan qur", tr: "Egzersiz listesinden gün gün plan kur", en: "Build a day-by-day plan from exercises", ru: "Соберите план по дням из упражнений" } },
  { key: "WORKOUT.CUSTOM_PLAN_UPDATED", values: { az: "Plan yeniləndi", tr: "Plan güncellendi", en: "Plan updated", ru: "План обновлен" } },
  { key: "WORKOUT.DAY_SHORT", values: { az: "{{day}}. gün", tr: "{{day}}. gün", en: "Day {{day}}", ru: "День {{day}}" } },
  { key: "WORKOUT.TODAY_PLAN", values: { az: "Günün planı", tr: "Günün planı", en: "Day plan", ru: "План дня" } },
  { key: "WORKOUT.EMPTY_CUSTOM_PLAN", values: { az: "Bu gün üçün exercise əlavə edilməyib", tr: "Bu gün için egzersiz eklenmedi", en: "No exercises added for this day", ru: "На этот день упражнения не добавлены" } },
  { key: "WORKOUT.EXERCISE_LIBRARY", values: { az: "Exercise listi", tr: "Egzersiz listesi", en: "Exercise library", ru: "Библиотека упражнений" } },
  { key: "WORKOUT.CUSTOM_SESSION", values: { az: "Plan məşqi", tr: "Plan antrenmanı", en: "Plan workout", ru: "Тренировка по плану" } },
  { key: "WORKOUT.WORKOUT_SAVED", values: { az: "Məşq saxlanıldı", tr: "Antrenman kaydedildi", en: "Workout saved", ru: "Тренировка сохранена" } },
];

export class AddNutritionWorkoutPlannerTranslations1784800002000 implements MigrationInterface {
  name = "AddNutritionWorkoutPlannerTranslations1784800002000";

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
