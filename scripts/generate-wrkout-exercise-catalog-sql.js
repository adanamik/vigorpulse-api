const fs = require("fs");
const path = require("path");

const sourceFile = process.argv[2] || path.join(__dirname, "..", "sql", "wrkout_source_exercises.json");
const rows = JSON.parse(fs.readFileSync(sourceFile, "utf8")).map(item => item.json || item);

const localeKeys = Object.keys({ az: true, tr: true, en: true, ru: true });

const categoryMap = {
  cardio: "CARDIO",
  stretching: "STRETCHING",
  plyometrics: "PLYOMETRICS",
  powerlifting: "POWERLIFTING",
  "olympic weightlifting": "WEIGHTLIFTING",
  strongman: "STRENGTH",
  strength: "STRENGTH",
};

const equipmentMap = {
  "body only": { az: "Bədən çəkisi", tr: "Vücut ağırlığı", en: "Bodyweight", ru: "Собственный вес" },
  machine: { az: "Trenajor", tr: "Makine", en: "Machine", ru: "Тренажер" },
  other: { az: "Digər avadanlıq", tr: "Diğer ekipman", en: "Other equipment", ru: "Другое оборудование" },
  "foam roll": { az: "Foam roller", tr: "Foam roller", en: "Foam roller", ru: "Фоам роллер" },
  kettlebells: { az: "Girya", tr: "Kettlebell", en: "Kettlebell", ru: "Гиря" },
  dumbbell: { az: "Qantel", tr: "Dambıl", en: "Dumbbell", ru: "Гантель" },
  cable: { az: "Kabel trenajoru", tr: "Kablo istasyonu", en: "Cable station", ru: "Кроссовер" },
  barbell: { az: "Ştanqa", tr: "Barbell", en: "Barbell", ru: "Штанга" },
  bands: { az: "Rezindən", tr: "Direnç bandı", en: "Resistance band", ru: "Резинка" },
  "medicine ball": { az: "Medisin topu", tr: "Sağlık topu", en: "Medicine ball", ru: "Медбол" },
  "exercise ball": { az: "Stability topu", tr: "Egzersiz topu", en: "Exercise ball", ru: "Фитбол" },
  "e-z curl bar": { az: "EZ bar", tr: "EZ bar", en: "EZ curl bar", ru: "EZ-гриф" },
};

const muscleMap = {
  abdominals: { az: "qarın və core", tr: "karın ve core", en: "abdominals", ru: "пресс" },
  hamstrings: { az: "arxa bud", tr: "arka bacak", en: "hamstrings", ru: "бицепс бедра" },
  adductors: { az: "bud içi", tr: "iç bacak", en: "adductors", ru: "приводящие мышцы" },
  quadriceps: { az: "ön bud", tr: "ön bacak", en: "quadriceps", ru: "квадрицепсы" },
  biceps: { az: "biceps", tr: "biceps", en: "biceps", ru: "бицепс" },
  shoulders: { az: "çiyin", tr: "omuz", en: "shoulders", ru: "плечи" },
  chest: { az: "sinə", tr: "göğüs", en: "chest", ru: "грудь" },
  "middle back": { az: "orta kürək", tr: "orta sırt", en: "middle back", ru: "средняя спина" },
  calves: { az: "baldır", tr: "baldır", en: "calves", ru: "икры" },
  glutes: { az: "omba", tr: "kalça", en: "glutes", ru: "ягодицы" },
  "lower back": { az: "bel", tr: "bel", en: "lower back", ru: "поясница" },
  lats: { az: "geniş kürək əzələləri", tr: "kanat", en: "lats", ru: "широчайшие" },
  triceps: { az: "triceps", tr: "triceps", en: "triceps", ru: "трицепс" },
  traps: { az: "trapez", tr: "trapez", en: "traps", ru: "трапеции" },
  forearms: { az: "ön qol", tr: "ön kol", en: "forearms", ru: "предплечья" },
  neck: { az: "boyun", tr: "boyun", en: "neck", ru: "шея" },
  abductors: { az: "bud xarici", tr: "dış bacak", en: "abductors", ru: "отводящие мышцы" },
};

const difficultyMap = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  expert: "Advanced",
};

const baseCategoryValues = {
  CARDIO: { calories: 120, duration: 20, sets: 1, reps: 1 },
  STRETCHING: { calories: 18, duration: 6, sets: 2, reps: 30 },
  PLYOMETRICS: { calories: 75, duration: 10, sets: 4, reps: 6 },
  POWERLIFTING: { calories: 90, duration: 15, sets: 5, reps: 3 },
  WEIGHTLIFTING: { calories: 85, duration: 14, sets: 5, reps: 3 },
  KETTLEBELL: { calories: 70, duration: 10, sets: 4, reps: 10 },
  CORE: { calories: 40, duration: 8, sets: 3, reps: 12 },
  STRENGTH: { calories: 60, duration: 9, sets: 3, reps: 10 },
};

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function sqlString(value) {
  return `'${String(value ?? "").replace(/\\/g, "\\\\").replace(/'/g, "''")}'`;
}

