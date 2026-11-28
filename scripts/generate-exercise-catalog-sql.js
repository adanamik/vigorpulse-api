const fs = require("fs");
const path = require("path");

const categories = [
  "STRENGTH",
  "CARDIO",
  "CORE",
  "MOBILITY",
  "STRETCHING",
  "CALISTHENICS",
  "HIIT",
  "PLYOMETRICS",
  "WEIGHTLIFTING",
  "POWERLIFTING",
  "KETTLEBELL",
  "YOGA",
  "PILATES",
  "COMBAT",
];

const translations = {
  barbell: { az: "Ştanqa", tr: "Barbell", en: "Barbell", ru: "Штанга" },
  dumbbell: { az: "Qantel", tr: "Dambıl", en: "Dumbbell", ru: "Гантель" },
  cable: { az: "Kabel", tr: "Kablo", en: "Cable", ru: "Кроссовер" },
  machine: { az: "Trenajor", tr: "Makine", en: "Machine", ru: "Тренажер" },
  smith: { az: "Smith trenajoru", tr: "Smith makinesi", en: "Smith Machine", ru: "Машина Смита" },
  band: { az: "Rezindən", tr: "Direnç bandı", en: "Resistance Band", ru: "Резинка" },
  kettlebell: { az: "Girya", tr: "Kettlebell", en: "Kettlebell", ru: "Гиря" },
  bodyweight: { az: "Bədən çəkisi", tr: "Vücut ağırlığı", en: "Bodyweight", ru: "С собственным весом" },
  bench: { az: "bench", tr: "bench", en: "Bench", ru: "скамья" },
  incline: { az: "Maili", tr: "Eğimli", en: "Incline", ru: "Наклонный" },
  decline: { az: "Aşağı maili", tr: "Ters eğimli", en: "Decline", ru: "Обратный наклон" },
  press: { az: "press", tr: "press", en: "Press", ru: "жим" },
  fly: { az: "fly", tr: "fly", en: "Fly", ru: "разведение" },
  row: { az: "dartma", tr: "row", en: "Row", ru: "тяга" },
  curl: { az: "curl", tr: "curl", en: "Curl", ru: "сгибание" },
  extension: { az: "açma", tr: "extension", en: "Extension", ru: "разгибание" },
  squat: { az: "squat", tr: "squat", en: "Squat", ru: "присед" },
  lunge: { az: "lunge", tr: "lunge", en: "Lunge", ru: "выпад" },
  deadlift: { az: "deadlift", tr: "deadlift", en: "Deadlift", ru: "становая тяга" },
  raise: { az: "qaldırma", tr: "raise", en: "Raise", ru: "подъем" },
  pull: { az: "dartma", tr: "çekiş", en: "Pull", ru: "тяга" },
  push: { az: "itələmə", tr: "itme", en: "Push", ru: "толчок" },
  plank: { az: "plank", tr: "plank", en: "Plank", ru: "планка" },
};

const muscleNames = {
  chest: { az: "sinə", tr: "göğüs", en: "chest", ru: "грудь" },
  back: { az: "bel və kürək", tr: "sırt", en: "back", ru: "спина" },
  lats: { az: "geniş kürək əzələləri", tr: "kanat", en: "lats", ru: "широчайшие" },
  shoulders: { az: "çiyin", tr: "omuz", en: "shoulders", ru: "плечи" },
  rearDelts: { az: "arxa çiyin", tr: "arka omuz", en: "rear delts", ru: "задние дельты" },
  biceps: { az: "biceps", tr: "biceps", en: "biceps", ru: "бицепс" },
  triceps: { az: "triceps", tr: "triceps", en: "triceps", ru: "трицепс" },
  forearms: { az: "ön qol", tr: "ön kol", en: "forearms", ru: "предплечья" },
  quads: { az: "ön bud", tr: "ön bacak", en: "quads", ru: "квадрицепсы" },
  hamstrings: { az: "arxa bud", tr: "arka bacak", en: "hamstrings", ru: "бицепс бедра" },
  glutes: { az: "omba", tr: "kalça", en: "glutes", ru: "ягодицы" },
  calves: { az: "baldır", tr: "baldır", en: "calves", ru: "икры" },
  core: { az: "qarın və core", tr: "karın ve core", en: "core", ru: "кор" },
  cardio: { az: "kardio sistem", tr: "kardiyo sistemi", en: "cardio system", ru: "кардио система" },
  hips: { az: "omba mobilikliyi", tr: "kalça mobilitesi", en: "hip mobility", ru: "мобильность таза" },
  fullBody: { az: "bütün bədən", tr: "tüm vücut", en: "full body", ru: "все тело" },
};

const equipmentNames = {
  Barbell: { az: "Ştanqa", tr: "Barbell", en: "Barbell", ru: "Штанга" },
  Dumbbell: { az: "Qantel", tr: "Dambıl", en: "Dumbbell", ru: "Гантель" },
  Cable: { az: "Kabel trenajoru", tr: "Kablo istasyonu", en: "Cable station", ru: "Кроссовер" },
  Machine: { az: "Trenajor", tr: "Makine", en: "Machine", ru: "Тренажер" },
  "Smith Machine": { az: "Smith trenajoru", tr: "Smith makinesi", en: "Smith Machine", ru: "Машина Смита" },
  "Resistance Band": { az: "Rezindən", tr: "Direnç bandı", en: "Resistance Band", ru: "Резинка" },
  Kettlebell: { az: "Girya", tr: "Kettlebell", en: "Kettlebell", ru: "Гиря" },
  Bodyweight: { az: "Bədən çəkisi", tr: "Vücut ağırlığı", en: "Bodyweight", ru: "Собственный вес" },
  "Medicine Ball": { az: "Medisin topu", tr: "Sağlık topu", en: "Medicine Ball", ru: "Медбол" },
  Cardio: { az: "Kardio avadanlığı", tr: "Kardiyo ekipmanı", en: "Cardio equipment", ru: "Кардио оборудование" },
  Mat: { az: "Mat", tr: "Mat", en: "Mat", ru: "Коврик" },
  "Olympic Barbell": { az: "Olimpik ştanqa", tr: "Olimpik barbell", en: "Olympic Barbell", ru: "Олимпийская штанга" },
  "Heavy Bag": { az: "Boks kisəsi", tr: "Boks torbası", en: "Heavy Bag", ru: "Боксерский мешок" },
  Landmine: { az: "Landmine aparatı", tr: "Landmine aparatı", en: "Landmine", ru: "Лэндмайн" },
  "Trap Bar": { az: "Trap bar", tr: "Trap bar", en: "Trap Bar", ru: "Трэп-гриф" },
  Sled: { az: "Sled", tr: "Sled", en: "Sled", ru: "Сани" },
  "Suspension Trainer": { az: "Asma məşq sistemi", tr: "Suspension trainer", en: "Suspension Trainer", ru: "Петли TRX" },
  "Stability Ball": { az: "Stability topu", tr: "Stability topu", en: "Stability Ball", ru: "Фитбол" },
  "Bosu Ball": { az: "Bosu topu", tr: "Bosu topu", en: "Bosu Ball", ru: "Bosu" },
};

