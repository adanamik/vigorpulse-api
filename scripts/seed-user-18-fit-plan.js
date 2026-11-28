const mysql = require("mysql2/promise");
const dotenv = require("dotenv");

dotenv.config({ quiet: true });

const USER_ID = 18;

const meals = [
  {
    day: 1,
    totalCalories: 1542,
    totalProtein: 152,
    items: [
      ["BREAKFAST", "08:00", "TEOS 140 q + 40 q yulaf + banan", 385, 18],
      ["LUNCH", "13:30", "200 q toyuq döşü + 200 q qreçka + 130 q salat + 5 q zeytun yağı", 640, 72],
      ["SNACK1", "16:00", "250 q DrMilk kefir", 140, 8],
      ["DINNER", "19:00", "1 qutu süzülmüş sarı Sasu (91 q) + 165 q qreçka + 130 q tərəvəz + 5 q zeytun yağı", 257, 29],
      ["SNACK2", "21:00", "Dymatize ISO100, su ilə 1 ölçü qaşığı (32 q)", 120, 25],
    ],
  },
  {
    day: 2,
    totalCalories: 1536,
    totalProtein: 168,
    items: [
      ["BREAKFAST", "08:00", "4 yumurtalı yağsız omlet + 100 q tərəvəz + 40 q tam taxıllı çörək", 400, 30],
      ["LUNCH", "13:30", "200 q toyuq döşü + 150 q bulqur + 150 q salat + 5 q zeytun yağı", 580, 70],
      ["SNACK1", "16:00", "8 q badam", 46, 2],
      ["DINNER", "19:00", "180 q yağsız ağ balıq + 180 q kartof + 150 q tərəvəz + 5 q zeytun yağı", 390, 41],
      ["SNACK2", "21:00", "Dymatize ISO100, su ilə 1 ölçü qaşığı (32 q)", 120, 25],
    ],
  },
  {
    day: 3,
    totalCalories: 1531,
    totalProtein: 146,
    items: [
      ["BREAKFAST", "08:00", "180 q DrMilk 0% kəsmik + 40 q yulaf + alma", 415, 39],
      ["LUNCH", "13:30", "200 q toyuq döşü + 190 q kartof + 150 q salat + 5 q zeytun yağı", 600, 70],
      ["SNACK1", "16:00", "1 TOP Power (450 q)", 260, 15],
      ["DINNER", "19:00", "200 q mərcimək + 200 q tərəvəz + 5 q zeytun yağı", 256, 22],
    ],
  },
  {
    day: 4,
    totalCalories: 1535,
    totalProtein: 170,
    items: [
      ["BREAKFAST", "08:00", "180 q DrMilk 0% kəsmik + 65 q tam taxıllı çörək + 120 q xiyar-pomidor", 420, 40],
      ["LUNCH", "13:30", "190 q toyuq döşü + 100 q düyü + 150 q salat + 5 q zeytun yağı", 520, 67],
      ["SNACK1", "16:00", "banan", 105, 1],
      ["DINNER", "19:00", "120 q yağsız mal əti + 135 q bulqur + 150 q tərəvəz + 5 q zeytun yağı", 370, 37],
      ["SNACK2", "21:00", "Dymatize ISO100, su ilə 1 ölçü qaşığı (32 q)", 120, 25],
    ],
  },
  {
    day: 5,
    totalCalories: 1542,
    totalProtein: 171,
    items: [
      ["BREAKFAST", "08:00", "250 q DrMilk kefir + 30 q yulaf + 100 q DrMilk 0% kəsmik + banan", 440, 34],
      ["LUNCH", "13:30", "200 q toyuq döşü + 160 q qreçka + 150 q salat + 5 q zeytun yağı", 585, 72],
      ["SNACK1", "16:00", "200 q Milla ayran", 77, 4],
      ["DINNER", "19:00", "190 q yağsız ağ balıq + 150 q kartof + 150 q tərəvəz + 5 q zeytun yağı", 320, 36],
      ["SNACK2", "21:00", "Dymatize ISO100, su ilə 1 ölçü qaşığı (32 q)", 120, 25],
    ],
  },
  {
    day: 6,
    totalCalories: 1548,
    totalProtein: 146,
    items: [
      ["BREAKFAST", "08:00", "4 yumurtalı yağsız pomidorlu omlet (150 q pomidor) + 30 q tam taxıllı çörək", 420, 29],
      ["LUNCH", "13:30", "200 q toyuq döşü + 110 q bulqur + 150 q salat + 5 q zeytun yağı", 520, 68],
      ["SNACK1", "16:00", "250 q DrMilk kefir + alma + 10 q Dr. Körner qreçkalı qevrək", 300, 11],
      ["DINNER", "19:00", "110 q noxud + 200 q salat + 150 q DrMilk 0% kəsmik + 5 q zeytun yağı", 308, 38],
    ],
  },
  {
    day: 7,
    totalCalories: 1543,
    totalProtein: 155,
    items: [
      ["BREAKFAST", "08:00", "180 q DrMilk 0% kəsmik + TEOS 140 q + banan", 410, 42],
      ["LUNCH", "13:30", "200 q toyuq döşü + 165 q qreçka + 150 q salat + 5 q zeytun yağı", 590, 72],
      ["SNACK1", "16:00", "200 q DrMilk kefir + 10 q tünd şokolad + 7 q badam", 200, 10],
      ["DINNER", "19:00", "110 q yağsız mal əti + 130 q kartof + 180 q tərəvəz + 5 q zeytun yağı", 343, 31],
    ],
  },
];

