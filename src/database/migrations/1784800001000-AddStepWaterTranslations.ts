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
  { key: "COMMON.KM", values: { az: "km", tr: "km", en: "km", ru: "км" } },
  { key: "STEPS.TITLE", values: { az: "Addımlar", tr: "Adımlar", en: "Steps", ru: "Шаги" } },
  { key: "STEPS.TODAY", values: { az: "Bu gün", tr: "Bugün", en: "Today", ru: "Сегодня" } },
  { key: "STEPS.WEEKLY_GOAL", values: { az: "Həftəlik hədəf", tr: "Haftalık hedef", en: "Weekly goal", ru: "Цель на неделю" } },
  { key: "STEPS.MONTHLY_GOAL", values: { az: "Aylıq hədəf", tr: "Aylık hedef", en: "Monthly goal", ru: "Цель на месяц" } },
  { key: "STEPS.ROUTE", values: { az: "Marşrut", tr: "Rota", en: "Route", ru: "Маршрут" } },
  { key: "STEPS.PAID_FEATURE", values: { az: "Yürüş izləmə premium xidmətdir", tr: "Yürüyüş takibi premium hizmettir", en: "Walk tracking is a premium service", ru: "Отслеживание прогулки доступно в Premium" } },
  { key: "STEPS.NO_ROUTE", values: { az: "Yürüş başlayanda marşrut burada görünəcək", tr: "Yürüyüş başlayınca rota burada görünecek", en: "Your route appears here when the walk starts", ru: "Маршрут появится здесь после начала прогулки" } },
  { key: "STEPS.START_WALK", values: { az: "Yürüşə başla", tr: "Yürüyüşe başla", en: "Start walk", ru: "Начать прогулку" } },
  { key: "STEPS.FINISH_WALK", values: { az: "Yürüşü bitir", tr: "Yürüyüşü bitir", en: "Finish walk", ru: "Завершить прогулку" } },
  { key: "STEPS.DURATION", values: { az: "Müddət", tr: "Süre", en: "Duration", ru: "Время" } },
  { key: "STEPS.HISTORY_CHART", values: { az: "7 günlük tarixçə", tr: "7 günlük geçmiş", en: "7-day history", ru: "История за 7 дней" } },
  { key: "STEPS.WALK_HISTORY", values: { az: "Yürüş tarixçəsi", tr: "Yürüyüş geçmişi", en: "Walk history", ru: "История прогулок" } },
  { key: "STEPS.NO_WALKS", values: { az: "Hələ yürüş yoxdur", tr: "Henüz yürüyüş yok", en: "No walks yet", ru: "Прогулок пока нет" } },
  { key: "STEPS.LOCATION_REQUIRED", values: { az: "Marşrut üçün lokasiya icazəsi lazımdır", tr: "Rota için konum izni gerekiyor", en: "Location permission is required for routes", ru: "Для маршрута нужен доступ к геолокации" } },
  { key: "STEPS.WALK_SAVED", values: { az: "Yürüş saxlanıldı", tr: "Yürüyüş kaydedildi", en: "Walk saved", ru: "Прогулка сохранена" } },
  { key: "STEPS.SHARE_FAILED", values: { az: "Marşrut paylaşılmadı", tr: "Rota paylaşılamadı", en: "Route could not be shared", ru: "Не удалось поделиться маршрутом" } },
  { key: "STEPS.SHARE_MESSAGE", values: { az: "VigorPulse yürüş marşrutum", tr: "VigorPulse yürüyüş rotam", en: "My VigorPulse walking route", ru: "Мой маршрут прогулки VigorPulse" } },
  { key: "WATER.TODAY_PROGRESS", values: { az: "Bu gün hidratasiya", tr: "Bugünkü hidrasyon", en: "Today's hydration", ru: "Вода сегодня" } },
  { key: "WATER.QUICK_ADD", values: { az: "Sürətli əlavə et", tr: "Hızlı ekle", en: "Quick add", ru: "Быстро добавить" } },
  { key: "WATER.WEEKLY_HISTORY", values: { az: "Həftəlik su balansı", tr: "Haftalık su dengesi", en: "Weekly hydration", ru: "Вода за неделю" } },
  { key: "WATER.ADD_WATER", values: { az: "Su əlavə et", tr: "Su ekle", en: "Add water", ru: "Добавить воду" } },
  { key: "WATER.ADDED", values: { az: "Su əlavə olundu", tr: "Su eklendi", en: "Water added", ru: "Вода добавлена" } },
];

export class AddStepWaterTranslations1784800001000 implements MigrationInterface {
  name = "AddStepWaterTranslations1784800001000";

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
