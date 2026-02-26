import { validateToxicIngredients, validateAAFCOStandards } from './nutrition-utils';

interface PortionSize {
  type: 'single' | 'daily' | '3day' | 'weekly';
  multiplier: number;
  days: number;
  label: string;
}

interface RecipeGenerationParams {
  dogName: string;
  dogWeight: number;
  lifeStage: string;
  dailyCalories: number;
  nutritionPhilosophy?: string;
  allergies: string[];
  healthConditions: string[];
  dietaryRestrictions: string[];
  kibbleNutrition: {
    protein: number;
    fat: number;
    fiber: number;
    calcium?: number;
    phosphorus?: number;
  };
  portionSize?: PortionSize;
  ayurvedicDosha?: 'vata' | 'pitta' | 'kapha';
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
  holisticApplied?: {
    ayurvedicDosha?: string;
    doshaDescription?: string;
    ingredientPrinciples?: string[];
  };
}

// Creative recipe name generator
function generateRecipeName(philosophy?: string): string {
  const adjectives = ['Wholesome', 'Hearty', 'Nutritious', 'Balanced', 'Gourmet', 'Premium', 'Delicious'];
  const themes = ['Bowl', 'Feast', 'Delight', 'Medley', 'Blend', 'Mix', 'Meal'];
  
  let prefix = adjectives[Math.floor(Math.random() * adjectives.length)];
  
  if (philosophy === 'High-Protein') {
    prefix = 'Protein-Packed';
  } else if (philosophy === 'Low-Fat') {
    prefix = 'Lean & Light';
  } else if (philosophy === 'Grain-Free') {
    prefix = 'Grain-Free';
  }
  
  const suffix = themes[Math.floor(Math.random() * themes.length)];
  return `${prefix} ${suffix}`;
}