const workoutDays = [
  {
    day: 1,
    title: "Sinə prioriteti",
    focus: "Sinə, kürək və biceps · 2–3 təkrar ehtiyat",
    exercises: [
      ["Barbell Bench Press", "barbell-bench-press-medium-grip", 3, "6–10", 150],
      ["Incline Machine Chest Press", "leverage-incline-chest-press", 2, "8–12", 150],
      ["Seated Machine Chest Press", "leverage-chest-press", 1, "10–12", 150],
      ["Cable Fly", "cable-crossover", 1, "12–15", 75],
      ["Chest-Supported Row", "lying-t-bar-row", 2, "8–12", 150],
      ["Lat Pulldown", "full-range-of-motion-lat-pulldown", 2, "8–12", 150],
      ["Single-Arm Cable Row", "seated-one-arm-cable-pulley-rows", 1, "10–12 hər tərəf", 90],
      ["Straight-Arm Cable Pulldown", "rope-straight-arm-pulldown", 1, "12–15", 75],
      ["Preacher Curl", "preacher-curl", 2, "8–12", 75],
      ["Standing Cable Curl", "standing-biceps-cable-curl", 1, "10–15", 75],
      ["Rope Hammer Curl", "cable-hammer-curls-rope-attachment", 1, "10–15", 75],
      ["High Cable Curl", "high-cable-curls", 1, "12–15", 75],
    ],
  },
  {
    day: 2,
    title: "Qısa ayaq günü",
    focus: "Ayaq · qısa məşq",
    exercises: [
      ["Belt Squat", "hack-squat", 3, "8–12", 150],
      ["Seated Leg Curl", "seated-leg-curl", 3, "10–15", 90],
      ["Leg Extension", "leg-extensions", 2, "12–15", 75],
      ["Machine Calf Raise", "seated-calf-raise", 2, "12–15", 75],
    ],
  },
  {
    day: 4,
    title: "Kürək prioriteti",
    focus: "Kürək, sinə və biceps · 2–3 təkrar ehtiyat",
    exercises: [
      ["Chest-Supported High Row", "leverage-high-row", 3, "8–12", 150],
      ["Neutral-Grip Lat Pulldown", "v-bar-pulldown", 2, "8–12", 150],
      ["Seated Cable Row", "seated-cable-rows", 1, "10–12", 150],
      ["Straight-Arm Cable Pulldown", "rope-straight-arm-pulldown", 1, "12–15", 75],
      ["Seated Machine Chest Press", "leverage-chest-press", 2, "8–12", 150],
      ["Incline Machine Chest Press", "leverage-incline-chest-press", 2, "8–12", 150],
      ["Pec Deck Fly", "butterfly", 1, "12–15", 75],
      ["Standing Cable Chest Press", "standing-cable-chest-press", 1, "10–15", 90],
      ["Preacher Curl", "preacher-curl", 2, "8–12", 75],
      ["Behind-the-Body Cable Curl", "standing-one-arm-cable-curl", 1, "10–15", 75],
      ["Rope Hammer Curl", "cable-hammer-curls-rope-attachment", 1, "10–15", 75],
      ["High Cable Curl", "high-cable-curls", 1, "12–15", 75],
    ],
  },
  {
    day: 5,
    title: "Çiyin + triceps",
    focus: "Çiyin və triceps · yorğunluq varsa çiyin pressini keç",
    exercises: [
      ["Machine Shoulder Press", "leverage-shoulder-press", 2, "8–12", 150],
      ["Single-Arm Cable Lateral Raise", "cable-seated-lateral-raise", 3, "12–15 hər tərəf", 75],
      ["Reverse Pec Deck", "reverse-machine-flyes", 2, "12–15", 75],
      ["Rope Triceps Pushdown", "triceps-pushdown-rope-attachment", 3, "10–15", 75],
      ["Single-Arm Cable Triceps Extension", "standing-low-pulley-one-arm-triceps-extension", 2, "10–15 hər tərəf", 75],
    ],
  },
];