const seeds = [];
const seen = new Set();

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function titleCase(value) {
  return value.replace(/\b\w/g, letter => letter.toUpperCase());
}

function sqlString(value) {
  return `'${String(value).replace(/\\/g, "\\\\").replace(/'/g, "''")}'`;
}

function text(field, fallback) {
  if (typeof field === "string") return { az: fallback || field, tr: fallback || field, en: field, ru: fallback || field };
  return field;
}

function translateName(enName) {
  const tokens = enName.split(" ");
  return ["az", "tr", "en", "ru"].reduce((acc, lang) => {
    if (lang === "en") {
      acc[lang] = enName;
      return acc;
    }
    acc[lang] = tokens.map(token => {
      const lower = token.toLowerCase();
      return translations[lower]?.[lang] || token;
    }).join(" ");
    return acc;
  }, {});
}

function muscleText(keys) {
  return ["az", "tr", "en", "ru"].reduce((acc, lang) => {
    acc[lang] = keys.map(key => muscleNames[key]?.[lang] || key).join(", ");
    return acc;
  }, {});
}

function benefit(primary) {
  return {
    az: `${muscleText(primary).az} üçün güc, hipertrofiya və hərəkət kontrolunu inkişaf etdirir.`,
    tr: `${muscleText(primary).tr} için güç, hipertrofi ve hareket kontrolünü geliştirir.`,
    en: `Builds strength, hypertrophy, and movement control for ${muscleText(primary).en}.`,
    ru: `Развивает силу, гипертрофию и контроль движения для ${muscleText(primary).ru}.`,
  };
}

function description(name, primary) {
  return {
    az: `${name.az} ${muscleText(primary).az} fokuslu fitness hərəkətidir.`,
    tr: `${name.tr} ${muscleText(primary).tr} odaklı fitness egzersizidir.`,
    en: `${name.en} is a fitness exercise focused on ${muscleText(primary).en}.`,
    ru: `${name.ru} — упражнение для ${muscleText(primary).ru}.`,
  };
}

function addExercise(entry) {
  const searchKey = slug(entry.name);
  if (seen.has(searchKey)) return;
  seen.add(searchKey);
  const name = translateName(entry.name);
  seeds.push({
    category: entry.category,
    searchKey,
    name,
    description: description(name, entry.primary),
    instructions: [
      `Set up for ${entry.name} with controlled posture.`,
      "Perform each repetition with a stable tempo and full control.",
      "Stop the set if technique breaks down.",
    ],
    imageUrl: null,
    videoUrl: null,
    suggestedSets: entry.sets,
    suggestedReps: entry.reps,
    benefit: benefit(entry.primary),
    difficulty: entry.difficulty,
    calories: entry.calories,
    duration: entry.duration,
    equipment: equipmentNames[entry.equipment] || text(entry.equipment),
    primaryMuscles: muscleText(entry.primary),
    secondaryMuscles: muscleText(entry.secondary || []),
  });
}

function addMany(category, equipment, movements, primary, secondary, sets, reps, difficulty, calories, duration) {
  for (const movement of movements) {
    addExercise({ category, equipment, name: `${equipment} ${movement}`, primary, secondary, sets, reps, difficulty, calories, duration });
  }
}

const pressAngles = ["Flat Bench Press", "Incline Bench Press", "Decline Bench Press", "Close Grip Bench Press", "Wide Grip Bench Press", "Floor Press", "Paused Bench Press", "Tempo Bench Press", "Spoto Press", "Pin Press"];
addMany("STRENGTH", "Barbell", pressAngles, ["chest"], ["triceps", "shoulders"], 4, 8, "Intermediate", 85, 12);
addMany("STRENGTH", "Dumbbell", ["Flat Press", "Incline Press", "Decline Press", "Neutral Grip Press", "Squeeze Press", "Alternating Press", "Single Arm Press", "Floor Press"], ["chest"], ["triceps", "shoulders"], 3, 10, "Intermediate", 70, 10);
addMany("STRENGTH", "Cable", ["Chest Press", "Standing Chest Press", "Low Fly", "High Fly", "Mid Fly", "Single Arm Fly", "Incline Fly", "Decline Fly", "Crossover", "Press Around"], ["chest"], ["shoulders"], 3, 12, "Beginner", 55, 8);
addMany("STRENGTH", "Machine", ["Chest Press", "Incline Chest Press", "Decline Chest Press", "Pec Deck Fly", "Seated Fly", "Iso Lateral Press", "Wide Chest Press"], ["chest"], ["triceps", "shoulders"], 3, 12, "Beginner", 60, 8);
addMany("STRENGTH", "Smith Machine", ["Bench Press", "Incline Bench Press", "Decline Bench Press", "Close Grip Bench Press", "Guillotine Press"], ["chest"], ["triceps", "shoulders"], 4, 8, "Intermediate", 75, 11);
["Push Up", "Incline Push Up", "Decline Push Up", "Diamond Push Up", "Wide Push Up", "Archer Push Up", "Explosive Push Up", "Deficit Push Up", "Ring Push Up", "Pseudo Planche Push Up", "Hindu Push Up", "Sphinx Push Up", "Plyometric Push Up", "One Arm Push Up Progression"].forEach(name => addExercise({ category: "CALISTHENICS", equipment: "Bodyweight", name, primary: ["chest"], secondary: ["triceps", "shoulders", "core"], sets: 3, reps: 12, difficulty: name.includes("One Arm") || name.includes("Archer") ? "Advanced" : "Beginner", calories: 45, duration: 7 }));

