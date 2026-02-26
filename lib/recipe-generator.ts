import { validateToxicIngredients, validateAAFCOStandards } from './nutrition-utils';

interface PortionSize {
  type: 'single' | 'daily' | '3day' | 'weekly';
  multiplier: number;
  days: number;
  label: string;
}

type RecipeType = 'regular' | 'dessert' | 'birthday_cake';

interface RecipeGenerationParams {
  dogName: string;
  dogWeight: number;
  lifeStage: string;
  dailyCalories: number;
  nutritionPhilosophy?: string;
  allergies: string[];
  healthConditions: string[];
  dietaryRestrictions: string[];
  dislikes?: string[];
  activityLevel?: string;
  recipeType?: RecipeType;
  kibbleNutrition: {
    protein: number;
    fat: number;
    fiber: number;
    calcium?: number;
    phosphorus?: number;
  };
  portionSize?: PortionSize;
}

interface GeneratedRecipe {
  name: string;
  ingredients: Array<{ name: string; amount: string; notes?: string }>;
  instructions: string[];
  nutritionSummary: {
    protein: number;
    fat: number;
    fiber: number;
    calcium: number;
    phosphorus: number;
    calories: number;
  };
  supplements: Array<{
    name: string;
    amount: string;
    reason: string;
    affiliateLinks: Array<{ retailer: string; url: string }>;
  }>;
  servingSize: string;
  transitionGuide: Array<{ day: string; kibble: string; homemade: string; notes: string }>;
  portionInfo?: {
    type: string;
    label: string;
    totalServings: number;
    mealsPerDay: number;
    days: number;
    storageInstructions: string;
    reheatingInstructions: string;
  };
}

// Ingredient database with alternatives
const PROTEIN_SOURCES = [
  { name: 'chicken breast', tags: ['chicken', 'poultry'], calories: 165, protein: 31, fat: 3.6 },
  { name: 'ground turkey', tags: ['turkey', 'poultry'], calories: 149, protein: 27, fat: 3 },
  { name: 'lean ground beef', tags: ['beef', 'red meat'], calories: 176, protein: 26, fat: 8 },
  { name: 'salmon fillet', tags: ['fish', 'salmon', 'seafood'], calories: 208, protein: 25, fat: 12 },
  { name: 'white fish (cod)', tags: ['fish', 'cod', 'seafood'], calories: 82, protein: 18, fat: 0.7 },
  { name: 'lamb', tags: ['lamb', 'red meat'], calories: 250, protein: 25, fat: 17 },
  { name: 'pork tenderloin', tags: ['pork'], calories: 143, protein: 26, fat: 4 },
  { name: 'duck', tags: ['duck', 'poultry'], calories: 201, protein: 23, fat: 11 },
  { name: 'venison', tags: ['venison', 'game'], calories: 158, protein: 30, fat: 3 },
  { name: 'eggs', tags: ['eggs'], calories: 155, protein: 13, fat: 11 },
];

const VEGETABLES = [
  { name: 'sweet potato', tags: ['potato'], lowGI: true },
  { name: 'carrots', tags: ['carrots'], lowGI: true },
  { name: 'green beans', tags: ['beans'], lowGI: true },
  { name: 'peas', tags: ['peas', 'legumes'], lowGI: true },
  { name: 'zucchini', tags: ['zucchini', 'squash'], lowGI: true },
  { name: 'spinach', tags: ['spinach', 'leafy greens'], lowGI: true },
  { name: 'broccoli', tags: ['broccoli'], lowGI: true },
  { name: 'pumpkin', tags: ['pumpkin', 'squash'], lowGI: true },
  { name: 'butternut squash', tags: ['squash'], lowGI: true },
  { name: 'cauliflower', tags: ['cauliflower'], lowGI: true },
];

const CARBS = [
  { name: 'brown rice', tags: ['rice', 'grain'], grainFree: false },
  { name: 'white rice', tags: ['rice', 'grain'], grainFree: false },
  { name: 'quinoa', tags: ['quinoa'], grainFree: false },
  { name: 'oatmeal', tags: ['oats', 'grain'], grainFree: false },
  { name: 'sweet potato', tags: ['potato'], grainFree: true },
  { name: 'pumpkin puree', tags: ['pumpkin'], grainFree: true },
  { name: 'butternut squash', tags: ['squash'], grainFree: true },
];