function assertPlan() {
  for (const day of meals) {
    const calories = day.items.reduce((sum, item) => sum + item[3], 0);
    const protein = day.items.reduce((sum, item) => sum + item[4], 0);
    if (calories !== day.totalCalories || protein !== day.totalProtein) {
      throw new Error(`Day ${day.day} macros do not match: ${calories} kcal, ${protein} g protein`);
    }
  }
}

function getCurrentMondayInBaku() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Baku",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  const current = new Date(Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day)));
  const daysSinceMonday = (current.getUTCDay() + 6) % 7;
  current.setUTCDate(current.getUTCDate() - daysSinceMonday);
  return current.toISOString().slice(0, 10);
}

async function upsertRecipe(connection, day, item, index) {
  const [type, , title, calories, protein] = item;
  const originalName = `fit-plan-u18-d${day.day}-${type.toLowerCase()}-${index + 1}`;
  const localizedTitle = { az: title, tr: title, en: title, ru: title };
  const note = `${title}. Günlük plan cəmi: ~${day.totalCalories} kkal, ~${day.totalProtein} q protein.`;
  const instructions = { az: note, tr: note, en: note, ru: note };

  await connection.query(
    `INSERT INTO recipes
      (originalName, title, imageUrl, instructions, prepTime, calories, protein, carbs, fat, difficulty, isLocal, dietType, countries, createdAt)
     VALUES (?, ?, NULL, ?, 5, ?, ?, 0, 0, 'Beginner', 1, 'CLASSIC', 'AZ', NOW())
     ON DUPLICATE KEY UPDATE title = VALUES(title), instructions = VALUES(instructions), calories = VALUES(calories),
       protein = VALUES(protein), carbs = 0, fat = 0, dietType = 'CLASSIC'`,
    [originalName, JSON.stringify(localizedTitle), JSON.stringify(instructions), calories, protein],
  );
  const [[recipe]] = await connection.query("SELECT id FROM recipes WHERE originalName = ?", [originalName]);
  return recipe.id;
}