addMany("STRENGTH", "Barbell", ["Bent Over Row", "Pendlay Row", "Underhand Row", "Meadows Row", "Seal Row", "Rack Pull", "Deadlift", "Deficit Deadlift", "Romanian Deadlift", "Snatch Grip Deadlift", "Good Morning", "Shrug"], ["back"], ["lats", "biceps", "hamstrings"], 4, 8, "Intermediate", 90, 12);
addMany("STRENGTH", "Dumbbell", ["One Arm Row", "Chest Supported Row", "Incline Row", "Seal Row", "Pullover", "Shrug", "Reverse Fly", "Renegade Row", "Gorilla Row", "Kroc Row"], ["back"], ["lats", "biceps", "rearDelts"], 3, 10, "Intermediate", 65, 9);
addMany("STRENGTH", "Cable", ["Lat Pulldown", "Close Grip Pulldown", "Wide Grip Pulldown", "Underhand Pulldown", "Straight Arm Pulldown", "Seated Row", "Low Row", "High Row", "Single Arm Row", "Face Pull", "Reverse Fly"], ["back"], ["lats", "biceps", "rearDelts"], 3, 12, "Beginner", 55, 8);
addMany("STRENGTH", "Machine", ["Lat Pulldown", "Assisted Pull Up", "Seated Row", "High Row", "Low Row", "T Bar Row", "Back Extension", "Reverse Fly", "Pullover"], ["back"], ["lats", "biceps", "rearDelts"], 3, 12, "Beginner", 58, 8);
["Pull Up", "Chin Up", "Neutral Grip Pull Up", "Wide Grip Pull Up", "Commando Pull Up", "Archer Pull Up", "Typewriter Pull Up", "Negative Pull Up", "Australian Row", "Inverted Row", "Scapular Pull Up", "Front Lever Row"].forEach(name => addExercise({ category: "CALISTHENICS", equipment: "Bodyweight", name, primary: ["back", "lats"], secondary: ["biceps", "core"], sets: 3, reps: 8, difficulty: name.includes("Archer") || name.includes("Front") ? "Advanced" : "Intermediate", calories: 55, duration: 8 }));

addMany("STRENGTH", "Barbell", ["Back Squat", "Front Squat", "Box Squat", "Pause Squat", "Tempo Squat", "Zercher Squat", "Split Squat", "Walking Lunge", "Reverse Lunge", "Hip Thrust", "Glute Bridge", "Romanian Deadlift", "Stiff Leg Deadlift", "Sumo Deadlift", "Calf Raise"], ["quads", "glutes"], ["hamstrings", "calves", "core"], 4, 8, "Intermediate", 95, 13);
addMany("STRENGTH", "Dumbbell", ["Goblet Squat", "Bulgarian Split Squat", "Walking Lunge", "Reverse Lunge", "Step Up", "Romanian Deadlift", "Single Leg Romanian Deadlift", "Sumo Squat", "Calf Raise", "Hip Thrust", "Glute Bridge", "Cossack Squat"], ["quads", "glutes"], ["hamstrings", "calves", "core"], 3, 10, "Intermediate", 70, 10);
addMany("STRENGTH", "Machine", ["Leg Press", "Single Leg Press", "Hack Squat", "Leg Extension", "Seated Leg Curl", "Lying Leg Curl", "Standing Leg Curl", "Hip Abductor", "Hip Adductor", "Glute Kickback", "Seated Calf Raise", "Standing Calf Raise", "Donkey Calf Raise", "Pendulum Squat", "Belt Squat"], ["quads", "glutes"], ["hamstrings", "calves"], 3, 12, "Beginner", 65, 9);
addMany("STRENGTH", "Smith Machine", ["Squat", "Front Squat", "Split Squat", "Reverse Lunge", "Hip Thrust", "Calf Raise", "Romanian Deadlift", "Good Morning"], ["quads", "glutes"], ["hamstrings", "calves"], 4, 8, "Intermediate", 80, 11);
["Bodyweight Squat", "Jump Squat", "Pistol Squat", "Assisted Pistol Squat", "Reverse Lunge", "Walking Lunge", "Step Up", "Wall Sit", "Glute Bridge", "Single Leg Glute Bridge", "Nordic Curl", "Sliding Leg Curl", "Calf Raise", "Cossack Squat", "Shrimp Squat", "Sissy Squat"].forEach(name => addExercise({ category: "CALISTHENICS", equipment: "Bodyweight", name, primary: ["quads", "glutes"], secondary: ["hamstrings", "calves", "core"], sets: 3, reps: 12, difficulty: name.includes("Pistol") || name.includes("Nordic") ? "Advanced" : "Beginner", calories: 60, duration: 8 }));