const TREAT_INGREDIENTS = [
  { name: 'peanut butter (xylitol-free)', tags: ['peanut', 'nut'], type: 'treat' },
  { name: 'banana', tags: ['banana', 'fruit'], type: 'treat' },
  { name: 'blueberries', tags: ['berry', 'fruit'], type: 'treat' },
  { name: 'apple (no seeds)', tags: ['apple', 'fruit'], type: 'treat' },
  { name: 'pumpkin puree', tags: ['pumpkin'], type: 'treat' },
  { name: 'plain yogurt', tags: ['dairy', 'yogurt'], type: 'treat' },
  { name: 'carrots', tags: ['carrots'], type: 'treat' },
  { name: 'watermelon (seedless)', tags: ['watermelon', 'fruit'], type: 'treat' },
];

const CAKE_INGREDIENTS = [
  { name: 'whole wheat flour', tags: ['wheat', 'grain'], type: 'cake', grainFree: false },
  { name: 'oat flour', tags: ['oats', 'grain'], type: 'cake', grainFree: false },
  { name: 'coconut flour', tags: ['coconut'], type: 'cake', grainFree: true },
  { name: 'peanut butter (xylitol-free)', tags: ['peanut', 'nut'], type: 'cake' },
  { name: 'banana', tags: ['banana', 'fruit'], type: 'cake' },
  { name: 'eggs', tags: ['eggs'], type: 'cake' },
  { name: 'plain greek yogurt', tags: ['dairy', 'yogurt'], type: 'frosting' },
  { name: 'cream cheese', tags: ['dairy', 'cheese'], type: 'frosting' },
  { name: 'honey', tags: ['honey'], type: 'sweetener' },
  { name: 'unsweetened applesauce', tags: ['apple'], type: 'cake' },
];

// Check if ingredient is safe (not in allergies or dislikes)
function isIngredientSafe(ingredientTags: string[], allergies: string[], dislikes: string[] = []): boolean {
  const allRestrictions = [...allergies, ...dislikes].map(a => a.toLowerCase());
  return !ingredientTags.some(tag => 
    allRestrictions.some(restriction => 
      tag.toLowerCase().includes(restriction) || restriction.includes(tag.toLowerCase())
    )
  );
}

// Get safe protein source considering allergies
function getSafeProtein(allergies: string[], healthConditions: string[], dislikes: string[] = []): typeof PROTEIN_SOURCES[0] | null {
  // Check for conditions that require specific protein types
  const hasKidneyDisease = healthConditions.some(c => c.toLowerCase().includes('kidney'));
  const hasPancreatitis = healthConditions.some(c => c.toLowerCase().includes('pancreatitis'));
  
  let candidates = PROTEIN_SOURCES.filter(p => isIngredientSafe(p.tags, allergies, dislikes));
  
  // For pancreatitis, prefer low-fat proteins
  if (hasPancreatitis) {
    candidates = candidates.filter(p => p.fat < 5);
    if (candidates.length === 0) {
      candidates = PROTEIN_SOURCES.filter(p => isIngredientSafe(p.tags, allergies, dislikes) && p.fat < 10);
    }
  }
  
  // For kidney disease, prefer moderate protein options
  if (hasKidneyDisease) {
    candidates = candidates.filter(p => p.protein < 28);
    if (candidates.length === 0) {
      candidates = PROTEIN_SOURCES.filter(p => isIngredientSafe(p.tags, allergies, dislikes));
    }
  }
  
  return candidates.length > 0 ? candidates[Math.floor(Math.random() * candidates.length)] : null;
}