const nameTermMap = {
  "ab crunch machine": { az: "Qarın crunch trenajoru", tr: "Karın crunch makinesi", ru: "Тренажер для скручиваний" },
  "ab roller": { az: "Qarın roller", tr: "Karın roller", ru: "Ролик для пресса" },
  "air bike": { az: "Velosiped crunch", tr: "Bisiklet crunch", ru: "Велосипедные скручивания" },
  "arnold press": { az: "Arnold press", tr: "Arnold press", ru: "Жим Арнольда" },
  "barbell": { az: "Ştanqa", tr: "Barbell", ru: "Штанга" },
  "dumbbell": { az: "Qantel", tr: "Dambıl", ru: "Гантель" },
  "kettlebell": { az: "Girya", tr: "Kettlebell", ru: "Гиря" },
  "cable": { az: "Kabel", tr: "Kablo", ru: "Кроссовер" },
  "machine": { az: "Trenajor", tr: "Makine", ru: "Тренажер" },
  "smith": { az: "Smith", tr: "Smith", ru: "Смит" },
  "band": { az: "Rezindən", tr: "Direnç bandı", ru: "Резинка" },
  "bands": { az: "Rezindən", tr: "Direnç bandı", ru: "Резинка" },
  "medicine ball": { az: "Medisin topu", tr: "Sağlık topu", ru: "Медбол" },
  "exercise ball": { az: "Stability topu", tr: "Egzersiz topu", ru: "Фитбол" },
  "foam roll": { az: "Foam roller", tr: "Foam roller", ru: "Фоам роллер" },
  "bench press": { az: "Bench press", tr: "Bench press", ru: "Жим лежа" },
  "incline bench press": { az: "Maili bench press", tr: "Eğimli bench press", ru: "Жим лежа на наклонной скамье" },
  "decline bench press": { az: "Aşağı maili bench press", tr: "Ters eğimli bench press", ru: "Жим лежа с отрицательным наклоном" },
  "close grip bench press": { az: "Dar tutuş bench press", tr: "Dar tutuş bench press", ru: "Жим лежа узким хватом" },
  "wide grip bench press": { az: "Geniş tutuş bench press", tr: "Geniş tutuş bench press", ru: "Жим лежа широким хватом" },
  "shoulder press": { az: "Çiyin press", tr: "Omuz press", ru: "Жим на плечи" },
  "chest press": { az: "Sinə press", tr: "Göğüs press", ru: "Жим от груди" },
  "leg press": { az: "Ayaq press", tr: "Bacak press", ru: "Жим ногами" },
  "military press": { az: "Military press", tr: "Military press", ru: "Армейский жим" },
  "clean and press": { az: "Clean and press", tr: "Clean and press", ru: "Взятие и жим" },
  "clean and jerk": { az: "Clean and jerk", tr: "Clean and jerk", ru: "Толчок" },
  "power clean": { az: "Power clean", tr: "Power clean", ru: "Взятие на грудь" },
  "hang clean": { az: "Hang clean", tr: "Hang clean", ru: "Взятие с виса" },
  "power snatch": { az: "Power snatch", tr: "Power snatch", ru: "Рывок в стойку" },
  "hang snatch": { az: "Hang snatch", tr: "Hang snatch", ru: "Рывок с виса" },
  "split jerk": { az: "Split jerk", tr: "Split jerk", ru: "Толчок в ножницы" },
  "front squat": { az: "Ön squat", tr: "Ön squat", ru: "Фронтальный присед" },
  "back squat": { az: "Arxa squat", tr: "Arka squat", ru: "Присед со штангой на спине" },
  "hack squat": { az: "Hack squat", tr: "Hack squat", ru: "Гакк-присед" },
  "split squat": { az: "Split squat", tr: "Split squat", ru: "Сплит-присед" },
  "goblet squat": { az: "Goblet squat", tr: "Goblet squat", ru: "Гоблет-присед" },
  "box squat": { az: "Box squat", tr: "Box squat", ru: "Присед на ящик" },
  "overhead squat": { az: "Baş üzəri squat", tr: "Baş üstü squat", ru: "Присед над головой" },
  "romanian deadlift": { az: "Romanian deadlift", tr: "Romanian deadlift", ru: "Румынская тяга" },
  "stiff-legged deadlift": { az: "Düz ayaqlı deadlift", tr: "Düz bacak deadlift", ru: "Становая на прямых ногах" },
  "sumo deadlift": { az: "Sumo deadlift", tr: "Sumo deadlift", ru: "Становая сумо" },
  "deadlift": { az: "Deadlift", tr: "Deadlift", ru: "Становая тяга" },
  "rack pull": { az: "Rack pull", tr: "Rack pull", ru: "Тяга с рамы" },
  "seated row": { az: "Oturaq dartma", tr: "Oturarak row", ru: "Тяга сидя" },
  "bent over row": { az: "Əyilərək dartma", tr: "Eğilerek row", ru: "Тяга в наклоне" },
  "pendlay row": { az: "Pendlay row", tr: "Pendlay row", ru: "Тяга Пендлея" },
  "t-bar row": { az: "T-bar row", tr: "T-bar row", ru: "Тяга T-грифа" },
  "lat pulldown": { az: "Lat pulldown", tr: "Lat pulldown", ru: "Тяга верхнего блока" },
  "pull-up": { az: "Turnik dartınma", tr: "Barfiks", ru: "Подтягивание" },
  "pull up": { az: "Turnik dartınma", tr: "Barfiks", ru: "Подтягивание" },
  "chin-up": { az: "Chin-up", tr: "Chin-up", ru: "Подтягивание обратным хватом" },
  "chin up": { az: "Chin-up", tr: "Chin-up", ru: "Подтягивание обратным хватом" },
  "push-up": { az: "Push-up", tr: "Şınav", ru: "Отжимание" },
  "push up": { az: "Push-up", tr: "Şınav", ru: "Отжимание" },
  "hammer curl": { az: "Hammer curl", tr: "Hammer curl", ru: "Молотковое сгибание" },
  "preacher curl": { az: "Preacher curl", tr: "Preacher curl", ru: "Сгибание на скамье Скотта" },
  "concentration curl": { az: "Konsentrasiya curl", tr: "Konsantrasyon curl", ru: "Концентрированное сгибание" },
  "triceps extension": { az: "Triceps açma", tr: "Triceps extension", ru: "Разгибание на трицепс" },
  "triceps pushdown": { az: "Triceps aşağı itələmə", tr: "Triceps pushdown", ru: "Разгибание на блоке" },
  "skull crusher": { az: "Skull crusher", tr: "Skull crusher", ru: "Французский жим лежа" },
  "lateral raise": { az: "Yan qaldırma", tr: "Yana açış", ru: "Подъем в стороны" },
  "front raise": { az: "Ön qaldırma", tr: "Öne kaldırış", ru: "Подъем перед собой" },
  "rear delt": { az: "Arxa çiyin", tr: "Arka omuz", ru: "Задняя дельта" },
  "reverse fly": { az: "Tərs fly", tr: "Ters fly", ru: "Обратное разведение" },
  "face pull": { az: "Face pull", tr: "Face pull", ru: "Тяга к лицу" },
  "upright row": { az: "Dik dartma", tr: "Dik row", ru: "Тяга к подбородку" },
  "leg extension": { az: "Ayaq açma", tr: "Leg extension", ru: "Разгибание ног" },
  "leg curl": { az: "Ayaq bükmə", tr: "Leg curl", ru: "Сгибание ног" },
  "calf raise": { az: "Baldır qaldırma", tr: "Baldır kaldırma", ru: "Подъем на икры" },
  "hip thrust": { az: "Hip thrust", tr: "Hip thrust", ru: "Ягодичный мост со штангой" },
  "glute bridge": { az: "Glute bridge", tr: "Glute bridge", ru: "Ягодичный мост" },
  "side plank": { az: "Yan plank", tr: "Yan plank", ru: "Боковая планка" },
  "sit-up": { az: "Sit-up", tr: "Mekik", ru: "Подъем корпуса" },
  "sit up": { az: "Sit-up", tr: "Mekik", ru: "Подъем корпуса" },
  "leg raise": { az: "Ayaq qaldırma", tr: "Bacak kaldırma", ru: "Подъем ног" },
  "knee raise": { az: "Diz qaldırma", tr: "Diz kaldırma", ru: "Подъем коленей" },
  "russian twist": { az: "Russian twist", tr: "Russian twist", ru: "Русский твист" },
  "mountain climber": { az: "Mountain climber", tr: "Mountain climber", ru: "Альпинист" },
  "jump rope": { az: "İplə tullanma", tr: "İp atlama", ru: "Скакалка" },
  "running": { az: "Qaçış", tr: "Koşu", ru: "Бег" },
  "walking": { az: "Yeriş", tr: "Yürüyüş", ru: "Ходьба" },
  "stretching": { az: "Gərilmə", tr: "Esneme", ru: "Растяжка" },
  "stretch": { az: "Gərilmə", tr: "Esneme", ru: "Растяжка" },
  "row": { az: "Dartma", tr: "Row", ru: "Тяга" },
  "curl": { az: "Curl", tr: "Curl", ru: "Сгибание" },
  "dip": { az: "Dip", tr: "Dip", ru: "Отжимание на брусьях" },
  "dips": { az: "Dip", tr: "Dip", ru: "Отжимания на брусьях" },
  "shrug": { az: "Shrug", tr: "Shrug", ru: "Шраг" },
  "lunge": { az: "Lunge", tr: "Lunge", ru: "Выпад" },
  "plank": { az: "Plank", tr: "Plank", ru: "Планка" },
  "crunch": { az: "Crunch", tr: "Crunch", ru: "Скручивание" },
  "burpee": { az: "Burpee", tr: "Burpee", ru: "Берпи" },
  "hamstring": { az: "Arxa bud", tr: "Arka bacak", ru: "Бицепс бедра" },
  "quadriceps": { az: "Ön bud", tr: "Ön bacak", ru: "Квадрицепс" },
  "quad": { az: "Ön bud", tr: "Ön bacak", ru: "Квадрицепс" },
  "adductor": { az: "Bud içi", tr: "İç bacak", ru: "Приводящая мышца" },
  "abductor": { az: "Bud xarici", tr: "Dış bacak", ru: "Отводящая мышца" },
  "chest": { az: "Sinə", tr: "Göğüs", ru: "Грудь" },
  "shoulders": { az: "Çiyin", tr: "Omuz", ru: "Плечи" },
  "shoulder": { az: "Çiyin", tr: "Omuz", ru: "Плечо" },
  "lower back": { az: "Bel", tr: "Bel", ru: "Поясница" },
  "middle back": { az: "Orta kürək", tr: "Orta sırt", ru: "Средняя спина" },
  "back": { az: "Kürək", tr: "Sırt", ru: "Спина" },
  "calves": { az: "Baldır", tr: "Baldır", ru: "Икры" },
  "forearm": { az: "Ön qol", tr: "Ön kol", ru: "Предплечье" },
  "neck": { az: "Boyun", tr: "Boyun", ru: "Шея" },
  "standing": { az: "Ayaqüstü", tr: "Ayakta", ru: "Стоя" },
  "seated": { az: "Oturaq", tr: "Oturarak", ru: "Сидя" },
  "lying": { az: "Uzanaraq", tr: "Yatarak", ru: "Лежа" },
  "incline": { az: "Maili", tr: "Eğimli", ru: "Наклонный" },
  "decline": { az: "Aşağı maili", tr: "Ters eğimli", ru: "С отрицательным наклоном" },
  "single-arm": { az: "Tək qol", tr: "Tek kol", ru: "Одной рукой" },
  "single arm": { az: "Tək qol", tr: "Tek kol", ru: "Одной рукой" },
  "single-leg": { az: "Tək ayaq", tr: "Tek bacak", ru: "Одной ногой" },
  "single leg": { az: "Tək ayaq", tr: "Tek bacak", ru: "Одной ногой" },
  "alternating": { az: "Növbəli", tr: "Alternatif", ru: "Попеременный" },
  "alternate": { az: "Növbəli", tr: "Alternatif", ru: "Попеременный" },
  "reverse": { az: "Tərs", tr: "Ters", ru: "Обратный" },
  "wide": { az: "Geniş", tr: "Geniş", ru: "Широкий" },
  "close": { az: "Dar", tr: "Dar", ru: "Узкий" },
  "grip": { az: "Tutuş", tr: "Tutuş", ru: "Хват" },
  "press": { az: "Press", tr: "Press", ru: "Жим" },
  "fly": { az: "Fly", tr: "Fly", ru: "Разведение" },
  "raise": { az: "Qaldırma", tr: "Kaldırma", ru: "Подъем" },
  "extension": { az: "Açma", tr: "Extension", ru: "Разгибание" },
  "pull": { az: "Dartma", tr: "Çekiş", ru: "Тяга" },
  "push": { az: "İtələmə", tr: "İtme", ru: "Толчок" },
  "squat": { az: "Squat", tr: "Squat", ru: "Присед" },
  "clean": { az: "Clean", tr: "Clean", ru: "Взятие" },
  "snatch": { az: "Snatch", tr: "Snatch", ru: "Рывок" },
  "jerk": { az: "Jerk", tr: "Jerk", ru: "Толчок" },
  "ankle circles": { az: "Ayaq biləyi dairələri", tr: "Ayak bileği daireleri", ru: "Круги голеностопом" },
  "arm circles": { az: "Qol dairələri", tr: "Kol daireleri", ru: "Круги руками" },
  "elbow circles": { az: "Dirsək dairələri", tr: "Dirsek daireleri", ru: "Круги локтями" },
  "knee circles": { az: "Diz dairələri", tr: "Diz daireleri", ru: "Круги коленями" },
  "hip circles": { az: "Omba dairələri", tr: "Kalça daireleri", ru: "Круги тазом" },
  "atlas stones": { az: "Atlas daşları", tr: "Atlas taşları", ru: "Камни Атласа" },
  "atlas stone trainer": { az: "Atlas daşı trenajoru", tr: "Atlas taşı antrenmanı", ru: "Тренировка камня Атласа" },
  "balance board": { az: "Balans taxtası", tr: "Denge tahtası", ru: "Баланс борд" },
  "battling ropes": { az: "Battle rope", tr: "Battle rope", ru: "Боевые канаты" },
  "bear crawl sled drags": { az: "Ayı yerişi sled dartması", tr: "Bear crawl sled çekişi", ru: "Тяга саней в bear crawl" },
  "bench jump": { az: "Bench üzərinə tullanma", tr: "Bench üzerine sıçrama", ru: "Прыжок на скамью" },
  "bench sprint": { az: "Bench sprint", tr: "Bench sprint", ru: "Спринт на скамье" },
  "bicycling, stationary": { az: "Stasionar velosiped", tr: "Sabit bisiklet", ru: "Велотренажер" },
  "bicycling": { az: "Velosiped", tr: "Bisiklet", ru: "Велосипед" },
  "body-up": { az: "Body-up", tr: "Body-up", ru: "Подъем корпуса" },
  "bottoms up": { az: "Bottoms up", tr: "Bottoms up", ru: "Bottoms up" },
  "box jump": { az: "Box jump", tr: "Box jump", ru: "Прыжок на тумбу" },
  "box skip": { az: "Box skip", tr: "Box skip", ru: "Прыжок через тумбу" },
  "butt-ups": { az: "Omba qaldırma", tr: "Kalça kaldırma", ru: "Подъем таза" },
  "butt lift": { az: "Omba qaldırma", tr: "Kalça kaldırma", ru: "Подъем таза" },
  "car drivers": { az: "Sükan çevirmə", tr: "Direksiyon çevirme", ru: "Повороты диска" },
  "carioca quick step": { az: "Carioca sürətli addım", tr: "Carioca hızlı adım", ru: "Кариока быстрый шаг" },
  "child's pose": { az: "Uşaq pozası", tr: "Çocuk pozu", ru: "Поза ребенка" },
  "circus bell": { az: "Circus bell", tr: "Circus bell", ru: "Цирковая гантель" },
  "cocoons": { az: "Cocoon crunch", tr: "Cocoon crunch", ru: "Скручивания cocoon" },
  "conan's wheel": { az: "Conan wheel", tr: "Conan wheel", ru: "Колесо Конана" },
  "crucifix": { az: "Crucifix hold", tr: "Crucifix hold", ru: "Удержание crucifix" },
  "dead bug": { az: "Dead bug", tr: "Dead bug", ru: "Мертвый жук" },
  "depth jump leap": { az: "Depth jump sıçrayışı", tr: "Depth jump sıçrama", ru: "Прыжок в глубину" },
  "double leg butt kick": { az: "Cüt ayaq butt kick", tr: "Çift bacak butt kick", ru: "Захлест двумя ногами" },
  "elliptical trainer": { az: "Elliptik trenajor", tr: "Eliptik bisiklet", ru: "Эллиптический тренажер" },
  "external rotation": { az: "Xarici rotasiya", tr: "Dış rotasyon", ru: "Наружная ротация" },
  "farmer's walk": { az: "Farmer walk", tr: "Farmer walk", ru: "Прогулка фермера" },
  "fast skipping": { az: "Sürətli skipping", tr: "Hızlı skipping", ru: "Быстрые прыжки" },
  "flutter kicks": { az: "Flutter kicks", tr: "Flutter kicks", ru: "Ножницы ногами" },
  "frog hops": { az: "Qurbağa tullanışı", tr: "Kurbağa sıçrayışı", ru: "Прыжки лягушкой" },
  "good morning": { az: "Good morning", tr: "Good morning", ru: "Наклоны со штангой" },
  "groiners": { az: "Groiners", tr: "Groiners", ru: "Выпады groiners" },
  "hanging pike": { az: "Asılı pike", tr: "Asılı pike", ru: "Пайк в висе" },
  "heavy bag thrust": { az: "Boks kisəsi thrust", tr: "Boks torbası thrust", ru: "Толчок мешка" },
  "hurdle hops": { az: "Maneə tullanışı", tr: "Engel sıçrayışı", ru: "Прыжки через барьер" },
  "inchworm": { az: "Inchworm", tr: "Inchworm", ru: "Червяк" },
  "iron cross": { az: "Iron cross", tr: "Iron cross", ru: "Железный крест" },
  "jogging, treadmill": { az: "Qaçış bandında jogging", tr: "Koşu bandında jogging", ru: "Бег трусцой на дорожке" },
  "keg load": { az: "Keg qaldırma", tr: "Keg yükleme", ru: "Подъем кега" },
  "muscle up": { az: "Muscle-up", tr: "Muscle-up", ru: "Выход силой" },
  "landmine": { az: "Landmine", tr: "Landmine", ru: "Лэндмайн" },
  "lateral bound": { az: "Yan sıçrayış", tr: "Yana sıçrama", ru: "Боковой прыжок" },
  "log lift": { az: "Log lift", tr: "Log lift", ru: "Подъем бревна" },
  "monster walk": { az: "Monster walk", tr: "Monster walk", ru: "Ходьба monster" },
  "one-arm": { az: "Tək qol", tr: "Tek kol", ru: "Одной рукой" },
  "one arm": { az: "Tək qol", tr: "Tek kol", ru: "Одной рукой" },
  "overhead": { az: "Baş üzəri", tr: "Baş üstü", ru: "Над головой" },
  "pelvic tilt": { az: "Çanaq əymə", tr: "Pelvik tilt", ru: "Наклон таза" },
  "plate pinch": { az: "Disk sıxma", tr: "Plaka sıkma", ru: "Удержание дисков" },
  "plate twist": { az: "Disk twist", tr: "Plaka twist", ru: "Повороты с диском" },
  "recumbent bike": { az: "Oturaq velosiped", tr: "Yatay bisiklet", ru: "Горизонтальный велотренажер" },
  "rickshaw carry": { az: "Rickshaw carry", tr: "Rickshaw carry", ru: "Переноска rickshaw" },
  "rocket jump": { az: "Rocket jump", tr: "Rocket jump", ru: "Ракетный прыжок" },
  "rope climb": { az: "İpə dırmanma", tr: "İpe tırmanma", ru: "Лазание по канату" },
  "rope jumping": { az: "İplə tullanma", tr: "İp atlama", ru: "Прыжки со скакалкой" },
  "sandbag load": { az: "Sandbag qaldırma", tr: "Sandbag yükleme", ru: "Подъем мешка" },
  "scissor kick": { az: "Qayçı kick", tr: "Makas kick", ru: "Ножницы" },
  "scissors jump": { az: "Qayçı tullanışı", tr: "Makas sıçrayışı", ru: "Прыжок ножницы" },
  "side bridge": { az: "Yan bridge", tr: "Yan bridge", ru: "Боковой мост" },
  "skating": { az: "Skating", tr: "Skating", ru: "Конькобежный шаг" },
  "sled drag": { az: "Sled dartması", tr: "Sled çekişi", ru: "Тяга саней" },
  "sledgehammer swings": { az: "Balyoz swing", tr: "Balyoz swing", ru: "Махи кувалдой" },
  "spell caster": { az: "Spell caster", tr: "Spell caster", ru: "Повороты spell caster" },
  "ankle on the knee": { az: "Diz üzərində ayaq biləyi gərməsi", tr: "Diz üstünde ayak bileği esnetme", ru: "Растяжка голеностопа на колене" },
  "anterior tibialis-smr": { az: "Ön baldır SMR", tr: "Ön kaval SMR", ru: "SMR передней большеберцовой" },
  "around the worlds": { az: "Around the world dairəsi", tr: "Around the world dairesi", ru: "Круговые движения around the world" },
  "brachialis-smr": { az: "Brachialis SMR", tr: "Brachialis SMR", ru: "SMR брахиалиса" },
  "downward facing balance": { az: "Aşağı baxan balans", tr: "Aşağı bakan denge", ru: "Баланс в наклоне вниз" },
  "ez-bar skullcrusher": { az: "EZ bar skull crusher", tr: "EZ bar skull crusher", ru: "Французский жим EZ-грифом" },
  "elbow to knee": { az: "Dirsəkdən dizə crunch", tr: "Dirsekten dize crunch", ru: "Локоть к колену" },
  "foot-smr": { az: "Ayaq altı SMR", tr: "Ayak tabanı SMR", ru: "SMR стопы" },
  "gironda sternum chins": { az: "Gironda sternum chin-up", tr: "Gironda sternum chin-up", ru: "Подтягивание Жиронды к груди" },
  "hug a ball": { az: "Top qucaqlama", tr: "Top sarma", ru: "Обхват мяча" },
  "iliotibial tract-smr": { az: "IT band SMR", tr: "IT band SMR", ru: "SMR подвздошно-большеберцового тракта" },
  "isometric wipers": { az: "İzometrik wiper", tr: "İzometrik wiper", ru: "Изометрические дворники" },
  "knee across the body": { az: "Dizi bədənin qarşısına çəkmə", tr: "Dizi vücut çaprazına çekme", ru: "Колено через корпус" },
  "knee tuck jump": { az: "Dizləri yığaraq tullanma", tr: "Diz çekerek sıçrama", ru: "Прыжок с подтягиванием коленей" },
  "kneeling arm drill": { az: "Dizüstə qol drill", tr: "Diz üstü kol drill", ru: "Дрилл рук на коленях" },
  "kneeling hip flexor": { az: "Dizüstə hip flexor gərməsi", tr: "Diz üstü kalça fleksörü esnetme", ru: "Растяжка сгибателя бедра на колене" },
  "lateral cone hops": { az: "Yan konus tullanışları", tr: "Yana koni sıçramaları", ru: "Боковые прыжки через конусы" },
  "latissimus dorsi-smr": { az: "Lat SMR", tr: "Lat SMR", ru: "SMR широчайшей мышцы" },
  "leg lift": { az: "Ayaq qaldırma", tr: "Bacak kaldırma", ru: "Подъем ноги" },
  "linear 3-part start technique": { az: "Xətti 3 hissəli start texnikası", tr: "Lineer 3 parçalı start tekniği", ru: "Линейная стартовая техника 3 части" },
  "linear acceleration wall drill": { az: "Divarda xətti sürətlənmə drill", tr: "Duvarda lineer hızlanma drill", ru: "Дрилл линейного ускорения у стены" },
  "linear depth jump": { az: "Xətti depth jump", tr: "Lineer depth jump", ru: "Линейный прыжок в глубину" },
  "london bridges": { az: "London bridge", tr: "London bridge", ru: "Лондонский мост" },
  "looking at ceiling": { az: "Tavana baxaraq gərilmə", tr: "Tavana bakarak esneme", ru: "Растяжка с взглядом в потолок" },
  "moving claw series": { az: "Hərəkətli claw seriyası", tr: "Hareketli claw serisi", ru: "Динамическая серия claw" },
  "one half locust": { az: "Yarım locust pozası", tr: "Yarım locust pozu", ru: "Половинная поза саранчи" },
  "one handed hang": { az: "Tək əllə asılı qalma", tr: "Tek elle asılı kalma", ru: "Вис на одной руке" },
  "otis-up": { az: "Otis-up", tr: "Otis-up", ru: "Подъем Otis-up" },
  "peroneals-smr": { az: "Peroneal SMR", tr: "Peroneal SMR", ru: "SMR малоберцовых мышц" },
  "physioball hip bridge": { az: "Fitbol hip bridge", tr: "Fitbol hip bridge", ru: "Ягодичный мост на фитболе" },
  "piriformis-smr": { az: "Piriformis SMR", tr: "Piriformis SMR", ru: "SMR грушевидной мышцы" },
  "power partials": { az: "Power partials", tr: "Power partials", ru: "Частичные силовые повторения" },
  "power stairs": { az: "Power stairs", tr: "Power stairs", ru: "Силовые ступени" },
  "pyramid": { az: "Piramida", tr: "Piramit", ru: "Пирамида" },
  "quick leap": { az: "Sürətli sıçrayış", tr: "Hızlı sıçrama", ru: "Быстрый прыжок" },
  "rack delivery": { az: "Rack delivery", tr: "Rack delivery", ru: "Подача на стойку" },
  "rhomboids-smr": { az: "Romboid SMR", tr: "Romboid SMR", ru: "SMR ромбовидных мышц" },
  "side hop-sprint": { az: "Yan tullanış-sprint", tr: "Yana sıçrama-sprint", ru: "Боковой прыжок-спринт" },
  "side jackknife": { az: "Yan jackknife", tr: "Yan jackknife", ru: "Боковой складной нож" },
  "side to side chins": { az: "Yandan-yana chin-up", tr: "Yandan yana chin-up", ru: "Подтягивания из стороны в сторону" },
  "side to side box shuffle": { az: "Box üzərində yandan-yana shuffle", tr: "Box üzerinde yandan yana shuffle", ru: "Шафл на тумбе из стороны в сторону" },
  "single-cone sprint drill": { az: "Tək konus sprint drill", tr: "Tek koni sprint drill", ru: "Спринтерский дрилл с одним конусом" },
  "spider crawl": { az: "Spider crawl", tr: "Spider crawl", ru: "Паучья ходьба" },
  "split jump": { az: "Split jump", tr: "Split jump", ru: "Прыжок в выпаде" },
  "stairmaster": { az: "Stairmaster", tr: "Stairmaster", ru: "Степпер Stairmaster" },
  "star jump": { az: "Ulduz tullanışı", tr: "Yıldız sıçrayışı", ru: "Звездный прыжок" },
  "step mill": { az: "Pilləkən trenajoru", tr: "Merdiven makinesi", ru: "Лестничный тренажер" },
  "stomach vacuum": { az: "Qarın vakuumu", tr: "Karın vakumu", ru: "Вакуум живота" },
  "stride jump crossover": { az: "Crossover addım tullanışı", tr: "Crossover adım sıçrama", ru: "Прыжок crossover" },
  "superman": { az: "Superman", tr: "Superman", ru: "Супермен" },
  "suspended fallout": { az: "Asılı fallout", tr: "Askıda fallout", ru: "Fallout в петлях" },
  "the straddle": { az: "Straddle gərməsi", tr: "Straddle esnetme", ru: "Растяжка straddle" },
  "tire flip": { az: "Təkər çevirmə", tr: "Lastik çevirme", ru: "Переворот покрышки" },
  "toe touchers": { az: "Ayaq ucuna toxunma", tr: "Ayak ucuna dokunma", ru: "Касания носков" },
  "torso rotation": { az: "Gövdə rotasiyası", tr: "Gövde rotasyonu", ru: "Ротация корпуса" },
  "vertical swing": { az: "Vertikal swing", tr: "Dikey swing", ru: "Вертикальный мах" },
  "weighted ball side bend": { az: "Ağırlıqlı top ilə yan əyilmə", tr: "Ağırlıklı top ile yana eğilme", ru: "Боковой наклон с утяжеленным мячом" },
  "wind sprints": { az: "Qısa sprintlər", tr: "Kısa sprintler", ru: "Короткие спринты" },
  "windmills": { az: "Windmill", tr: "Windmill", ru: "Ветряная мельница" },
  "wrist circles": { az: "Bilək dairələri", tr: "Bilek daireleri", ru: "Круги запястьями" },
  "wrist roller": { az: "Bilək roller", tr: "Bilek roller", ru: "Ролик для запястий" },
  "wrist rotations with straight bar": { az: "Düz bar ilə bilək rotasiyası", tr: "Düz bar ile bilek rotasyonu", ru: "Ротация запястий с прямым грифом" },
  "yoke walk": { az: "Yoke walk", tr: "Yoke walk", ru: "Прогулка с коромыслом" },
};