addMany("STRENGTH", "Barbell", ["Overhead Press", "Push Press", "Behind Neck Press", "Z Press", "Upright Row", "Front Raise", "High Pull", "Shrug"], ["shoulders"], ["triceps", "core"], 4, 8, "Intermediate", 70, 10);
addMany("STRENGTH", "Dumbbell", ["Shoulder Press", "Arnold Press", "Lateral Raise", "Front Raise", "Rear Delt Fly", "Cuban Press", "Y Raise", "Scaption Raise", "Shrug", "Upright Row"], ["shoulders"], ["triceps", "rearDelts"], 3, 12, "Beginner", 50, 8);
addMany("STRENGTH", "Cable", ["Lateral Raise", "Front Raise", "Rear Delt Fly", "Face Pull", "Upright Row", "Single Arm Shoulder Press", "Y Raise", "External Rotation"], ["shoulders"], ["rearDelts"], 3, 12, "Beginner", 45, 7);
addMany("STRENGTH", "Machine", ["Shoulder Press", "Lateral Raise", "Rear Delt Fly", "Reverse Pec Deck", "Shrug"], ["shoulders"], ["triceps", "rearDelts"], 3, 12, "Beginner", 50, 7);

addMany("STRENGTH", "Barbell", ["Curl", "EZ Bar Curl", "Preacher Curl", "Drag Curl", "Reverse Curl", "Spider Curl", "Cheat Curl", "21 Curl", "Wrist Curl", "Reverse Wrist Curl"], ["biceps"], ["forearms"], 3, 10, "Beginner", 38, 7);
addMany("STRENGTH", "Dumbbell", ["Curl", "Alternating Curl", "Incline Curl", "Hammer Curl", "Cross Body Hammer Curl", "Concentration Curl", "Spider Curl", "Zottman Curl", "Preacher Curl", "Reverse Curl", "Wrist Curl", "Farmer Carry"], ["biceps"], ["forearms"], 3, 12, "Beginner", 38, 7);
addMany("STRENGTH", "Cable", ["Curl", "Rope Hammer Curl", "Bayesian Curl", "Preacher Curl", "High Cable Curl", "Reverse Curl", "One Arm Curl", "Drag Curl"], ["biceps"], ["forearms"], 3, 12, "Beginner", 35, 7);
addMany("STRENGTH", "Machine", ["Preacher Curl", "Biceps Curl", "Hammer Curl"], ["biceps"], ["forearms"], 3, 12, "Beginner", 35, 7);

addMany("STRENGTH", "Barbell", ["Close Grip Bench Press", "Skull Crusher", "JM Press", "Overhead Triceps Extension", "Tate Press", "Floor Press Close Grip"], ["triceps"], ["chest", "shoulders"], 3, 10, "Intermediate", 45, 8);
addMany("STRENGTH", "Dumbbell", ["Overhead Triceps Extension", "Lying Triceps Extension", "Kickback", "Tate Press", "Close Grip Press", "Rolling Triceps Extension"], ["triceps"], ["shoulders"], 3, 12, "Beginner", 38, 7);
addMany("STRENGTH", "Cable", ["Triceps Pushdown", "Rope Pushdown", "Overhead Triceps Extension", "Single Arm Pushdown", "Reverse Grip Pushdown", "Kickback", "Cross Body Extension"], ["triceps"], ["shoulders"], 3, 12, "Beginner", 36, 7);
addMany("STRENGTH", "Machine", ["Triceps Extension", "Dip Machine", "Close Grip Press"], ["triceps"], ["chest", "shoulders"], 3, 12, "Beginner", 40, 7);

["Plank", "Side Plank", "Reverse Plank", "Dead Bug", "Bird Dog", "Crunch", "Reverse Crunch", "Bicycle Crunch", "V Up", "Toe Touch", "Hollow Body Hold", "Hollow Body Rock", "Mountain Climber", "Flutter Kick", "Scissor Kick", "Leg Raise", "Hanging Leg Raise", "Hanging Knee Raise", "Captain Chair Raise", "Ab Wheel Rollout", "Cable Crunch", "Cable Woodchopper", "Pallof Press", "Russian Twist", "Sit Up", "Dragon Flag", "Windshield Wiper", "Swiss Ball Jackknife", "Stability Ball Crunch", "Bear Crawl", "Farmer Carry", "Suitcase Carry", "Turkish Get Up Core"].forEach(name => addExercise({ category: "CORE", equipment: name.includes("Cable") ? "Cable" : name.includes("Ball") ? "Medicine Ball" : name.includes("Hanging") ? "Bodyweight" : "Mat", name, primary: ["core"], secondary: ["hips", "shoulders"], sets: 3, reps: 12, difficulty: name.includes("Dragon") || name.includes("Windshield") ? "Advanced" : "Beginner", calories: 40, duration: 8 }));

["Treadmill Run", "Incline Treadmill Walk", "Outdoor Run", "Stationary Bike", "Cycling", "Assault Bike", "Rowing Machine", "SkiErg", "Elliptical", "Stair Climber", "Jump Rope", "Double Unders", "Battle Rope Waves", "Battle Rope Slams", "Sled Push", "Sled Pull", "Farmer Carry Conditioning", "Burpee", "High Knees", "Jumping Jacks", "Butt Kicks", "Lateral Shuffle", "Shadow Boxing", "Swimming", "Hiking", "Sprint Interval", "Box Step Up Cardio", "VersaClimber", "Air Bike Sprint", "Rower Sprint", "Hill Sprint", "Crab Walk", "Bear Crawl Conditioning"].forEach(name => addExercise({ category: "CARDIO", equipment: "Cardio", name, primary: ["cardio"], secondary: ["fullBody"], sets: 1, reps: 1, difficulty: name.includes("Sprint") || name.includes("Double") ? "Advanced" : "Beginner", calories: 120, duration: 20 }));

["Box Jump", "Broad Jump", "Tuck Jump", "Squat Jump", "Split Squat Jump", "Lateral Bound", "Skater Jump", "Depth Jump", "Pogo Jump", "Single Leg Hop", "Medicine Ball Slam", "Medicine Ball Chest Pass", "Rotational Medicine Ball Throw", "Clapping Push Up", "Power Skip", "Burpee Box Jump", "Lateral Box Shuffle", "Ankle Hop", "Frog Jump", "Star Jump", "Kneeling Jump To Squat", "Scissor Jump"].forEach(name => addExercise({ category: "PLYOMETRICS", equipment: name.includes("Medicine") ? "Medicine Ball" : "Bodyweight", name, primary: ["fullBody"], secondary: ["quads", "glutes", "core"], sets: 4, reps: 6, difficulty: "Advanced", calories: 75, duration: 10 }));