// Creative recipe name generator with recipe type awareness
function generateRecipeName(params: RecipeGenerationParams): string {
  const { recipeType, dogName, nutritionPhilosophy, healthConditions } = params;
  
  if (recipeType === 'birthday_cake') {
    const cakeNames = [
      `${dogName}'s Birthday Pupcake`,
      `Celebration Cake for ${dogName}`,
      `${dogName}'s Special Day Cake`,
      'Pawfect Birthday Delight',
      'Woof-tastic Birthday Cake',
    ];
    return cakeNames[Math.floor(Math.random() * cakeNames.length)];
  }
  
  if (recipeType === 'dessert') {
    const treatNames = [
      `${dogName}'s Special Treats`,
      'Pawsitively Yummy Bites',
      'Healthy Reward Treats',
      'Tail-Wagging Snacks',
      'Good Boy/Girl Goodies',
    ];
    return treatNames[Math.floor(Math.random() * treatNames.length)];
  }
  
  // Regular meal names
  const adjectives = ['Wholesome', 'Hearty', 'Nutritious', 'Balanced', 'Gourmet', 'Premium', 'Delicious'];
  const themes = ['Bowl', 'Feast', 'Delight', 'Medley', 'Blend', 'Mix', 'Meal'];
  
  let prefix = adjectives[Math.floor(Math.random() * adjectives.length)];
  
  // Health-conscious naming
  const hasKidneyDisease = healthConditions?.some(c => c.toLowerCase().includes('kidney'));
  const hasPancreatitis = healthConditions?.some(c => c.toLowerCase().includes('pancreatitis'));
  const hasDiabetes = healthConditions?.some(c => c.toLowerCase().includes('diabetes'));
  
  if (hasKidneyDisease) {
    prefix = 'Kidney-Friendly';
  } else if (hasPancreatitis) {
    prefix = 'Low-Fat Gentle';
  } else if (hasDiabetes) {
    prefix = 'Glycemic-Balanced';
  } else if (nutritionPhilosophy === 'High-Protein') {
    prefix = 'Protein-Packed';
  } else if (nutritionPhilosophy === 'Low-Fat') {
    prefix = 'Lean & Light';
  } else if (nutritionPhilosophy === 'Grain-Free') {
    prefix = 'Grain-Free';
  }
  
  const suffix = themes[Math.floor(Math.random() * themes.length)];
  return `${dogName}'s ${prefix} ${suffix}`;
}