async function main() {
  assertPlan();
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
  });

  try {
    const [[user]] = await connection.query("SELECT id FROM users WHERE id = ?", [USER_ID]);
    if (!user) throw new Error(`User ${USER_ID} does not exist`);

    const searchKeys = [...new Set(workoutDays.flatMap((day) => day.exercises.map((exercise) => exercise[1])))];
    const placeholders = searchKeys.map(() => "?").join(", ");
    const [exerciseRows] = await connection.query(
      `SELECT id, searchKey, name, description FROM exercises WHERE searchKey IN (${placeholders})`,
      searchKeys,
    );
    const exerciseByKey = new Map(exerciseRows.map((exercise) => [exercise.searchKey, exercise]));
    const missingKeys = searchKeys.filter((key) => !exerciseByKey.has(key));
    if (missingKeys.length) throw new Error(`Missing exercises: ${missingKeys.join(", ")}`);

    await connection.beginTransaction();

    const [[existingMealPlan]] = await connection.query(
      `SELECT mp.id FROM meal_plans mp
       JOIN meal_entries me ON me.mealPlanId = mp.id
       JOIN recipes r ON r.id = me.recipeId
       WHERE mp.userId = ? AND r.originalName LIKE 'fit-plan-u18-%'
       ORDER BY mp.createdAt DESC, mp.id DESC LIMIT 1`,
      [USER_ID],
    );
    let mealPlanId = existingMealPlan?.id;
    if (mealPlanId) {
      await connection.query("DELETE FROM meal_entries WHERE mealPlanId = ?", [mealPlanId]);
      await connection.query("UPDATE meal_plans SET startDate = ?, createdAt = NOW() WHERE id = ?", [getCurrentMondayInBaku(), mealPlanId]);
    } else {
      const [mealPlanResult] = await connection.query(
        "INSERT INTO meal_plans (startDate, createdAt, userId) VALUES (?, NOW(), ?)",
        [getCurrentMondayInBaku(), USER_ID],
      );
      mealPlanId = mealPlanResult.insertId;
    }

    for (const day of meals) {
      for (let index = 0; index < day.items.length; index += 1) {
        const recipeId = await upsertRecipe(connection, day, day.items[index], index);
        const [type, time] = day.items[index];
        await connection.query(
          "INSERT INTO meal_entries (dayNumber, type, time, mealPlanId, recipeId) VALUES (?, ?, ?, ?, ?)",
          [day.day, type, time, mealPlanId, recipeId],
        );
      }
    }

    const plan = workoutDays.map((day) => ({
      day: day.day,
      type: "STRENGTH_GYM",
      title: day.title,
      focus: day.focus,
      exercises: day.exercises.map(([name, searchKey, sets, reps, restSeconds]) => {
        const exercise = exerciseByKey.get(searchKey);
        return {
          name,
          detail: exercise.description?.az || exercise.description?.en || "",
          searchKey,
          exerciseId: exercise.id,
          sets,
          reps,
          restSeconds,
        };
      }),
    }));
    const localizedPlan = { az: plan, en: plan, tr: plan, ru: plan };
    const [[existingWorkoutPlan]] = await connection.query(
      "SELECT id FROM workout_plans WHERE userId = ? AND plan LIKE '%barbell-bench-press-medium-grip%' ORDER BY createdAt DESC, id DESC LIMIT 1",
      [USER_ID],
    );
    if (existingWorkoutPlan) {
      await connection.query("UPDATE workout_plans SET plan = ?, createdAt = NOW() WHERE id = ?", [JSON.stringify(localizedPlan), existingWorkoutPlan.id]);
    } else {
      await connection.query(
        "INSERT INTO workout_plans (plan, createdAt, userId) VALUES (?, NOW(), ?)",
        [JSON.stringify(localizedPlan), USER_ID],
      );
    }

    await connection.commit();
    console.log(`User ${USER_ID}: ${meals.reduce((sum, day) => sum + day.items.length, 0)} meal entries and ${plan.length} workout days saved.`);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