["Power Clean", "Hang Clean", "Clean Pull", "Clean High Pull", "Clean And Jerk", "Power Snatch", "Hang Snatch", "Snatch Pull", "Snatch High Pull", "Push Jerk", "Split Jerk", "Power Jerk", "Overhead Squat", "Snatch Balance", "Tall Clean", "Tall Snatch", "Muscle Clean", "Muscle Snatch", "Block Clean", "Block Snatch", "Jerk Recovery", "Thruster", "Front Rack Lunge", "Sotts Press"].forEach(name => addExercise({ category: "WEIGHTLIFTING", equipment: "Olympic Barbell", name, primary: ["fullBody"], secondary: ["shoulders", "quads", "glutes", "back"], sets: 5, reps: 3, difficulty: "Advanced", calories: 85, duration: 14 }));

["Low Bar Squat", "High Bar Squat", "Competition Bench Press", "Paused Bench Press", "Sumo Deadlift", "Conventional Deadlift", "Deficit Deadlift", "Rack Pull", "Block Pull", "Pin Squat", "Box Squat", "Safety Bar Squat", "Good Morning Powerlifting", "Floor Press", "Board Press", "Spoto Press", "Band Bench Press", "Chain Squat", "Tempo Squat"].forEach(name => addExercise({ category: "POWERLIFTING", equipment: "Barbell", name, primary: ["fullBody"], secondary: ["quads", "chest", "back"], sets: 5, reps: 3, difficulty: "Advanced", calories: 90, duration: 15 }));

["Kettlebell Swing", "Kettlebell American Swing", "Kettlebell Clean", "Kettlebell Press", "Kettlebell Push Press", "Kettlebell Snatch", "Turkish Get Up", "Kettlebell Goblet Squat", "Kettlebell Front Squat", "Kettlebell Deadlift", "Kettlebell Romanian Deadlift", "Kettlebell Lunge", "Kettlebell Row", "Kettlebell High Pull", "Kettlebell Windmill", "Kettlebell Halo", "Kettlebell Figure Eight", "Kettlebell Floor Press", "Kettlebell Thruster", "Kettlebell Clean And Press", "Kettlebell Farmer Carry", "Kettlebell Suitcase Carry"].forEach(name => addExercise({ category: "KETTLEBELL", equipment: "Kettlebell", name, primary: ["fullBody"], secondary: ["glutes", "shoulders", "core"], sets: 4, reps: 10, difficulty: "Intermediate", calories: 70, duration: 10 }));

["Hamstring Stretch", "Quad Stretch", "Hip Flexor Stretch", "Calf Stretch", "Doorway Chest Stretch", "Lat Stretch", "Child Pose", "Cobra Stretch", "Cat Cow Stretch", "Pigeon Pose", "Butterfly Stretch", "Seated Forward Fold", "Standing Side Stretch", "Triceps Stretch", "Shoulder Stretch", "Neck Stretch", "Wrist Stretch", "Ankle Wall Stretch", "Couch Stretch", "Worlds Greatest Stretch", "Thread The Needle", "Puppy Pose", "Happy Baby Pose", "Spinal Twist", "Deep Squat Hold", "Frog Stretch", "Adductor Stretch", "Glute Stretch", "IT Band Stretch", "Sphinx Pose"].forEach(name => addExercise({ category: "STRETCHING", equipment: "Mat", name, primary: ["hips"], secondary: ["fullBody"], sets: 2, reps: 30, difficulty: "Beginner", calories: 18, duration: 6 }));
["90 90 Hip Switch", "Thoracic Bridge", "Deep Squat Prying", "Shoulder Dislocates", "Cat Camel Mobility", "Spiderman Lunge", "Cossack Squat Mobility", "Wrist Circles", "Ankle Circles", "Jefferson Curl", "Wall Slide", "Prone Swimmer", "Hip CARs", "Shoulder CARs", "Scapular Push Up", "Banded Lat Mobilization", "T Spine Rotation", "Hip Airplane", "Active Straight Leg Raise", "Lunge With Rotation"].forEach(name => addExercise({ category: "MOBILITY", equipment: name.includes("Banded") ? "Resistance Band" : "Mat", name, primary: ["hips"], secondary: ["shoulders", "core"], sets: 2, reps: 10, difficulty: "Beginner", calories: 22, duration: 7 }));

["Mountain Pose", "Warrior One", "Warrior Two", "Warrior Three", "Tree Pose", "Triangle Pose", "Crow Pose", "Bridge Pose", "Lotus Pose", "Crescent Lunge", "Boat Pose", "Wheel Pose", "Headstand", "Garland Pose", "Plank Pose Yoga", "Side Crow Pose", "Eagle Pose", "King Pigeon Pose", "Plough Pose", "Fish Pose", "Cow Face Pose", "Four Limbed Staff Pose", "Upward Facing Dog", "Downward Facing Dog", "Half Moon Pose", "Camel Pose", "Firefly Pose", "Standing Split"].forEach(name => addExercise({ category: "YOGA", equipment: "Mat", name, primary: ["fullBody"], secondary: ["core", "hips"], sets: 1, reps: 45, difficulty: name.includes("Crow") || name.includes("Headstand") ? "Advanced" : "Beginner", calories: 25, duration: 6 }));
["The Hundred", "Roll Up", "Single Leg Stretch", "Scissors Pilates", "Criss Cross", "Teaser", "Swan Dive", "Shoulder Bridge", "Leg Pull Front", "Leg Pull Back", "Double Leg Stretch", "The Saw", "Mermaid Stretch", "Side Kick Series", "Swimming Pilates", "Pelvic Tilt", "Seal Pilates", "Corkscrew", "Jackknife", "Boomerang", "Control Balance", "Spine Twist", "One Leg Kick", "Double Leg Kick"].forEach(name => addExercise({ category: "PILATES", equipment: "Mat", name, primary: ["core"], secondary: ["hips", "glutes"], sets: 3, reps: 12, difficulty: "Intermediate", calories: 35, duration: 8 }));
["Jab Cross Combo", "Hook Cross Combo", "Uppercut Drill", "Roundhouse Kick", "Front Kick", "Muay Thai Knee Strike", "Sprawl Drill", "Shadow Boxing Defense", "Heavy Bag Training", "Double Leg Takedown Drill", "Clinch Knees", "Thai Pads Drill", "Slip Roll Drill", "Kickboxing Combo", "Ground And Pound Drill", "Battle Rope Boxing Finisher"].forEach(name => addExercise({ category: "COMBAT", equipment: name.includes("Heavy") ? "Heavy Bag" : "Bodyweight", name, primary: ["fullBody"], secondary: ["cardio", "core"], sets: 5, reps: 3, difficulty: "Intermediate", calories: 95, duration: 15 }));