function translateExerciseName(value, lang) {
  if (lang === "en") return value;
  let result = value.replace(/_/g, " ");
  const terms = Object.keys(nameTermMap).sort((a, b) => b.length - a.length);
  for (const term of terms) {
    const translated = nameTermMap[term][lang];
    if (!translated) continue;
    result = result.replace(new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), translated);
  }
  result = result.replace(/\s+/g, " ").trim();
  if (result.toLowerCase() === value.toLowerCase()) {
    const fallback = {
      az: `${result} hərəkəti`,
      tr: `${result} egzersizi`,
      ru: `Упражнение ${result}`,
    };
    return fallback[lang];
  }
  return result;
}

function localizeName(value) {
  return Object.fromEntries(localeKeys.map(key => [key, translateExerciseName(value, key)]));
}

function localizeEquipment(value) {
  const source = value || "other";
  return equipmentMap[source] || Object.fromEntries(localeKeys.map(key => [key, source]));
}

function localizeMuscles(values) {
  const list = Array.isArray(values) ? values : [];
  return Object.fromEntries(localeKeys.map(key => [key, list.map(item => muscleMap[item]?.[key] || item).join(", ")]));
}

function createDescription(name, primaryMuscles) {
  const muscles = localizeMuscles(primaryMuscles);
  return {
    az: `${name.az} ${muscles.az || "bədən"} fokuslu fitness hərəkətidir.`,
    tr: `${name.tr} ${muscles.tr || "vücut"} odaklı fitness egzersizidir.`,
    en: `${name.en} is a fitness exercise focused on ${muscles.en || "the body"}.`,
    ru: `${name.ru} — упражнение для ${muscles.ru || "тела"}.`,
  };
}

