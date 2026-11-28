import { Injectable, Logger } from '@nestjs/common';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AiService {
  private genAI: GoogleGenerativeAI;
  private readonly logger = new Logger(AiService.name);
  private readonly STRICT_NATIVE_LANGUAGE_RULE = `
    CRITICAL LANGUAGE RULE:
    You must use the PURE NATIVE vocabulary of each requested language for descriptions and advice. 
    Specifically for Azerbaijani ("az"):
    - DO NOT use Turkish words: "ısınma", "soğuma", "omuz", "öğle yemeği", "akşam yemeği", "ara öğün", "karın", "pazartesi".
    - MUST use: "isinmə", "soyuma", "çiyin", "nahar", "şam yeməyi", "ara yemək", "qarın", "bazar ertəsi".
    - Tone: Professional and natural for a native person from Azerbaijan.`;

  constructor(private config: ConfigService) {
    this.genAI = new GoogleGenerativeAI(
      this.config.get<string>('GEMINI_API_KEY')!,
    );
  }

  getGeminiModel() {
    const modelName =
      this.config.get<string>('GEMINI_MODEL') || 'gemini-2.5-flash';
    return this.genAI.getGenerativeModel({ model: modelName });
  }

  private extractJson(text: string): string {
    let clean = text.replace(/```json|```/g, '').trim();
    const firstBrace = clean.indexOf('{');
    const lastBrace = clean.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1) {
      clean = clean.substring(firstBrace, lastBrace + 1);
    }
    return clean;
  }

  private async generateContent(
    prompt: any,
    isJsonOutput = true,
  ): Promise<any> {
    let responseText = '';
    try {
      const model = this.getGeminiModel();
      const result = await model.generateContent(prompt);
      responseText = result.response.text();

      if (isJsonOutput) {
        const cleanedJson = this.extractJson(responseText);
        return JSON.parse(cleanedJson);
      }
      return responseText;
    } catch (error) {
      this.logger.error(
        `Error generating content from AI: ${error.message} | Raw response: ${responseText}`,
        error.stack,
      );
      throw new Error(`AI Service Error: ${error.message}`);
    }
  }

  private createDynamicJsonPrompt(
    languages: string[],
    structure: string,
  ): string {
    const langKeys = languages
      .map((lang) => `"${lang}": ${structure}`)
      .join(', ');
    return `Return ONLY a JSON object with this structure: { ${langKeys} }`;
  }

  async generateMealPlanOnly(
    data: any,
    languages: string[],
    availableRecipes: any[],
  ): Promise<Record<string, any>> {
    const localRecipes = availableRecipes.filter((r) => r.isLocale);
    const otherRecipes = availableRecipes.filter((r) => !r.isLocale);

    const mealStructure = `[{"day": 1, "totalCalories": number, "meals": [
        {"type": "BREAKFAST", "time": "08:00", "recipeId": number, "originalName": "string", "description": "native string"},
        {"type": "SNACK1", "time": "11:00", "recipeId": number, "originalName": "string", "description": "native string"},
        {"type": "LUNCH", "time": "13:30", "recipeId": number, "originalName": "string", "description": "native string"},
        {"type": "SNACK2", "time": "16:00", "recipeId": number, "originalName": "string", "description": "native string"},
        {"type": "DINNER", "time": "19:00", "recipeId": number, "originalName": "string", "description": "native string"},
        {"type": "SNACK3", "time": "21:30", "recipeId": number, "originalName": "string", "description": "native string"}
    ]}]`;

    const prompt = `${this.STRICT_NATIVE_LANGUAGE_RULE}
    Generate a 7-day detailed MEAL PLAN based on: 
    User Stats: Weight ${data.weight}kg, Target ${data.targetWeight}kg, Goal ${data.goal}, Gender ${data.gender}, Activity ${data.activityLevel}, Preferred Diet: ${data.diet}.
    DAILY MAX TARGETS (DO NOT EXCEED): 
    Calories: ${data.dailyCalorieTarget} kcal, Protein: ${data.dailyProteinTarget}g, Carbs: ${data.dailyCarbsTarget}g, Fat: ${data.dailyFatTarget}g.
    
    STRICT RECIPE SELECTION RULES:
    1. DIET COMPLIANCE (CRITICAL): You MUST ONLY use recipes where "dietType" is compatible with the User's "Preferred Diet" (${data.diet}).
       - If User is VEGAN: ONLY use recipes with dietType "Vegan".
       - If User is VEGETARIAN: ONLY use recipes with dietType "Vegetarian" or "Vegan".
       - If User is PESKATARIAN: ONLY use recipes with dietType "Peskatarian", "Vegetarian", or "Vegan".
       - If User is CLASSIC: You can use any recipe.
    2. LOCAL PRIORITY: Within compatible diet types, prioritize local recipes: ${JSON.stringify(localRecipes)}
    3. OTHER RECIPES: Compatible recipes from this list: ${JSON.stringify(otherRecipes)}

    Task:
    For each day, provide EXACTLY 6 meals in this STRICT order:
    1. BREAKFAST, 2. SNACK1, 3. LUNCH, 4. SNACK2, 5. DINNER, 6. SNACK3.
    
    CRITICAL Rules:
    - Sum of (Calories, Protein, Carbs, Fat) for the 6 meals in a day MUST be LESS THAN OR EQUAL to the DAILY MAX TARGETS.
    - You must return BOTH "recipeId" AND "originalName" from the provided recipe lists.
    - If a recipeId is used, it MUST exist in one of the lists.
    
    ${this.createDynamicJsonPrompt(languages, mealStructure)}`;

    return this.generateContent(prompt);
  }

  async generateWorkoutPlanOnly(
    data: any,
    languages: string[],
    availableExercises: any[],
  ): Promise<Record<string, any>> {
    const workoutStructure = `[{
      "day": number,
      "type": "LIGHT_HOME"|"STRENGTH_GYM",
      "title": "native string",
      "focus": "native string",
      "exercises": [{
        "name": "native string",
        "detail": "native string",
        "searchKey": "string",
        "exerciseId": number,
        "sets": number,
        "reps": "native string",
        "restSeconds": number
      }]
    }]`;
    const prompt = `${this.STRICT_NATIVE_LANGUAGE_RULE}
        Generate a weekly WORKOUT PLAN with EXACTLY ${data.trainingDays} training days, not a 7-day calendar.

        User profile:
        - Goal: ${data.goal}
        - Gender: ${data.gender}
        - Age: ${data.age ?? 'unknown'}
        - Height: ${data.height ?? 'unknown'}cm
        - Weight: ${data.weight ?? 'unknown'}kg
        - Target Weight: ${data.targetWeight ?? 'unknown'}kg
        - Weekly weight-change pace: ${data.pace ?? 'unknown'}kg/week
        - Activity Level: ${data.activityLevel}
        - Exercise Frequency: ${data.exerciseFreq ?? 'unknown'}
        - Preferred Diet: ${data.diet ?? 'unknown'}
        - Motivation: ${data.motivation ?? 'unknown'}

        Day pattern to follow exactly:
        ${JSON.stringify(data.dayPattern)}

        Allowed exercise catalog:
        ${JSON.stringify(availableExercises)}

        CRITICAL exercise rules:
        - You MUST select exercises ONLY from the allowed exercise catalog.
        - You MUST return a valid "exerciseId" from the allowed catalog for every exercise.
        - For each day, use ONLY exerciseIds listed in that day's "allowedExerciseIds".
        - Do NOT invent exercises, names, ids, search keys, categories, equipment, or movements.
        - LIGHT_HOME days must be lower intensity and home-friendly.
        - STRENGTH_GYM days must prioritize progressive strength training.
        - Avoid excessive volume for aggressive weight-loss pace or low activity users.
        - Keep the plan fitness/bodybuilding focused and appropriate for the user's goal.
        - Return only the requested JSON structure.

        ${this.createDynamicJsonPrompt(languages, workoutStructure)}`;

    return this.generateContent(prompt);
  }

  async getHealthSuggestionsMultiLang(
    data: any,
    languages: string[],
  ): Promise<Record<string, any>> {
    const bmi = data.weight / (data.height / 100) ** 2;
    const weightDiff = Math.abs(data.weight - data.targetWeight);
    const weeksToGoal = weightDiff / (data.pace || 0.5);

    const healthStructure = `{
        "dailyCalories": number, "dailyProtein": number, "dailyCarbs": number, "dailyFat": number, 
        "idealWeight": number, "advice": "native string", "weeksToGoal": ${weeksToGoal.toFixed(0)}
    }`;

    const prompt = `${this.STRICT_NATIVE_LANGUAGE_RULE}
    Generate a health analysis based on:
    - Gender: ${data.gender}, BirthDate: ${data.birthDate}
    - Height: ${data.height}cm, Weight: ${data.weight}kg, Target: ${data.targetWeight}kg
    - Activity: ${data.activityLevel}, Exercise: ${data.exerciseFreq} times/week
    - Goal: ${data.goal}, Pace: ${data.pace}kg/week, Diet: ${data.diet}
    - Working with Coach: ${data.hasCoach ? 'Yes' : 'No'}
    - BMI: ${bmi.toFixed(2)}
    
    ${this.createDynamicJsonPrompt(languages, healthStructure)}`;

    return this.generateContent(prompt);
  }

  async analyzeNutritionMultiLang(
    image: string,
    note: string,
    languages: string[],
  ): Promise<Record<string, any>> {
    const nutritionStructure = `{
        "description": "string", "calories": number, "protein": number, "carbs": number, "fat": number,
        "healthScore": "A"|"B"|"C"|"D"|"E",
        "facts": {
            "fiber": number, "sugar": number, "saturatedFat": number, "polyFat": number, "monoFat": number, "cholesterol": number,
            "vitA": number, "vitC": number, "sodium": number, "potassium": number, "calcium": number, "iron": number
        }
    }`;
    const prompt = `${this.STRICT_NATIVE_LANGUAGE_RULE}
        Task: Analyze food in this image. Calculate values as EXACT INTEGERS.
        User-provided food context: "${note || ''}"
        If user-provided food context is present, use it as the primary clue for dish/product identity, visible ingredients, portion assumptions, and preparation method. If the image conflicts with the note, prioritize visible evidence and keep the description conservative.
        
        CRITICAL INSTRUCTION FOR "description":
        - Provide ONLY the name of the dish.
        - Do NOT write long explanations, recipes, or detailed descriptions.
        - Keep it short and concise (e.g., "Grilled Chicken Salad" instead of "A fresh salad with grilled chicken breast and greens").

        ${this.createDynamicJsonPrompt(languages, nutritionStructure)}`;

    const imagePart = { inlineData: { data: image, mimeType: 'image/jpeg' } };
    return this.generateContent([imagePart, prompt]);
  }

  async analyzeBodyMultiLang(
    currentImages: string[],
    previousImages: string[],
    languages: string[],
    userContext: any,
  ): Promise<Record<string, any>> {
    const bodyStructure = `{
        "bodyType": "fitness/bodybuilding physique category only",
        "fatEstimate": "visible body fat trend/estimate only",
        "muscleDefinition": "visible muscle development in arms, shoulders, chest, abdomen and legs if visible",
        "waistAnalysis": "waistline, abdominal definition and visible fat distribution only",
        "improvementAreas": "bodybuilding-focused areas to improve only",
        "progressNote": "comparison of previous vs current physique only",
        "advice": "short bodybuilding-focused training/nutrition advice only"
    }`;

    const prompt = `${this.STRICT_NATIVE_LANGUAGE_RULE}
      TASK: You are a professional bodybuilding and fitness progress coach. Analyze ONLY visible physique development.
      SET 1 (First ${previousImages.length} images): PREVIOUS body state.
      SET 2 (Last ${currentImages.length} images): CURRENT body state.
      
      USER STATS: Weight ${userContext.currentWeight}kg, Target ${userContext.targetWeight}kg, Height ${userContext.height}cm, Goal: ${userContext.goal}.
      
      STRICT SCOPE:
      - Focus ONLY on bodybuilding/fitness progress: muscle size, muscle definition, symmetry, visible body fat and waist/abdominal changes.
      - Prioritize these areas: arms/biceps/triceps, shoulders/deltoids, chest/pectorals, abdomen/core/abs, waistline, back if visible, legs if visible.
      - Compare previous vs current images when previous images exist. If there is no previous image, describe current bodybuilding baseline only.
      - Mention uncertainty when pose, lighting, angle, clothing, pump, or image quality makes comparison difficult.
      - Do NOT analyze face, skin, hair, age, attractiveness, clothing style, background, identity, mood, medical conditions, posture aesthetics, or non-fitness details.
      - Do NOT make a medical diagnosis. Do NOT claim exact body fat percentage; use visual ranges or trend words such as "slightly lower", "similar", "higher", "more defined".
      - Do NOT give generic wellness advice. Advice must be about hypertrophy training, progressive overload, protein/calorie consistency, fat-loss phase, or recovery for bodybuilding goals.

      FIELD RULES:
      - "bodyType": short fitness category only, e.g. lean, athletic, muscular, developing muscle base, higher body-fat bodybuilding base.
      - "fatEstimate": visible body fat estimate/trend only, especially abdomen, waist and chest fat distribution.
      - "muscleDefinition": detailed visible analysis of arms, shoulders, chest, abs/core and legs/back if visible.
      - "waistAnalysis": only waistline, abdominal visibility, oblique/core definition and central fat change.
      - "improvementAreas": concrete bodybuilding focus areas, not general lifestyle comments.
      - "progressNote": direct comparison of current vs previous muscle and fat changes. If no previous images, say this is a baseline assessment.
      - "advice": 2-4 concise sentences, bodybuilding-focused.
      
      ${this.createDynamicJsonPrompt(languages, bodyStructure)}`;

    const cleanImg = (img: string) => img ? img.replace(/^data:image\/\w+;base64,/, '') : '';
    const previousParts = previousImages.map((img) => ({
      inlineData: { data: cleanImg(img), mimeType: 'image/jpeg' },
    }));
    const currentParts = currentImages.map((img) => ({
      inlineData: { data: cleanImg(img), mimeType: 'image/jpeg' },
    }));
    this.logger.log(`Executing analyzeBodyMultiLang with ${currentImages.length} current images and ${previousImages.length} previous images`);

    return this.generateContent([...previousParts, ...currentParts, prompt]);
  }

  async getSmartSuggestion(
    data: {
      hour: number;
      goal: string;
      bmi: number;
      name: string;
    },
    lang: string,
  ): Promise<any> {
    const suggestionStructure = `{"title": "native string", "description": "native string", "type": "meal"|"workout"}`;
    const prompt = `${this.STRICT_NATIVE_LANGUAGE_RULE}
        User ${data.name}, Goal ${data.goal}, Hour ${data.hour}. Suggest a relevant meal or workout.
        ${this.createDynamicJsonPrompt([lang], suggestionStructure)}`;

    return this.generateContent(prompt);
  }

  async translateRecipe(
    data: { title: string; instructions: string },
    languages: string[],
  ): Promise<any> {
    const translationStructure = `{
        "titles": { ${languages.map((l) => `"${l}": "string"`).join(', ')} },
        "instructions": { ${languages.map((l) => `"${l}": "string"`).join(', ')} }
    }`;
    const prompt = `${this.STRICT_NATIVE_LANGUAGE_RULE}
    Task: Translate the following food recipe details accurately.
    Original Title: ${data.title}
    Original Instructions: ${data.instructions}
    ${this.createDynamicJsonPrompt(languages, translationStructure)}`;

    return this.generateContent(prompt);
  }

  async estimateRecipeMacros(
    title: string,
    instructions: string,
  ): Promise<{
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }> {
    const prompt = `
        Estimate nutritional values for this recipe. 
        Title: ${title}
        Instructions: ${instructions}

        STRICT RULES:
        - Return ONLY a valid JSON object.
        - DO NOT include any conversational text, explanations, or markdown formatting.
        - Values must be integers.

        FORMAT:
        { "calories": number, "protein": number, "carbs": number, "fat": number }`;

    return this.generateContent(prompt);
  }

  async estimateRecipeCountry(
    title: string,
    instructions: string,
  ): Promise<{ countries: string[] }> {
    const prompt = `
        Estimate the country of origin for this recipe.
        Title: ${title}
        Instructions: ${instructions}

        STRICT RULES:
        - Return ONLY a valid JSON object.
        - DO NOT include any conversational text, explanations, or markdown formatting.
        - Return ONLY the ACTUAL ISO 3166-1 alpha-2 country codes where this dish culturally originates from.
        - DO NOT return a random list. If it's an Italian dish, return ["IT"]. If shared, you can return multiple like ["TR", "GR"].

        FORMAT:
        { "countries": ["IT"] }`;

    return this.generateContent(prompt);
  }

  async moderateContent(
    text: string,
  ): Promise<{ isSafe: boolean; reason: string }> {
    const BLOCKED_PATTERNS = [
      /\b(hate|kill|murder|suicide|terror|bomb|weapon|drug|porn|sex|nude|naked)\b/i,
      /\b(nefret|öldür|intihar|bomba|uyuşturucu|müstehcen|seks)\b/i,
    ];

    const hasBlockedKeyword = BLOCKED_PATTERNS.some((pattern) =>
      pattern.test(text),
    );
    if (!hasBlockedKeyword) {
      return { isSafe: true, reason: '' };
    }

    const prompt = `You are a content moderation system for a fitness and health social network.
Analyze the following user-generated text and determine if it violates community guidelines.

Guidelines violations include: hate speech, threats, harassment, explicit sexual content, drug promotion, violence, self-harm promotion, or spam.
Fitness, nutrition, health, and workout content is always safe.

Text to analyze: "${text.substring(0, 500)}"

Return ONLY a JSON object:
{ "isSafe": boolean, "reason": "short explanation if not safe, empty string if safe" }`;

    try {
      const result = await this.generateContent(prompt);
      return {
        isSafe: Boolean(result?.isSafe),
        reason: String(result?.reason || ''),
      };
    } catch {
      return { isSafe: true, reason: '' };
    }
  }
}
