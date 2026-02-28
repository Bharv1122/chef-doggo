import { validateToxicIngredients, validateAAFCOStandards } from './nutrition-utils';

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
  kibbleNutrition: {
    protein: number;
    fat: number;
    fiber: number;
    calcium?: number;
    phosphorus?: number;
  };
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

    // Generate base ingredients based on calorie needs and nutrition philosophy
    const ingredients = generateIngredients(params);

    // Validate for toxic ingredients
    const ingredientNames = ingredients.map(i => i.name);
    const toxicCheck = validateToxicIngredients(ingredientNames);

    if (!toxicCheck.isSafe) {
      return {
        error: `DANGEROUS: Recipe contains toxic ingredients: ${toxicCheck.toxicFound.join(', ')}. This recipe cannot be generated.`,
      };
    }

    // Generate instructions
    const instructions = generateInstructions(ingredients);

    // Generate supplement recommendations
    const supplements = generateSupplements(params);

    // Calculate nutrition summary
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

    return {
      name: generateRecipeName(params.nutritionPhilosophy),
      ingredients,
      instructions,
      nutritionSummary,
      supplements,
      servingSize,
      transitionGuide,
    };
  } catch (error) {
    return {
      error: `Recipe generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

// Check if an ingredient is avoided (due to allergies or dislikes)
function isIngredientAvoided(ingredientName: string, allergies: string[], dislikes: string[] = []): boolean {
  const allRestrictions = [...allergies, ...dislikes].map(r => r.toLowerCase());
  const lowerIngredient = ingredientName.toLowerCase();
  return allRestrictions.some(restriction => 
    lowerIngredient.includes(restriction) || restriction.includes(lowerIngredient)
  );
}

// Protein options with alternatives
const PROTEIN_OPTIONS = [
  { name: 'chicken breast', keywords: ['chicken', 'poultry'] },
  { name: 'lean ground turkey', keywords: ['turkey', 'poultry'] },
  { name: 'lean ground beef', keywords: ['beef', 'red meat'] },
  { name: 'salmon fillet', keywords: ['salmon', 'fish', 'seafood'] },
  { name: 'white fish (cod)', keywords: ['fish', 'cod', 'seafood'] },
  { name: 'lamb', keywords: ['lamb'] },
  { name: 'pork tenderloin', keywords: ['pork'] },
  { name: 'venison', keywords: ['venison', 'game'] },
];

// Vegetable options
const VEGETABLE_OPTIONS = [
  { name: 'sweet potato', keywords: ['potato', 'sweet potato'] },
  { name: 'carrots', keywords: ['carrots', 'carrot'] },
  { name: 'green beans', keywords: ['green beans', 'beans'] },
  { name: 'pumpkin puree', keywords: ['pumpkin'] },
  { name: 'zucchini', keywords: ['zucchini', 'squash'] },
  { name: 'spinach', keywords: ['spinach'] },
  { name: 'broccoli', keywords: ['broccoli'] },
  { name: 'peas', keywords: ['peas'] },
];

// Carb options
const CARB_OPTIONS = [
  { name: 'brown rice', keywords: ['rice'], grainFree: false },
  { name: 'white rice', keywords: ['rice'], grainFree: false },
  { name: 'quinoa', keywords: ['quinoa'], grainFree: false },
  { name: 'oatmeal', keywords: ['oats', 'oatmeal'], grainFree: false },
  { name: 'butternut squash', keywords: ['squash'], grainFree: true },
  { name: 'pumpkin puree', keywords: ['pumpkin'], grainFree: true },
];

function generateIngredients(params: RecipeGenerationParams) {
  const ingredients: Array<{ name: string; amount: string; notes?: string }> = [];
  const allergies = params.allergies ?? [];
  const dislikes = params.dislikes ?? [];
  
  // Calculate portions based on calorie needs
  const caloriesPerDay = params.dailyCalories;
  
  // 40% protein sources - find a safe protein
  const proteinCalories = caloriesPerDay * 0.4;
  let proteinSource = PROTEIN_OPTIONS.find(p => 
    !p.keywords.some(k => isIngredientAvoided(k, allergies, dislikes))
  )?.name || 'chicken breast';
  
  // Special handling for specific nutrition philosophies
  if (params.nutritionPhilosophy === 'High-Protein' && !isIngredientAvoided('turkey', allergies, dislikes)) {
    proteinSource = 'lean ground turkey';
  }
  
  const proteinOunces = Math.round((proteinCalories / 165) * 10) / 10; // ~165 cal per 4oz
  ingredients.push({
    name: proteinSource,
    amount: `${proteinOunces} oz`,
    notes: 'Lean, cooked',
  });
  
  // 30% vegetables - select vegetables not in dislikes
  const isGrainFree = params.nutritionPhilosophy === 'Grain-Free';
  
  const safeVegetables = VEGETABLE_OPTIONS.filter(v => 
    !v.keywords.some(k => isIngredientAvoided(k, allergies, dislikes))
  );
  
  const selectedVeggies = safeVegetables.slice(0, 3);
  selectedVeggies.forEach((veggie, index) => {
    const amounts = [0.15, 0.1, 0.08];
    ingredients.push({
      name: veggie.name,
      amount: `${Math.round(params.dogWeight * amounts[index] * 10) / 10} oz`,
      notes: 'Cooked and chopped',
    });
  });
  
  // 20% carbs - respect grain-free and dislikes
  const safeCarbs = CARB_OPTIONS.filter(c => 
    !c.keywords.some(k => isIngredientAvoided(k, allergies, dislikes)) &&
    (isGrainFree ? c.grainFree : true)
  );
  
  if (safeCarbs.length > 0) {
    const selectedCarb = safeCarbs[0];
    ingredients.push({
      name: selectedCarb.name,
      amount: `${Math.round(params.dogWeight * (isGrainFree ? 0.15 : 0.2) * 10) / 10} oz`,
      notes: 'Cooked',
    });
  }
  
  // 10% healthy fats - avoid if disliked
  if (params.nutritionPhilosophy !== 'Low-Fat' && !isIngredientAvoided('fish oil', allergies, dislikes)) {
    ingredients.push({
      name: 'fish oil',
      amount: '1 tsp',
      notes: 'For omega-3 fatty acids',
    });
  } else if (params.nutritionPhilosophy !== 'Low-Fat' && !isIngredientAvoided('olive oil', allergies, dislikes)) {
    ingredients.push({
      name: 'olive oil',
      amount: '1 tsp',
      notes: 'Extra virgin, for healthy fats',
    });
  }
  
  return ingredients;
}

function generateInstructions(ingredients: Array<{ name: string; amount: string }>): string[] {
  return [
    'Wash your hands and clean all cooking surfaces and utensils.',
    `Cook the ${ingredients[0]?.name ?? 'protein'} thoroughly until no pink remains. Let cool and chop into bite-sized pieces.`,
    'Cook all vegetables until soft. Sweet potatoes should be mashed, carrots chopped, and green beans cut into small pieces.',
    'If using grains, cook according to package directions and let cool.',
    'In a large bowl, combine all cooked ingredients and mix thoroughly.',
    'Add fish oil or other supplements and mix well.',
    'Divide into meal-sized portions and store in airtight containers.',
    'Refrigerate portions for up to 3 days, or freeze for up to 3 months.',
    'Always serve at room temperature or slightly warmed. Never serve hot food.',
  ];
}

// AAFCO-based supplement database with detailed information
const SUPPLEMENT_DATABASE: Record<string, {
  name: string;
  dosagePerLb: string;
  reason: string;
  priority: number;
  affiliateLinks: Array<{ retailer: string; url: string }>;
}> = {
  calcium: {
    name: 'Calcium Carbonate',
    dosagePerLb: '25-50 mg per lb body weight daily',
    reason: 'Essential for bone health and proper Ca:P ratio (1.2:1 to 2:1) - homemade diets are almost always calcium deficient',
    priority: 1,
    affiliateLinks: [
      { retailer: 'Chewy', url: 'https://www.chewy.com/s?query=calcium+carbonate+dogs' },
      { retailer: 'Amazon', url: 'https://www.amazon.com/s?k=calcium+carbonate+for+dogs' },
    ],
  },
  vitaminD: {
    name: 'Vitamin D3 (Cholecalciferol)',
    dosagePerLb: '5-10 IU per lb body weight daily',
    reason: 'Critical for calcium absorption and bone metabolism - dogs cannot synthesize from sunlight',
    priority: 1,
    affiliateLinks: [
      { retailer: 'Chewy', url: 'https://www.chewy.com/s?query=vitamin+d+dogs' },
      { retailer: 'Amazon', url: 'https://www.amazon.com/s?k=vitamin+d3+for+dogs' },
    ],
  },
  omega3: {
    name: 'Fish Oil (EPA/DHA Omega-3)',
    dosagePerLb: '20-50 mg EPA+DHA per lb body weight daily',
    reason: 'Supports skin, coat, joint, brain, and heart health - essential fatty acids',
    priority: 1,
    affiliateLinks: [
      { retailer: 'Chewy', url: 'https://www.chewy.com/s?query=fish+oil+dogs' },
      { retailer: 'Amazon', url: 'https://www.amazon.com/s?k=fish+oil+for+dogs' },
      { retailer: 'iHerb', url: 'https://www.iherb.com/search?kw=fish+oil+dogs' },
    ],
  },
  vitaminE: {
    name: 'Vitamin E (d-alpha-tocopherol)',
    dosagePerLb: '2 IU per lb body weight daily',
    reason: 'Antioxidant that supports immune function and skin health - often low in homemade diets',
    priority: 2,
    affiliateLinks: [
      { retailer: 'Chewy', url: 'https://www.chewy.com/s?query=vitamin+e+dogs' },
      { retailer: 'Amazon', url: 'https://www.amazon.com/s?k=vitamin+e+for+dogs' },
    ],
  },
  zinc: {
    name: 'Zinc Gluconate',
    dosagePerLb: '1 mg per lb body weight daily',
    reason: 'Supports skin health, immune function, and wound healing - commonly deficient in homemade diets',
    priority: 2,
    affiliateLinks: [
      { retailer: 'Chewy', url: 'https://www.chewy.com/s?query=zinc+supplement+dogs' },
      { retailer: 'Amazon', url: 'https://www.amazon.com/s?k=zinc+supplement+for+dogs' },
    ],
  },
  iodine: {
    name: 'Kelp Powder (Natural Iodine)',
    dosagePerLb: '1/16 tsp per 20 lbs body weight daily',
    reason: 'Supports thyroid function and metabolism - unless kelp or iodized salt is added',
    priority: 2,
    affiliateLinks: [
      { retailer: 'Chewy', url: 'https://www.chewy.com/s?query=kelp+powder+dogs' },
      { retailer: 'Amazon', url: 'https://www.amazon.com/s?k=kelp+powder+for+dogs' },
    ],
  },
  bComplex: {
    name: 'B-Complex Vitamins',
    dosagePerLb: 'As directed on product label',
    reason: 'Supports energy metabolism, nervous system, and red blood cell production - cooking destroys many B vitamins',
    priority: 2,
    affiliateLinks: [
      { retailer: 'Chewy', url: 'https://www.chewy.com/s?query=b+complex+vitamins+dogs' },
      { retailer: 'Amazon', url: 'https://www.amazon.com/s?k=b+complex+for+dogs' },
    ],
  },
  choline: {
    name: 'Choline (from Eggs or Lecithin)',
    dosagePerLb: '13-15 mg per lb body weight daily',
    reason: 'Critical for brain function, liver health, and muscle movement - often overlooked',
    priority: 2,
    affiliateLinks: [
      { retailer: 'Amazon', url: 'https://www.amazon.com/s?k=lecithin+for+dogs' },
    ],
  },
  taurine: {
    name: 'Taurine',
    dosagePerLb: '10-20 mg per lb body weight daily',
    reason: 'Supports heart health - especially important for certain breeds and grain-free diets',
    priority: 2,
    affiliateLinks: [
      { retailer: 'Chewy', url: 'https://www.chewy.com/s?query=taurine+dogs' },
      { retailer: 'Amazon', url: 'https://www.amazon.com/s?k=taurine+for+dogs' },
    ],
  },
  glucosamine: {
    name: 'Glucosamine & Chondroitin',
    dosagePerLb: '10-15 mg glucosamine per lb body weight daily',
    reason: 'Supports joint health and cartilage maintenance - especially important for seniors and large breeds',
    priority: 1,
    affiliateLinks: [
      { retailer: 'Chewy', url: 'https://www.chewy.com/s?query=glucosamine+chondroitin+dogs' },
      { retailer: 'Amazon', url: 'https://www.amazon.com/s?k=glucosamine+chondroitin+for+dogs' },
    ],
  },
  probiotics: {
    name: 'Probiotics for Dogs',
    dosagePerLb: 'As directed on product label (typically 1-5 billion CFUs)',
    reason: 'Supports digestive health and immune function',
    priority: 2,
    affiliateLinks: [
      { retailer: 'Chewy', url: 'https://www.chewy.com/s?query=probiotics+dogs' },
      { retailer: 'Amazon', url: 'https://www.amazon.com/s?k=probiotics+for+dogs' },
    ],
  },
  iron: {
    name: 'Iron Supplement (Ferrous Sulfate)',
    dosagePerLb: '0.5-1 mg per lb body weight daily',
    reason: 'Essential for oxygen transport and energy metabolism',
    priority: 3,
    affiliateLinks: [
      { retailer: 'Chewy', url: 'https://www.chewy.com/s?query=iron+supplement+dogs' },
      { retailer: 'Amazon', url: 'https://www.amazon.com/s?k=iron+supplement+for+dogs' },
    ],
  },
  copper: {
    name: 'Copper Gluconate',
    dosagePerLb: '0.1 mg per lb body weight daily',
    reason: 'Required for iron metabolism, connective tissue, and coat color',
    priority: 3,
    affiliateLinks: [
      { retailer: 'Amazon', url: 'https://www.amazon.com/s?k=copper+supplement+for+dogs' },
    ],
  },
  magnesium: {
    name: 'Magnesium Citrate',
    dosagePerLb: '1-2 mg per lb body weight daily',
    reason: 'Supports muscle and nerve function, energy production',
    priority: 3,
    affiliateLinks: [
      { retailer: 'Chewy', url: 'https://www.chewy.com/s?query=magnesium+dogs' },
      { retailer: 'Amazon', url: 'https://www.amazon.com/s?k=magnesium+supplement+for+dogs' },
    ],
  },
  digestiveEnzymes: {
    name: 'Digestive Enzymes',
    dosagePerLb: 'As directed on product label',
    reason: 'Aids in nutrient absorption and digestion',
    priority: 3,
    affiliateLinks: [
      { retailer: 'Chewy', url: 'https://www.chewy.com/s?query=digestive+enzymes+dogs' },
      { retailer: 'Amazon', url: 'https://www.amazon.com/s?k=digestive+enzymes+for+dogs' },
    ],
  },
};

// Analyze nutritional gaps based on AAFCO requirements and life stage
function analyzeNutritionalGaps(params: RecipeGenerationParams): string[] {
  const gaps: string[] = [];
  const lifeStage = params.lifeStage?.toLowerCase() ?? 'adult';
  const healthConditions = params.healthConditions ?? [];
  
  // Homemade diets typically lack these nutrients (research-based)
  // Always recommend these for homemade diet compliance with AAFCO
  gaps.push('calcium');    // Almost always deficient
  gaps.push('vitaminD');   // Dogs can't synthesize from sunlight
  gaps.push('omega3');     // Essential fatty acids
  gaps.push('vitaminE');   // Often low in homemade diets
  gaps.push('zinc');       // Commonly deficient
  gaps.push('iodine');     // Unless kelp is added
  gaps.push('bComplex');   // Cooking destroys B vitamins
  gaps.push('choline');    // Often overlooked
  gaps.push('taurine');    // Important for heart health
  
  // Life stage specific supplements
  if (lifeStage === 'puppy') {
    // Puppies need more minerals for growth
    if (!gaps.includes('calcium')) gaps.push('calcium');
  }
  
  if (lifeStage === 'senior') {
    // Seniors benefit from joint support and probiotics
    gaps.push('glucosamine');
    gaps.push('probiotics');
  }
  
  // Health condition specific supplements
  if (healthConditions.some(c => c.toLowerCase().includes('joint') || c.toLowerCase().includes('arthritis') || c.toLowerCase().includes('hip'))) {
    if (!gaps.includes('glucosamine')) gaps.push('glucosamine');
  }
  
  if (healthConditions.some(c => c.toLowerCase().includes('skin') || c.toLowerCase().includes('coat') || c.toLowerCase().includes('allergy') || c.toLowerCase().includes('itch'))) {
    if (!gaps.includes('omega3')) gaps.push('omega3');
    gaps.push('probiotics');
  }
  
  if (healthConditions.some(c => c.toLowerCase().includes('digestive') || c.toLowerCase().includes('gi') || c.toLowerCase().includes('ibd') || c.toLowerCase().includes('sensitive stomach'))) {
    gaps.push('probiotics');
    gaps.push('digestiveEnzymes');
  }
  
  if (healthConditions.some(c => c.toLowerCase().includes('heart') || c.toLowerCase().includes('cardiac') || c.toLowerCase().includes('dcm'))) {
    if (!gaps.includes('taurine')) gaps.push('taurine');
    gaps.push('magnesium');
  }
  
  if (healthConditions.some(c => c.toLowerCase().includes('anemia') || c.toLowerCase().includes('low iron'))) {
    gaps.push('iron');
    gaps.push('copper');
  }
  
  // Remove duplicates
  return [...new Set(gaps)];
}

function generateSupplements(params: RecipeGenerationParams) {
  const gaps = analyzeNutritionalGaps(params);
  const dogWeight = params.dogWeight;
  const lifeStage = params.lifeStage?.toLowerCase() ?? 'adult';
  
  const supplements: Array<{
    name: string;
    amount: string;
    reason: string;
    affiliateLinks: Array<{ retailer: string; url: string }>;
  }> = [];
  
  // Map gaps to supplements and calculate dosages
  gaps.forEach(gap => {
    const suppInfo = SUPPLEMENT_DATABASE[gap];
    if (suppInfo) {
      let dosage = suppInfo.dosagePerLb;
      
      // Calculate specific dosage based on dog weight
      if (gap === 'calcium') {
        const calciumMg = Math.round(dogWeight * 35);
        dosage = `${calciumMg} mg daily (approximately ${(calciumMg/1000).toFixed(1)}g)`;
      } else if (gap === 'vitaminE') {
        const vitEIU = Math.round(dogWeight * 2);
        dosage = `${vitEIU} IU daily`;
      } else if (gap === 'vitaminD') {
        const vitDIU = Math.round(dogWeight * 7.5);
        dosage = `${vitDIU} IU daily (do not exceed ${Math.round(dogWeight * 15)} IU)`;
      } else if (gap === 'zinc') {
        const zincMg = Math.round(dogWeight * 1);
        dosage = `${zincMg} mg daily`;
      } else if (gap === 'omega3') {
        const omega3Mg = Math.round(dogWeight * 30);
        dosage = `${omega3Mg} mg EPA+DHA daily`;
      } else if (gap === 'taurine') {
        const taurineMg = Math.round(dogWeight * 15);
        dosage = `${taurineMg} mg daily`;
      } else if (gap === 'glucosamine') {
        const glucosamineMg = Math.round(dogWeight * 12);
        dosage = `${glucosamineMg} mg glucosamine daily`;
      } else if (gap === 'choline') {
        const cholineMg = Math.round(dogWeight * 14);
        dosage = `${cholineMg} mg daily (eggs are a good natural source)`;
      }
      
      supplements.push({
        name: suppInfo.name,
        amount: dosage,
        reason: suppInfo.reason,
        affiliateLinks: suppInfo.affiliateLinks,
      });
    }
  });
  
  // Sort by priority (lower number = higher priority)
  supplements.sort((a, b) => {
    const priorityA = Object.values(SUPPLEMENT_DATABASE).find(s => s.name === a.name)?.priority ?? 5;
    const priorityB = Object.values(SUPPLEMENT_DATABASE).find(s => s.name === b.name)?.priority ?? 5;
    return priorityA - priorityB;
  });
  
  // Add important notice about consulting a vet
  if (supplements.length > 0) {
    supplements.push({
      name: '⚠️ AAFCO Compliance Notice',
      amount: 'Consult your veterinarian',
      reason: `These ${supplements.length} supplements are recommended to help meet AAFCO nutritional guidelines for ${lifeStage} dogs. Homemade diets commonly lack essential nutrients. Always consult with a veterinary nutritionist before starting any supplement regimen to ensure proper dosing for your specific dog.`,
      affiliateLinks: [
        { retailer: 'Find a Veterinary Nutritionist (ACVN)', url: 'https://acvn.org/directory/' },
      ],
    });
  }
  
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