for (const equip of ["Resistance Band", "Cable", "Dumbbell"]) {
  addMany("STRENGTH", equip, ["External Rotation", "Internal Rotation", "Pull Apart", "Pallof Press", "Woodchopper", "Hip Abduction", "Hip Adduction", "Glute Kickback", "Face Pull", "Y Raise", "T Raise", "W Raise"], ["fullBody"], ["shoulders", "hips", "core"], 3, 15, "Beginner", 35, 7);
}

const unilateralPrefixes = ["Single Arm", "Single Leg", "Alternating", "Paused", "Tempo", "Eccentric", "Isometric"];
const unilateralBases = [
  { category: "STRENGTH", equipment: "Dumbbell", movement: "Bench Press", primary: ["chest"], secondary: ["triceps", "shoulders"] },
  { category: "STRENGTH", equipment: "Dumbbell", movement: "Shoulder Press", primary: ["shoulders"], secondary: ["triceps"] },
  { category: "STRENGTH", equipment: "Dumbbell", movement: "Row", primary: ["back"], secondary: ["biceps"] },
  { category: "STRENGTH", equipment: "Dumbbell", movement: "Romanian Deadlift", primary: ["hamstrings", "glutes"], secondary: ["back"] },
  { category: "STRENGTH", equipment: "Cable", movement: "Chest Fly", primary: ["chest"], secondary: ["shoulders"] },
  { category: "STRENGTH", equipment: "Cable", movement: "Lat Pulldown", primary: ["lats"], secondary: ["biceps"] },
  { category: "STRENGTH", equipment: "Cable", movement: "Lateral Raise", primary: ["shoulders"], secondary: ["rearDelts"] },
  { category: "STRENGTH", equipment: "Machine", movement: "Leg Press", primary: ["quads"], secondary: ["glutes"] },
  { category: "STRENGTH", equipment: "Machine", movement: "Leg Curl", primary: ["hamstrings"], secondary: ["glutes"] },
  { category: "STRENGTH", equipment: "Machine", movement: "Leg Extension", primary: ["quads"], secondary: [] },
];
for (const prefix of unilateralPrefixes) {
  for (const item of unilateralBases) {
    addExercise({ ...item, name: `${prefix} ${item.equipment} ${item.movement}`, sets: 3, reps: 10, difficulty: prefix === "Eccentric" || prefix === "Isometric" ? "Advanced" : "Intermediate", calories: 55, duration: 9 });
  }
}

const gripVariants = ["Wide Grip", "Close Grip", "Neutral Grip", "Reverse Grip", "Underhand Grip"];
const angleVariants = ["High To Low", "Low To High", "Seated", "Standing", "Lying", "Incline", "Decline"];
const stanceVariants = ["Narrow Stance", "Wide Stance", "Staggered Stance", "Front Foot Elevated", "Rear Foot Elevated", "Deficit", "Paused", "Tempo"];

for (const grip of gripVariants) {
  [
    { equipment: "Barbell", movement: "Bench Press", primary: ["chest"], secondary: ["triceps", "shoulders"], sets: 4, reps: 8, calories: 78, duration: 11 },
    { equipment: "Barbell", movement: "Bent Over Row", primary: ["back"], secondary: ["lats", "biceps"], sets: 4, reps: 8, calories: 82, duration: 11 },
    { equipment: "Cable", movement: "Lat Pulldown", primary: ["lats"], secondary: ["back", "biceps"], sets: 3, reps: 12, calories: 54, duration: 8 },
    { equipment: "Cable", movement: "Seated Row", primary: ["back"], secondary: ["lats", "biceps"], sets: 3, reps: 12, calories: 54, duration: 8 },
    { equipment: "Cable", movement: "Triceps Pushdown", primary: ["triceps"], secondary: ["shoulders"], sets: 3, reps: 12, calories: 35, duration: 7 },
    { equipment: "Barbell", movement: "Curl", primary: ["biceps"], secondary: ["forearms"], sets: 3, reps: 10, calories: 36, duration: 7 },
  ].forEach(item => addExercise({ category: "STRENGTH", difficulty: "Intermediate", ...item, name: `${grip} ${item.equipment} ${item.movement}` }));
}

for (const angle of angleVariants) {
  [
    { equipment: "Cable", movement: "Chest Fly", primary: ["chest"], secondary: ["shoulders"] },
    { equipment: "Cable", movement: "Chest Press", primary: ["chest"], secondary: ["triceps", "shoulders"] },
    { equipment: "Cable", movement: "Row", primary: ["back"], secondary: ["lats", "biceps"] },
    { equipment: "Cable", movement: "Face Pull", primary: ["rearDelts"], secondary: ["shoulders", "back"] },
    { equipment: "Cable", movement: "Curl", primary: ["biceps"], secondary: ["forearms"] },
    { equipment: "Cable", movement: "Overhead Triceps Extension", primary: ["triceps"], secondary: ["shoulders"] },
  ].forEach(item => addExercise({ category: "STRENGTH", difficulty: "Beginner", sets: 3, reps: 12, calories: 42, duration: 7, ...item, name: `${angle} ${item.equipment} ${item.movement}` }));
}