function createBenefit(primaryMuscles) {
  const muscles = localizeMuscles(primaryMuscles);
  return {
    az: `${muscles.az || "bədən"} üçün güc, hipertrofiya və hərəkət kontrolunu inkişaf etdirir.`,
    tr: `${muscles.tr || "vücut"} için güç, hipertrofi ve hareket kontrolünü geliştirir.`,
    en: `Builds strength, hypertrophy, and movement control for ${muscles.en || "the body"}.`,
    ru: `Развивает силу, гипертрофию и контроль движения для ${muscles.ru || "тела"}.`,
  };
}

function createInstructions(item, category) {
  const en = Array.isArray(item.instructions) && item.instructions.length > 0 ? item.instructions : [`Perform ${item.name} with controlled posture.`];
  const muscles = localizeMuscles(item.primaryMuscles);
  const equipment = localizeEquipment(item.equipment);
  const name = localizeName(item.name);
  return {
    az: [
      `${name.az} üçün başlanğıc mövqeyi qur və ${equipment.az.toLowerCase()} istifadəsini təhlükəsiz hazırla.`,
      `Hərəkəti ${muscles.az || "hədəf əzələlər"} fokusunda kontrollu temp ilə icra et.`,
      "Bədəni stabil saxla, nəfəsi ritmik ver və texnika pozularsa seti dayandır.",
      category === "STRETCHING" ? "Gərilməni ağrısız diapazonda saxla və hər iki tərəfi balanslı işlət." : "Təkrarları tam kontrol ilə tamamla və ağırlığı yalnız forma qorunursa artır.",
    ],
    tr: [
      `${name.tr} için başlangıç pozisyonunu kur ve ${equipment.tr.toLowerCase()} kullanımını güvenli hazırla.`,
      `Hareketi ${muscles.tr || "hedef kaslar"} odağında kontrollü tempo ile uygula.`,
      "Gövdeyi stabil tut, nefesi ritmik ver ve teknik bozulursa seti durdur.",
      category === "STRETCHING" ? "Esnemeyi ağrısız aralıkta tut ve iki tarafı dengeli çalıştır." : "Tekrarları tam kontrolle tamamla ve ağırlığı yalnız form korunuyorsa artır.",
    ],
    en,
    ru: [
      `Подготовь исходное положение для ${name.ru} и безопасно настрой ${equipment.ru.toLowerCase()}.`,
      `Выполняй движение в контролируемом темпе с фокусом на ${muscles.ru || "целевые мышцы"}.`,
      "Держи корпус стабильным, дыши ритмично и останови подход при потере техники.",
      category === "STRETCHING" ? "Удерживай растяжку без боли и работай симметрично на обе стороны." : "Заверши повторения под полным контролем и повышай нагрузку только при сохранении формы.",
    ],
  };
}