// Main recipe generator
export function generateRecipe(params: RecipeGenerationParams): GeneratedRecipe | { error: string } {
  try {
    const recipeType = params.recipeType ?? 'regular';
    
    // Only validate AAFCO for regular meals
    if (recipeType === 'regular') {
      const aafcoValidation = validateAAFCOStandards({
        protein: params.kibbleNutrition.protein,
        fat: params.kibbleNutrition.fat,
        calcium: params.kibbleNutrition.calcium,
        phosphorus: params.kibbleNutrition.phosphorus,
        lifeStage: params.lifeStage,
      });

      if (!aafcoValidation.isValid) {
        return {
          error: `AAFCO Standards Not Met: ${aafcoValidation.errors.join(', ')}`,
        };
      }
    }

    // Get portion multiplier (default to single meal if not provided)
    const portionMultiplier = params.portionSize?.multiplier ?? 1;
    const portionType = params.portionSize?.type ?? 'single';

    // Generate ingredients based on recipe type
    let baseIngredients: Array<{ name: string; amount: string; notes?: string }>;
    let instructions: string[];
    let nutritionSummary: GeneratedRecipe['nutritionSummary'];
    let supplements: GeneratedRecipe['supplements'];
    
    if (recipeType === 'birthday_cake') {
      baseIngredients = generateBirthdayCakeIngredients(params);
      instructions = generateBirthdayCakeInstructions(params);
      // Cakes have different nutrition profile
      nutritionSummary = {
        protein: 8,
        fat: 10,
        fiber: 2,
        calcium: 0.5,
        phosphorus: 0.4,
        calories: Math.round(params.dailyCalories * 0.25), // Treat calories
      };
      supplements = []; // No supplements for treats
    } else if (recipeType === 'dessert') {
      baseIngredients = generateTreatIngredients(params);
      instructions = generateTreatInstructions(params);
      nutritionSummary = {
        protein: 5,
        fat: 8,
        fiber: 3,
        calcium: 0.3,
        phosphorus: 0.2,
        calories: Math.round(params.dailyCalories * 0.1), // Small treat portion
      };
      supplements = [];
    } else {
      baseIngredients = generateMealIngredients(params);
      instructions = generateInstructions(baseIngredients, portionType);
      nutritionSummary = {
        protein: params.kibbleNutrition.protein,
        fat: params.kibbleNutrition.fat,
        fiber: params.kibbleNutrition.fiber,
        calcium: params.kibbleNutrition.calcium ?? 1.2,
        phosphorus: params.kibbleNutrition.phosphorus ?? 1.0,
        calories: params.dailyCalories,
      };
      supplements = generateSupplements(params);
    }

    // Scale ingredients based on portion size
    const scaledIngredients = scaleIngredients(baseIngredients, portionMultiplier);

    // Validate for toxic ingredients
    const ingredientNames = scaledIngredients.map(i => i.name);
    const toxicCheck = validateToxicIngredients(ingredientNames);

    if (!toxicCheck.isSafe) {
      return {
        error: `DANGEROUS: Recipe contains toxic ingredients: ${toxicCheck.toxicFound.join(', ')}. This recipe cannot be generated.`,
      };
    }

    // Generate transition guide (only for regular meals)
    const transitionGuide = recipeType === 'regular' ? generateTransitionGuide() : [];

    // Calculate serving size
    const servingSize = recipeType === 'regular' 
      ? calculateServingSize(params.dogWeight, params.dailyCalories)
      : recipeType === 'birthday_cake' 
        ? '1 small slice per 20 lbs body weight'
        : '2-3 small treats per day';

    // Generate portion info
    const portionInfo = generatePortionInfo(params.portionSize, params.dailyCalories);

    return {
      name: generateRecipeName(params),
      ingredients: scaledIngredients,
      instructions,
      nutritionSummary,
      supplements,
      servingSize,
      transitionGuide,
      portionInfo,
    };
  } catch (error) {
    return {
      error: `Recipe generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

// Scale ingredient amounts based on portion multiplier
function scaleIngredients(
  ingredients: Array<{ name: string; amount: string; notes?: string }>,
  multiplier: number
): Array<{ name: string; amount: string; notes?: string }> {
  return ingredients.map(ingredient => {
    const scaledAmount = scaleAmount(ingredient.amount, multiplier);
    return {
      ...ingredient,
      amount: scaledAmount,
    };
  });
}

// Parse and scale an amount string
function scaleAmount(amount: string, multiplier: number): string {
  // Parse numeric value from amount string
  const match = amount.match(/^([\d.]+)\s*(.*)$/);
  if (!match) return amount;

  const value = parseFloat(match[1]);
  const unit = match[2];

  if (isNaN(value)) return amount;

  const scaledValue = value * multiplier;

  // Format the scaled value nicely
  if (scaledValue >= 16 && unit === 'oz') {
    // Convert to pounds for large quantities
    const pounds = scaledValue / 16;
    return `${pounds.toFixed(1)} lbs`;
  }

  if (unit === 'tsp' && scaledValue >= 3) {
    // Convert to tablespoons
    const tbsp = scaledValue / 3;
    return `${tbsp.toFixed(1)} tbsp`;
  }

  if (unit === 'tbsp' && scaledValue >= 4) {
    // Convert to cups for very large quantities
    const cups = scaledValue / 16;
    if (cups >= 0.25) {
      return `${cups.toFixed(2)} cups`;
    }
  }

  // Round to reasonable precision
  const formattedValue = scaledValue >= 10 ? Math.round(scaledValue) : Math.round(scaledValue * 10) / 10;
  return `${formattedValue} ${unit}`;
}

// Generate portion info based on portion size
function generatePortionInfo(portionSize?: PortionSize, dailyCalories?: number): GeneratedRecipe['portionInfo'] {
  if (!portionSize) {
    return {
      type: 'single',
      label: '🍽️ Single Meal',
      totalServings: 1,
      mealsPerDay: 2,
      days: 0,
      storageInstructions: 'Serve immediately or refrigerate for up to 24 hours.',
      reheatingInstructions: 'Serve at room temperature.',
    };
  }

  const mealsPerDay = 2; // Standard assumption: 2 meals per day
  let totalServings: number;
  let storageInstructions: string;
  let reheatingInstructions: string;

  switch (portionSize.type) {
    case 'single':
      totalServings = 1;
      storageInstructions = 'Serve immediately or refrigerate for up to 24 hours.';
      reheatingInstructions = 'Serve at room temperature.';
      break;
    case 'daily':
      totalServings = Math.round(portionSize.multiplier);
      storageInstructions = 'Store in an airtight container in the refrigerator. Use within 24 hours.';
      reheatingInstructions = 'Remove from fridge 15 minutes before serving. Serve at room temperature or slightly warmed.';
      break;
    case '3day':
      totalServings = Math.round(portionSize.multiplier);
      storageInstructions = 'Divide into meal-sized portions and store in airtight containers. Refrigerate and use within 3-4 days.';
      reheatingInstructions = 'Remove from fridge 15 minutes before serving. Can be gently warmed in microwave for 10-15 seconds if desired.';
      break;
    case 'weekly':
      totalServings = Math.round(portionSize.multiplier);
      storageInstructions = 'Divide into meal-sized portions. Refrigerate portions for days 1-3. Freeze remaining portions in freezer-safe containers for up to 3 months. Thaw overnight in refrigerator before serving.';
      reheatingInstructions = 'For frozen portions: thaw overnight in refrigerator. Serve at room temperature or warm gently. Never microwave directly from frozen.';
      break;
    default:
      totalServings = 1;
      storageInstructions = 'Store in refrigerator for up to 3 days.';
      reheatingInstructions = 'Serve at room temperature.';
  }

  return {
    type: portionSize.type,
    label: portionSize.label,
    totalServings,
    mealsPerDay,
    days: portionSize.days,
    storageInstructions,
    reheatingInstructions,
  };
}

// Generate ingredients for regular meals
function generateMealIngredients(params: RecipeGenerationParams) {
  const ingredients: Array<{ name: string; amount: string; notes?: string }> = [];
  const allergies = params.allergies ?? [];
  const dislikes = params.dislikes ?? [];
  const healthConditions = params.healthConditions ?? [];
  
  // Check health conditions for dietary modifications
  const hasKidneyDisease = healthConditions.some(c => c.toLowerCase().includes('kidney'));
  const hasPancreatitis = healthConditions.some(c => c.toLowerCase().includes('pancreatitis'));
  const hasDiabetes = healthConditions.some(c => c.toLowerCase().includes('diabetes'));
  const isGrainFree = params.nutritionPhilosophy === 'Grain-Free' || 
    params.dietaryRestrictions?.some(r => r.toLowerCase().includes('grain'));
  const isLowFat = params.nutritionPhilosophy === 'Low-Fat' || hasPancreatitis;
  
  // Calculate portions based on calorie needs
  const caloriesPerDay = params.dailyCalories;
  
  // Adjust protein ratio based on health conditions
  let proteinRatio = 0.4; // Default 40% protein
  if (hasKidneyDisease) {
    proteinRatio = 0.25; // Lower protein for kidney disease
  } else if (params.nutritionPhilosophy === 'High-Protein') {
    proteinRatio = 0.5;
  }
  
  const proteinCalories = caloriesPerDay * proteinRatio;
  
  // Get safe protein source
  const protein = getSafeProtein(allergies, healthConditions, dislikes);
  if (!protein) {
    // Fallback if no safe protein found
    throw new Error('No safe protein source available for this dog\'s dietary restrictions');
  }
  
  const proteinOunces = Math.round((proteinCalories / protein.calories) * 4 * 10) / 10;
  let proteinNotes = 'Fully cooked, no seasoning';
  if (hasKidneyDisease) {
    proteinNotes = 'Fully cooked, no seasoning - moderate portion for kidney health';
  } else if (hasPancreatitis) {
    proteinNotes = 'Fully cooked, all visible fat removed';
  }
  
  ingredients.push({
    name: protein.name,
    amount: `${proteinOunces} oz`,
    notes: proteinNotes,
  });
  
  // Add vegetables (30%)
  const safeVeggies = VEGETABLES.filter(v => isIngredientSafe(v.tags, allergies, dislikes));
  const selectedVeggies = shuffleArray(safeVeggies).slice(0, 3);
  
  selectedVeggies.forEach((veggie, index) => {
    const vegAmount = Math.round(params.dogWeight * (0.15 - index * 0.03) * 10) / 10;
    ingredients.push({
      name: veggie.name,
      amount: `${vegAmount} oz`,
      notes: 'Cooked and cut into small pieces',
    });
  });
  
  // Add carbs (20%)
  const safeCarbs = CARBS.filter(c => 
    isIngredientSafe(c.tags, allergies, dislikes) && 
    (isGrainFree ? c.grainFree : true)
  );
  
  if (safeCarbs.length > 0) {
    const carb = safeCarbs[Math.floor(Math.random() * safeCarbs.length)];
    const carbAmount = Math.round(params.dogWeight * 0.15 * 10) / 10;
    let carbNotes = 'Cooked until soft';
    
    if (hasDiabetes && !carb.grainFree) {
      carbNotes = 'Cooked - serve in moderation for blood sugar control';
    }
    
    ingredients.push({
      name: carb.name,
      amount: `${carbAmount} oz`,
      notes: carbNotes,
    });
  }
  
  // Add healthy fats (unless low-fat diet)
  if (!isLowFat) {
    const fatOptions = [
      { name: 'fish oil', amount: '1 tsp', notes: 'For omega-3 fatty acids' },
      { name: 'olive oil', amount: '1 tsp', notes: 'Extra virgin, for healthy fats' },
      { name: 'coconut oil', amount: '0.5 tsp', notes: 'Unrefined, for medium-chain triglycerides' },
    ];
    const safeFats = fatOptions.filter(f => isIngredientSafe([f.name], allergies, dislikes));
    if (safeFats.length > 0) {
      const fat = safeFats[Math.floor(Math.random() * safeFats.length)];
      ingredients.push(fat);
    }
  }
  
  return ingredients;
}

// Generate treat/dessert ingredients
function generateTreatIngredients(params: RecipeGenerationParams) {
  const ingredients: Array<{ name: string; amount: string; notes?: string }> = [];
  const allergies = params.allergies ?? [];
  const dislikes = params.dislikes ?? [];
  
  const safeTreats = TREAT_INGREDIENTS.filter(t => isIngredientSafe(t.tags, allergies, dislikes));
  const selectedTreats = shuffleArray(safeTreats).slice(0, 3);
  
  // Scale amounts based on dog size (small dogs get smaller treats)
  const sizeMultiplier = params.dogWeight < 20 ? 0.5 : params.dogWeight < 50 ? 1 : 1.5;
  
  selectedTreats.forEach((treat, index) => {
    let amount = '2 tbsp';
    if (index === 0) amount = `${Math.round(3 * sizeMultiplier)} tbsp`;
    if (index === 1) amount = `${Math.round(2 * sizeMultiplier)} tbsp`;
    if (index === 2) amount = `${Math.round(1 * sizeMultiplier)} tbsp`;
    
    ingredients.push({
      name: treat.name,
      amount,
      notes: 'Fresh and clean',
    });
  });
  
  // Add binding agent
  const safeFlours = [
    { name: 'oat flour', tags: ['oats'], amount: '0.5 cup' },
    { name: 'coconut flour', tags: ['coconut'], amount: '0.25 cup' },
  ].filter(f => isIngredientSafe(f.tags, allergies, dislikes));
  
  if (safeFlours.length > 0) {
    const flour = safeFlours[0];
    ingredients.push({
      name: flour.name,
      amount: flour.amount,
      notes: 'For binding treats together',
    });
  }
  
  return ingredients;
}

// Generate birthday cake ingredients
function generateBirthdayCakeIngredients(params: RecipeGenerationParams) {
  const ingredients: Array<{ name: string; amount: string; notes?: string }> = [];
  const allergies = params.allergies ?? [];
  const dislikes = params.dislikes ?? [];
  const isGrainFree = params.nutritionPhilosophy === 'Grain-Free' || 
    params.dietaryRestrictions?.some(r => r.toLowerCase().includes('grain'));
  
  // Cake base
  const safeFlours = CAKE_INGREDIENTS.filter(i => 
    i.type === 'cake' && 
    i.tags.some(t => t.includes('flour')) &&
    isIngredientSafe(i.tags, allergies, dislikes) &&
    (isGrainFree ? i.grainFree : true)
  );
  
  const flour = safeFlours.length > 0 ? safeFlours[0] : { name: 'coconut flour', tags: ['coconut'] };
  ingredients.push({
    name: flour.name,
    amount: '1 cup',
    notes: 'Sifted for smoother batter',
  });
  
  // Eggs for structure
  if (isIngredientSafe(['eggs'], allergies, dislikes)) {
    ingredients.push({
      name: 'eggs',
      amount: '2',
      notes: 'Room temperature',
    });
  }
  
  // Binding and moisture
  if (isIngredientSafe(['peanut', 'nut'], allergies, dislikes)) {
    ingredients.push({
      name: 'peanut butter (xylitol-free)',
      amount: '0.25 cup',
      notes: 'Unsalted, natural',
    });
  }
  
  if (isIngredientSafe(['banana', 'fruit'], allergies, dislikes)) {
    ingredients.push({
      name: 'mashed banana',
      amount: '1 medium',
      notes: 'Ripe for natural sweetness',
    });
  }
  
  if (isIngredientSafe(['apple'], allergies, dislikes)) {
    ingredients.push({
      name: 'unsweetened applesauce',
      amount: '0.25 cup',
      notes: 'For moisture',
    });
  }
  
  // Frosting
  if (isIngredientSafe(['dairy', 'yogurt'], allergies, dislikes)) {
    ingredients.push({
      name: 'plain greek yogurt',
      amount: '0.5 cup',
      notes: 'For frosting - no sugar added',
    });
  } else if (isIngredientSafe(['coconut'], allergies, dislikes)) {
    ingredients.push({
      name: 'coconut cream',
      amount: '0.5 cup',
      notes: 'Chilled, for dairy-free frosting',
    });
  }
  
  // Optional topper
  if (isIngredientSafe(['berry', 'fruit'], allergies, dislikes)) {
    ingredients.push({
      name: 'blueberries',
      amount: '0.25 cup',
      notes: 'For decoration',
    });
  }
  
  return ingredients;
}

// Shuffle array helper
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Generate treat instructions
function generateTreatInstructions(params: RecipeGenerationParams): string[] {
  return [
    'Preheat oven to 350°F (175°C). Line a baking sheet with parchment paper.',
    'In a bowl, mash or blend the fruit ingredients until smooth.',
    'Add the binding flour and mix until a dough forms.',
    'Roll dough into small balls (about 1 inch) or use cookie cutters for fun shapes.',
    'Place on prepared baking sheet, spacing them 1 inch apart.',
    'Bake for 15-20 minutes until firm and lightly golden.',
    'Let cool completely before serving.',
    `Store in an airtight container in the refrigerator for up to 1 week.`,
    `Treats should be no more than 10% of ${params.dogName}'s daily calories.`,
  ];
}

// Generate birthday cake instructions
function generateBirthdayCakeInstructions(params: RecipeGenerationParams): string[] {
  return [
    'Preheat oven to 350°F (175°C). Grease a small round cake pan or line with parchment.',
    'In a large bowl, mix the flour with the eggs until well combined.',
    'Add the mashed banana and peanut butter (if using), mix until smooth batter forms.',
    'Add applesauce for moisture and mix well.',
    'Pour batter into prepared pan and spread evenly.',
    'Bake for 25-30 minutes until a toothpick comes out clean.',
    'Let cake cool completely in pan for 10 minutes, then transfer to a wire rack.',
    'Once fully cooled, spread yogurt frosting on top and sides.',
    'Decorate with blueberries or dog-safe treats.',
    `🎉 Happy Birthday ${params.dogName}! Serve a small slice appropriate for their size.`,
    'Store leftover cake in refrigerator for up to 3 days.',
  ];
}

// Legacy function - now renamed
function generateIngredients(params: RecipeGenerationParams) {
  return generateMealIngredients(params);
}

function generateInstructions(
  ingredients: Array<{ name: string; amount: string }>,
  portionType: string = 'single'
): string[] {
  const baseInstructions = [
    'Wash your hands and clean all cooking surfaces and utensils.',
    `Cook the ${ingredients[0]?.name ?? 'protein'} thoroughly until no pink remains. Let cool and chop into bite-sized pieces.`,
    'Cook all vegetables until soft. Sweet potatoes should be mashed, carrots chopped, and green beans cut into small pieces.',
    'If using grains, cook according to package directions and let cool.',
    'In a large bowl, combine all cooked ingredients and mix thoroughly.',
    'Add fish oil or other supplements and mix well.',
  ];

  // Add batch-specific instructions
  switch (portionType) {
    case 'single':
      baseInstructions.push('Serve immediately or refrigerate for up to 24 hours.');
      baseInstructions.push('Always serve at room temperature or slightly warmed. Never serve hot food.');
      break;
    case 'daily':
      baseInstructions.push('Divide into 2-3 meal-sized portions and store in airtight containers.');
      baseInstructions.push('Refrigerate all portions. Use within 24 hours for best freshness.');
      baseInstructions.push('Remove from fridge 15 minutes before serving. Serve at room temperature.');
      break;
    case '3day':
      baseInstructions.push('Divide into 7-8 meal-sized portions and store in airtight containers.');
      baseInstructions.push('Refrigerate all portions. Use within 3-4 days.');
      baseInstructions.push('Label containers with the date prepared.');
      baseInstructions.push('Remove from fridge 15 minutes before serving. Can warm gently in microwave for 10-15 seconds if desired.');
      break;
    case 'weekly':
      baseInstructions.push('Divide into approximately 14-18 meal-sized portions.');
      baseInstructions.push('Store portions for days 1-3 in the refrigerator.');
      baseInstructions.push('Freeze remaining portions in freezer-safe containers or freezer bags. Remove excess air to prevent freezer burn.');
      baseInstructions.push('Label all containers with the date prepared and "Use by" date (freeze for up to 3 months).');
      baseInstructions.push('To thaw: Move frozen portions to refrigerator the night before serving.');
      baseInstructions.push('Never microwave directly from frozen. Always thaw first, then serve at room temperature or warm gently.');
      break;
    default:
      baseInstructions.push('Divide into meal-sized portions and store in airtight containers.');
      baseInstructions.push('Refrigerate portions for up to 3 days, or freeze for up to 3 months.');
      baseInstructions.push('Always serve at room temperature or slightly warmed. Never serve hot food.');
  }

  return baseInstructions;
}

function generateSupplements(params: RecipeGenerationParams) {
  const supplements = [
    {
      name: 'Calcium Carbonate',
      amount: `${Math.round(params.dogWeight * 50)} mg per day`,
      reason: 'Essential for bone health and proper Ca:P ratio',
      affiliateLinks: [
        { retailer: 'Chewy', url: 'https://www.chewy.com/s?query=calcium+carbonate+dogs' },
        { retailer: 'Amazon', url: 'https://www.amazon.com/s?k=calcium+carbonate+for+dogs' },
      ],
    },
    {
      name: 'Fish Oil (Omega-3)',
      amount: '1000mg per 30 lbs of body weight',
      reason: 'Supports skin, coat, joint, and heart health',
      affiliateLinks: [
        { retailer: 'Chewy', url: 'https://www.chewy.com/s?query=fish+oil+dogs' },
        { retailer: 'Amazon', url: 'https://www.amazon.com/s?k=fish+oil+for+dogs' },
      ],
    },
    {
      name: 'Multivitamin for Dogs',
      amount: 'As directed on product label',
      reason: 'Ensures complete nutrition and fills any gaps',
      affiliateLinks: [
        { retailer: 'Chewy', url: 'https://www.chewy.com/s?query=dog+multivitamin' },
        { retailer: 'Amazon', url: 'https://www.amazon.com/s?k=dog+multivitamin' },
      ],
    },
  ];
  
  return supplements;
}

function generateTransitionGuide() {
  return [
    { day: 'Days 1-2', kibble: '75%', homemade: '25%', notes: 'Monitor for any digestive upset' },
    { day: 'Days 3-4', kibble: '50%', homemade: '50%', notes: 'Watch stool consistency' },
    { day: 'Days 5-6', kibble: '25%', homemade: '75%', notes: 'Almost there!' },
    { day: 'Day 7+', kibble: '0%', homemade: '100%', notes: 'Full transition complete' },
  ];
}

function calculateServingSize(weight: number, calories: number): string {
  const cupsPerDay = Math.round((calories / 400) * 10) / 10; // rough estimate
  return `${cupsPerDay} cups per day (split into 2 meals)`;
}