for (const stance of stanceVariants) {
  [
    { equipment: "Barbell", movement: "Back Squat", primary: ["quads", "glutes"], secondary: ["hamstrings", "core"] },
    { equipment: "Barbell", movement: "Front Squat", primary: ["quads"], secondary: ["glutes", "core"] },
    { equipment: "Dumbbell", movement: "Goblet Squat", primary: ["quads", "glutes"], secondary: ["core"] },
    { equipment: "Dumbbell", movement: "Romanian Deadlift", primary: ["hamstrings", "glutes"], secondary: ["back"] },
    { equipment: "Dumbbell", movement: "Lunge", primary: ["quads", "glutes"], secondary: ["hamstrings", "calves"] },
    { equipment: "Smith Machine", movement: "Squat", primary: ["quads", "glutes"], secondary: ["hamstrings", "core"] },
  ].forEach(item => addExercise({ category: "STRENGTH", difficulty: stance === "Tempo" || stance === "Paused" ? "Advanced" : "Intermediate", sets: 4, reps: 8, calories: 76, duration: 11, ...item, name: `${stance} ${item.equipment} ${item.movement}` }));
}

addMany("STRENGTH", "Landmine", ["Press", "Single Arm Press", "Kneeling Press", "Half Kneeling Press", "Meadows Row", "One Arm Row", "T Bar Row", "Squat", "Hack Squat", "Romanian Deadlift", "Reverse Lunge", "Rotational Press", "Anti Rotation Press", "Thruster", "Clean And Press", "Lateral Raise"], ["fullBody"], ["shoulders", "back", "quads", "core"], 3, 10, "Intermediate", 65, 9);
addMany("STRENGTH", "Trap Bar", ["Deadlift", "High Handle Deadlift", "Low Handle Deadlift", "Romanian Deadlift", "Farmer Carry", "Suitcase Carry", "Jump Shrug", "Bent Over Row", "Split Squat", "Deficit Deadlift", "Paused Deadlift", "Tempo Deadlift"], ["fullBody"], ["back", "glutes", "hamstrings", "forearms"], 4, 6, "Intermediate", 92, 12);
addMany("CARDIO", "Sled", ["Push", "Pull", "Backward Drag", "Lateral Drag", "Low Push", "High Push", "Sprint Push", "Heavy Push", "Rope Pull", "March", "Bear Crawl Push", "Chest Press Push"], ["fullBody"], ["quads", "glutes", "cardio"], 6, 1, "Intermediate", 110, 15);
addMany("STRENGTH", "Suspension Trainer", ["Row", "High Row", "Low Row", "Face Pull", "Y Raise", "T Raise", "Chest Press", "Push Up", "Triceps Extension", "Biceps Curl", "Hamstring Curl", "Pike", "Knee Tuck", "Lunge", "Single Leg Squat", "Fallout", "Atomic Push Up", "Mountain Climber"], ["fullBody"], ["core", "back", "chest", "shoulders"], 3, 12, "Beginner", 48, 8);
addMany("CORE", "Stability Ball", ["Crunch", "Dead Bug", "Jackknife", "Hamstring Curl", "Pike", "Plank", "Stir The Pot", "Rollout", "Wall Squat", "Hip Thrust", "Reverse Hyperextension", "Side Bend", "Pass", "Knee Tuck"], ["core"], ["hips", "glutes"], 3, 12, "Beginner", 35, 8);
addMany("MOBILITY", "Bosu Ball", ["Squat", "Split Squat", "Lunge", "Push Up", "Plank", "Mountain Climber", "Glute Bridge", "Single Leg Balance", "Step Up", "Side Lunge", "Burpee", "Dead Bug"], ["core"], ["quads", "glutes", "shoulders"], 3, 10, "Intermediate", 45, 8);

const machineFamilies = [
  ["Chest Press", ["chest"], ["triceps", "shoulders"]],
  ["Shoulder Press", ["shoulders"], ["triceps"]],
  ["Lat Pulldown", ["lats"], ["back", "biceps"]],
  ["Seated Row", ["back"], ["lats", "biceps"]],
  ["Leg Press", ["quads", "glutes"], ["hamstrings"]],
  ["Hack Squat", ["quads"], ["glutes", "hamstrings"]],
  ["Leg Curl", ["hamstrings"], ["glutes"]],
  ["Leg Extension", ["quads"], []],
  ["Calf Raise", ["calves"], []],
  ["Hip Abduction", ["glutes"], ["hips"]],
  ["Hip Adduction", ["hips"], ["glutes"]],
  ["Back Extension", ["back"], ["glutes", "hamstrings"]],
];
for (const side of ["Single Side", "Iso Lateral", "Plate Loaded", "Selectorized", "Paused", "Tempo"]) {
  for (const [movement, primary, secondary] of machineFamilies) {
    addExercise({ category: "STRENGTH", equipment: "Machine", name: `${side} Machine ${movement}`, primary, secondary, sets: 3, reps: 12, difficulty: side === "Paused" || side === "Tempo" ? "Intermediate" : "Beginner", calories: 52, duration: 8 });
  }
}

const bandMovements = [
  ["Chest Press", ["chest"], ["triceps", "shoulders"]],
  ["Chest Fly", ["chest"], ["shoulders"]],
  ["Row", ["back"], ["lats", "biceps"]],
  ["Lat Pulldown", ["lats"], ["back", "biceps"]],
  ["Shoulder Press", ["shoulders"], ["triceps"]],
  ["Lateral Raise", ["shoulders"], ["rearDelts"]],
  ["Curl", ["biceps"], ["forearms"]],
  ["Triceps Pushdown", ["triceps"], ["shoulders"]],
  ["Squat", ["quads", "glutes"], ["hamstrings"]],
  ["Good Morning", ["hamstrings", "glutes"], ["back"]],
  ["Monster Walk", ["glutes"], ["hips"]],
  ["Lateral Walk", ["glutes"], ["hips"]],
  ["Pallof Press", ["core"], ["shoulders"]],
  ["Woodchopper", ["core"], ["shoulders", "hips"]],
];
for (const tension of ["Light", "Medium", "Heavy", "Mini Band", "Loop Band"]) {
  for (const [movement, primary, secondary] of bandMovements) {
    addExercise({ category: "STRENGTH", equipment: "Resistance Band", name: `${tension} Band ${movement}`, primary, secondary, sets: 3, reps: 15, difficulty: tension === "Heavy" ? "Intermediate" : "Beginner", calories: 36, duration: 7 });
  }
}