function resolveCategory(item) {
  const mapped = categoryMap[item.category] || "STRENGTH";
  if (item.equipment === "kettlebells" && mapped === "STRENGTH") return "KETTLEBELL";
  if ((item.primaryMuscles || []).includes("abdominals") && mapped === "STRENGTH") return "CORE";
  return mapped;
}

function valuesFor(category, difficulty) {
  const base = baseCategoryValues[category] || baseCategoryValues.STRENGTH;
  if (difficulty === "Advanced") return { ...base, calories: Math.round(base.calories * 1.15), duration: base.duration + 2 };
  if (difficulty === "Beginner") return { ...base, calories: Math.round(base.calories * 0.9) };
  return base;
}

const normalized = [];
const seen = new Set();

for (const item of rows) {
  const searchKey = slug(item.name);
  if (!item.name || seen.has(searchKey)) continue;
  seen.add(searchKey);
  const category = resolveCategory(item);
  const difficulty = difficultyMap[item.level] || "Intermediate";
  const base = valuesFor(category, difficulty);
  const primaryMuscles = Array.isArray(item.primaryMuscles) ? item.primaryMuscles : [];
  const secondaryMuscles = Array.isArray(item.secondaryMuscles) ? item.secondaryMuscles : [];
  const name = localizeName(item.name);
  normalized.push({
    category,
    searchKey,
    name,
    description: createDescription(name, primaryMuscles),
    instructions: createInstructions(item, category),
    suggestedSets: base.sets,
    suggestedReps: base.reps,
    benefit: createBenefit(primaryMuscles),
    difficulty,
    calories: base.calories,
    duration: base.duration,
    equipment: localizeEquipment(item.equipment),
    primaryMuscles: localizeMuscles(primaryMuscles),
    secondaryMuscles: localizeMuscles(secondaryMuscles),
    sourceCategory: item.category,
    sourceEquipment: item.equipment,
  });
}