// Main recipe generator
export function generateRecipe(params: RecipeGenerationParams): GeneratedRecipe | { error: string } {
  try {
    // Validate AAFCO standards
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

    // Get portion multiplier (default to single meal if not provided)
    const portionMultiplier = params.portionSize?.multiplier ?? 1;
    const portionType = params.portionSize?.type ?? 'single';

    // Generate base ingredients based on calorie needs and nutrition philosophy
    const baseIngredients = generateIngredients(params);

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

    // Generate instructions with batch-specific guidance
    const instructions = generateInstructions(scaledIngredients, portionType);

    // Generate supplement recommendations
    const supplements = generateSupplements(params);

    // Calculate nutrition summary (per serving)
    const nutritionSummary = {
      protein: params.kibbleNutrition.protein,
      fat: params.kibbleNutrition.fat,
      fiber: params.kibbleNutrition.fiber,
      calcium: params.kibbleNutrition.calcium ?? 1.2,
      phosphorus: params.kibbleNutrition.phosphorus ?? 1.0,
      calories: params.dailyCalories,
    };

    // Generate transition guide
    const transitionGuide = generateTransitionGuide();

    // Calculate serving size
    const servingSize = calculateServingSize(params.dogWeight, params.dailyCalories);

    // Generate portion info
    const portionInfo = generatePortionInfo(params.portionSize, params.dailyCalories);

    // Generate holistic applied info
    const holisticApplied = generateHolisticApplied(params.ayurvedicDosha);

    return {
      name: generateRecipeName(params.nutritionPhilosophy),
      ingredients: scaledIngredients,
      instructions,
      nutritionSummary,
      supplements,
      servingSize,
      transitionGuide,
      portionInfo,
      holisticApplied,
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

function generateIngredients(params: RecipeGenerationParams) {
  const ingredients: Array<{ name: string; amount: string; notes?: string }> = [];
  
  // Calculate portions based on calorie needs
  const caloriesPerDay = params.dailyCalories;
  const dosha = params.ayurvedicDosha;
  
  // DEBUG: Log dosha selection
  console.log('=== RECIPE GENERATOR DEBUG ===');
  console.log('Generating ingredients for dosha:', dosha || 'NONE (standard recipe)');
  console.log('================================');
  
  // 40% protein sources - customized by dosha
  const proteinCalories = caloriesPerDay * 0.4;
  let proteinSource = 'chicken breast';
  let proteinNotes = 'Lean, cooked';
  
  // Ayurvedic dosha-based protein selection
  if (dosha === 'pitta') {
    // Pitta: Cooling proteins - turkey is best, avoid chicken/beef/lamb
    proteinSource = 'lean ground turkey';
    proteinNotes = 'Cooling protein for Pitta balance';
  } else if (dosha === 'vata') {
    // Vata: Warming, grounding proteins
    proteinSource = 'chicken breast';
    proteinNotes = 'Warming protein for Vata grounding';
  } else if (dosha === 'kapha') {
    // Kapha: Light, lean proteins
    proteinSource = 'lean ground turkey';
    proteinNotes = 'Light protein for Kapha balance';
  } else if (params.nutritionPhilosophy === 'High-Protein') {
    proteinSource = 'lean ground turkey';
  }
  
  // Check for allergies after dosha selection
  if (params.allergies?.some?.(a => a?.toLowerCase?.()?.includes?.('chicken')) && proteinSource.includes('chicken')) {
    proteinSource = dosha === 'pitta' ? 'lean ground turkey' : 'lean ground beef';
  }
  if (params.allergies?.some?.(a => a?.toLowerCase?.()?.includes?.('turkey')) && proteinSource.includes('turkey')) {
    proteinSource = dosha === 'pitta' ? 'white fish fillet' : 'lean ground beef';
  }
  
  const proteinOunces = Math.round((proteinCalories / 165) * 10) / 10; // ~165 cal per 4oz
  ingredients.push({
    name: proteinSource,
    amount: `${proteinOunces} oz`,
    notes: proteinNotes,
  });
  
  // 30% vegetables - customized by dosha
  const isGrainFree = params.nutritionPhilosophy === 'Grain-Free';
  
  if (dosha === 'pitta') {
    // Pitta: Cooling vegetables - leafy greens, zucchini, cucumber
    ingredients.push({
      name: 'zucchini',
      amount: `${Math.round(params.dogWeight * 0.15 * 10) / 10} oz`,
      notes: 'Cooling vegetable for Pitta',
    });
    ingredients.push({
      name: 'spinach',
      amount: `${Math.round(params.dogWeight * 0.1 * 10) / 10} oz`,
      notes: 'Leafy green - bitter taste balances Pitta',
    });
    ingredients.push({
      name: 'green beans',
      amount: `${Math.round(params.dogWeight * 0.08 * 10) / 10} oz`,
      notes: 'Astringent taste for Pitta balance',
    });
  } else if (dosha === 'vata') {
    // Vata: Warming, grounding vegetables
    ingredients.push({
      name: 'sweet potato',
      amount: `${Math.round(params.dogWeight * 0.15 * 10) / 10} oz`,
      notes: 'Grounding and warming for Vata',
    });
    ingredients.push({
      name: 'carrots',
      amount: `${Math.round(params.dogWeight * 0.1 * 10) / 10} oz`,
      notes: 'Sweet taste grounds Vata',
    });
    ingredients.push({
      name: 'pumpkin puree',
      amount: `${Math.round(params.dogWeight * 0.08 * 10) / 10} oz`,
      notes: 'Warming and nourishing',
    });
  } else if (dosha === 'kapha') {
    // Kapha: Light, stimulating vegetables
    ingredients.push({
      name: 'broccoli',
      amount: `${Math.round(params.dogWeight * 0.15 * 10) / 10} oz`,
      notes: 'Light vegetable for Kapha',
    });
    ingredients.push({
      name: 'spinach',
      amount: `${Math.round(params.dogWeight * 0.1 * 10) / 10} oz`,
      notes: 'Bitter taste reduces Kapha',
    });
    ingredients.push({
      name: 'green beans',
      amount: `${Math.round(params.dogWeight * 0.08 * 10) / 10} oz`,
      notes: 'Astringent taste balances Kapha',
    });
  } else {
    // Default vegetables
    ingredients.push({
      name: 'sweet potato',
      amount: `${Math.round(params.dogWeight * 0.15 * 10) / 10} oz`,
      notes: 'Cooked and mashed',
    });
    ingredients.push({
      name: 'carrots',
      amount: `${Math.round(params.dogWeight * 0.1 * 10) / 10} oz`,
      notes: 'Cooked and chopped',
    });
    ingredients.push({
      name: 'green beans',
      amount: `${Math.round(params.dogWeight * 0.08 * 10) / 10} oz`,
      notes: 'Steamed',
    });
  }
  
  // 20% carbs - customized by dosha
  if (dosha === 'pitta') {
    // Pitta: Cooling grains - barley is best
    ingredients.push({
      name: 'barley',
      amount: `${Math.round(params.dogWeight * 0.2 * 10) / 10} oz`,
      notes: 'Cooling grain for Pitta - cooked',
    });
  } else if (dosha === 'vata') {
    // Vata: Warming grains - rice
    if (!isGrainFree) {
      ingredients.push({
        name: 'white rice',
        amount: `${Math.round(params.dogWeight * 0.2 * 10) / 10} oz`,
        notes: 'Easy to digest, warming for Vata',
      });
    } else {
      ingredients.push({
        name: 'pumpkin puree',
        amount: `${Math.round(params.dogWeight * 0.15 * 10) / 10} oz`,
        notes: 'Grain-free warming option',
      });
    }
  } else if (dosha === 'kapha') {
    // Kapha: Light grains - barley, or skip grains
    if (!isGrainFree) {
      ingredients.push({
        name: 'barley',
        amount: `${Math.round(params.dogWeight * 0.15 * 10) / 10} oz`,
        notes: 'Light grain for Kapha - cooked',
      });
    } else {
      ingredients.push({
        name: 'butternut squash',
        amount: `${Math.round(params.dogWeight * 0.1 * 10) / 10} oz`,
        notes: 'Light grain-free option',
      });
    }
  } else if (!isGrainFree) {
    ingredients.push({
      name: 'brown rice',
      amount: `${Math.round(params.dogWeight * 0.2 * 10) / 10} oz`,
      notes: 'Cooked',
    });
  } else {
    ingredients.push({
      name: 'pumpkin puree',
      amount: `${Math.round(params.dogWeight * 0.15 * 10) / 10} oz`,
      notes: 'Plain, no spices',
    });
  }
  
  // 10% healthy fats - customized by dosha
  if (params.nutritionPhilosophy !== 'Low-Fat') {
    if (dosha === 'pitta') {
      // Pitta: Cooling oils - coconut oil
      ingredients.push({
        name: 'coconut oil',
        amount: '1 tsp',
        notes: 'Cooling fat for Pitta balance',
      });
    } else if (dosha === 'vata') {
      // Vata: Warming, nourishing oils
      ingredients.push({
        name: 'olive oil',
        amount: '1 tsp',
        notes: 'Nourishing fat for Vata',
      });
    } else if (dosha === 'kapha') {
      // Kapha: Minimal fats, stimulating
      ingredients.push({
        name: 'fish oil',
        amount: '0.5 tsp',
        notes: 'Light omega-3s - use sparingly for Kapha',
      });
    } else {
      ingredients.push({
        name: 'fish oil',
        amount: '1 tsp',
        notes: 'For omega-3 fatty acids',
      });
    }
  }
  
  // Add dosha-specific spices/supplements
  if (dosha === 'kapha') {
    ingredients.push({
      name: 'turmeric',
      amount: '1/4 tsp',
      notes: 'Stimulating spice - balances Kapha',
    });
  }
  
  return ingredients;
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

// Generate holistic applied metadata
function generateHolisticApplied(dosha?: 'vata' | 'pitta' | 'kapha'): GeneratedRecipe['holisticApplied'] {
  if (!dosha) {
    return undefined;
  }

  const doshaInfo: Record<string, { description: string; principles: string[] }> = {
    pitta: {
      description: 'Pitta (Fire/Water) - This recipe uses COOLING ingredients to balance heat and inflammation',
      principles: [
        '🧊 Cooling protein: Turkey instead of heating chicken/beef',
        '🥬 Cooling vegetables: Zucchini, spinach, green beans',
        '🌾 Cooling grain: Barley (balances excess heat)',
        '🥥 Cooling fat: Coconut oil (reduces Pitta fire)',
        '❄️ Overall thermal nature: Cooling to pacify Pitta'
      ]
    },
    vata: {
      description: 'Vata (Air/Space) - This recipe uses WARMING, GROUNDING ingredients to calm nervous energy',
      principles: [
        '🔥 Warming protein: Chicken (grounding and nourishing)',
        '🍠 Grounding vegetables: Sweet potato, carrots, pumpkin',
        '🍚 Easy-to-digest grain: White rice (gentle on sensitive digestion)',
        '🫒 Nourishing fat: Olive oil (builds strength)',
        '☀️ Overall thermal nature: Warming to pacify Vata'
      ]
    },
    kapha: {
      description: 'Kapha (Earth/Water) - This recipe uses LIGHT, STIMULATING ingredients to boost metabolism',
      principles: [
        '🪶 Light protein: Lean turkey (easy to digest)',
        '🥦 Stimulating vegetables: Broccoli, spinach, green beans',
        '🌾 Light grain: Barley (minimal, or grain-free)',
        '🐟 Minimal fat: Fish oil only (omega-3s without excess)',
        '🌶️ Metabolic booster: Turmeric (stimulates digestion)',
        '💨 Overall thermal nature: Light and dry to pacify Kapha'
      ]
    }
  };

  const info = doshaInfo[dosha];
  return {
    ayurvedicDosha: dosha.charAt(0).toUpperCase() + dosha.slice(1),
    doshaDescription: info.description,
    ingredientPrinciples: info.principles
  };
}