const coreModifiers = ["Weighted", "Decline", "Incline", "Alternating", "Slow Tempo", "Paused", "Single Leg", "Medicine Ball", "Cable", "Band"];
const coreBases = [
  ["Crunch", ["core"], ["hips"]],
  ["Reverse Crunch", ["core"], ["hips"]],
  ["Sit Up", ["core"], ["hips"]],
  ["Leg Raise", ["core"], ["hips"]],
  ["Plank", ["core"], ["shoulders"]],
  ["Side Plank", ["core"], ["shoulders", "hips"]],
  ["Russian Twist", ["core"], ["hips"]],
  ["Dead Bug", ["core"], ["hips"]],
  ["Bird Dog", ["core"], ["hips", "shoulders"]],
  ["Mountain Climber", ["core"], ["cardio", "shoulders"]],
];
for (const modifier of coreModifiers) {
  for (const [movement, primary, secondary] of coreBases) {
    const equipment = modifier === "Cable" ? "Cable" : modifier === "Medicine Ball" ? "Medicine Ball" : modifier === "Band" ? "Resistance Band" : "Mat";
    addExercise({ category: "CORE", equipment, name: `${modifier} ${movement}`, primary, secondary, sets: 3, reps: 12, difficulty: modifier === "Weighted" || modifier === "Slow Tempo" ? "Intermediate" : "Beginner", calories: 38, duration: 8 });
  }
}

const conditioningFormats = ["EMOM", "AMRAP", "Tabata", "Interval", "Ladder", "Circuit"];
const conditioningMoves = [
  ["Burpee", "Bodyweight"],
  ["Jump Rope", "Cardio"],
  ["Kettlebell Swing", "Kettlebell"],
  ["Dumbbell Thruster", "Dumbbell"],
  ["Battle Rope Slam", "Cardio"],
  ["Sled Push", "Sled"],
  ["Rowing Machine", "Cardio"],
  ["Assault Bike", "Cardio"],
  ["Box Jump", "Bodyweight"],
  ["Mountain Climber", "Mat"],
];
for (const format of conditioningFormats) {
  for (const [movement, equipment] of conditioningMoves) {
    addExercise({ category: "HIIT", equipment, name: `${format} ${movement}`, primary: ["cardio"], secondary: ["fullBody", "core"], sets: 6, reps: 1, difficulty: format === "Tabata" || format === "AMRAP" ? "Advanced" : "Intermediate", calories: 130, duration: 18 });
  }
}

const sql = [];
sql.push("START TRANSACTION;");
for (const category of categories) {
  sql.push(`INSERT IGNORE INTO exercise_categories (name) VALUES (${sqlString(category)});`);
}
for (const item of seeds) {
  sql.push(`INSERT INTO exercises (name, searchKey, description, instructions, imageUrl, videoUrl, suggestedSets, suggestedReps, benefit, difficulty, calories, duration, equipment, primaryMuscles, secondaryMuscles, category_id) SELECT JSON_OBJECT('az', ${sqlString(item.name.az)}, 'tr', ${sqlString(item.name.tr)}, 'en', ${sqlString(item.name.en)}, 'ru', ${sqlString(item.name.ru)}), ${sqlString(item.searchKey)}, JSON_OBJECT('az', ${sqlString(item.description.az)}, 'tr', ${sqlString(item.description.tr)}, 'en', ${sqlString(item.description.en)}, 'ru', ${sqlString(item.description.ru)}), JSON_ARRAY(${item.instructions.map(sqlString).join(", ")}), NULL, NULL, ${item.suggestedSets}, ${item.suggestedReps}, JSON_OBJECT('az', ${sqlString(item.benefit.az)}, 'tr', ${sqlString(item.benefit.tr)}, 'en', ${sqlString(item.benefit.en)}, 'ru', ${sqlString(item.benefit.ru)}), ${sqlString(item.difficulty)}, ${item.calories}, ${item.duration}, JSON_OBJECT('az', ${sqlString(item.equipment.az)}, 'tr', ${sqlString(item.equipment.tr)}, 'en', ${sqlString(item.equipment.en)}, 'ru', ${sqlString(item.equipment.ru)}), JSON_OBJECT('az', ${sqlString(item.primaryMuscles.az)}, 'tr', ${sqlString(item.primaryMuscles.tr)}, 'en', ${sqlString(item.primaryMuscles.en)}, 'ru', ${sqlString(item.primaryMuscles.ru)}), JSON_OBJECT('az', ${sqlString(item.secondaryMuscles.az)}, 'tr', ${sqlString(item.secondaryMuscles.tr)}, 'en', ${sqlString(item.secondaryMuscles.en)}, 'ru', ${sqlString(item.secondaryMuscles.ru)}), c.id FROM exercise_categories c WHERE c.name = ${sqlString(item.category)} AND NOT EXISTS (SELECT 1 FROM exercises e WHERE e.searchKey = ${sqlString(item.searchKey)});`);
}
sql.push("COMMIT;");

const outDir = path.join(__dirname, "..", "sql");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "exercise_catalog_seed.sql"), `${sql.join("\n")}\n`);
fs.writeFileSync(path.join(outDir, "exercise_catalog_names.json"), `${JSON.stringify(seeds.map(item => ({ category: item.category, searchKey: item.searchKey, name: item.name.en })), null, 2)}\n`);
console.log(`Generated ${seeds.length} exercises`);