const categories = [...new Set(normalized.map(item => item.category))].sort();
const sql = ["START TRANSACTION;"];

for (const category of categories) {
  sql.push(`INSERT IGNORE INTO exercise_categories (name) VALUES (${sqlString(category)});`);
}

for (const item of normalized) {
  sql.push(`INSERT INTO exercises (name, searchKey, description, instructions, imageUrl, videoUrl, suggestedSets, suggestedReps, benefit, difficulty, calories, duration, equipment, primaryMuscles, secondaryMuscles, category_id) SELECT JSON_OBJECT(${localeKeys.map(key => `${sqlString(key)}, ${sqlString(item.name[key])}`).join(", ")}), ${sqlString(item.searchKey)}, JSON_OBJECT(${localeKeys.map(key => `${sqlString(key)}, ${sqlString(item.description[key])}`).join(", ")}), JSON_OBJECT(${localeKeys.map(key => `${sqlString(key)}, JSON_ARRAY(${item.instructions[key].map(sqlString).join(", ")})`).join(", ")}), NULL, NULL, ${item.suggestedSets}, ${item.suggestedReps}, JSON_OBJECT(${localeKeys.map(key => `${sqlString(key)}, ${sqlString(item.benefit[key])}`).join(", ")}), ${sqlString(item.difficulty)}, ${item.calories}, ${item.duration}, JSON_OBJECT(${localeKeys.map(key => `${sqlString(key)}, ${sqlString(item.equipment[key])}`).join(", ")}), JSON_OBJECT(${localeKeys.map(key => `${sqlString(key)}, ${sqlString(item.primaryMuscles[key])}`).join(", ")}), JSON_OBJECT(${localeKeys.map(key => `${sqlString(key)}, ${sqlString(item.secondaryMuscles[key])}`).join(", ")}), c.id FROM exercise_categories c WHERE c.name = ${sqlString(item.category)} AND NOT EXISTS (SELECT 1 FROM exercises e WHERE e.searchKey = ${sqlString(item.searchKey)});`);
}

sql.push("COMMIT;");

const outDir = path.join(__dirname, "..", "sql");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "wrkout_exercise_catalog_seed.sql"), `${sql.join("\n")}\n`);
fs.writeFileSync(path.join(outDir, "wrkout_exercise_catalog_names.json"), `${JSON.stringify(normalized.map(item => ({ category: item.category, sourceCategory: item.sourceCategory, sourceEquipment: item.sourceEquipment, searchKey: item.searchKey, name: item.name })), null, 2)}\n`);

const existingPath = path.join(outDir, "exercise_catalog_names.json");
if (fs.existsSync(existingPath)) {
  const existing = JSON.parse(fs.readFileSync(existingPath, "utf8"));
  const existingKeys = new Set(existing.map(item => item.searchKey));
  const missing = normalized.filter(item => !existingKeys.has(item.searchKey)).map(item => ({ category: item.category, sourceCategory: item.sourceCategory, sourceEquipment: item.sourceEquipment, searchKey: item.searchKey, name: item.name.en }));
  fs.writeFileSync(path.join(outDir, "wrkout_missing_from_generated_catalog.json"), `${JSON.stringify(missing, null, 2)}\n`);
}

const distribution = normalized.reduce((acc, item) => {
  acc[item.category] = (acc[item.category] || 0) + 1;
  return acc;
}, {});

console.log(JSON.stringify({ exercises: normalized.length, categories: distribution }, null, 2));
