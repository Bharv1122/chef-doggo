'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { RefreshCw, Trash2, Info, ShoppingCart, Loader2, X } from 'lucide-react';

interface Ingredient {
  name: string;
  amount: string;
  notes?: string;
}

interface IngredientActionModalProps {
  open: boolean;
  onClose: () => void;
  ingredient: Ingredient | null;
  onSubstitute?: (ingredient: Ingredient, substitute: Ingredient) => void;
  onDelete?: (ingredient: Ingredient) => void;
  dogName?: string;
}

const SUBSTITUTES: Record<string, { name: string; amount: string; notes: string }[]> = {
  // Proteins - Poultry
  'chicken': [
    { name: 'turkey', amount: 'same', notes: 'Leaner alternative, similar taste' },
    { name: 'duck', amount: 'same', notes: 'Rich in iron, higher fat content' },
    { name: 'rabbit', amount: 'same', notes: 'Hypoallergenic, novel protein' },
    { name: 'chicken thigh', amount: 'same', notes: 'More flavorful, fattier cut' },
  ],
  'turkey': [
    { name: 'chicken', amount: 'same', notes: 'Common, easy to digest' },
    { name: 'duck', amount: 'same', notes: 'Richer flavor profile' },
    { name: 'rabbit', amount: 'same', notes: 'Lean, hypoallergenic' },
  ],
  'duck': [
    { name: 'chicken', amount: 'same', notes: 'Leaner option' },
    { name: 'turkey', amount: 'same', notes: 'Similar texture' },
    { name: 'lamb', amount: 'same', notes: 'Rich flavor alternative' },
  ],
  // Proteins - Red Meat
  'beef': [
    { name: 'bison', amount: 'same', notes: 'Leaner red meat, novel protein' },
    { name: 'lamb', amount: 'same', notes: 'Good for sensitive stomachs' },
    { name: 'venison', amount: 'same', notes: 'Novel protein, very lean' },
    { name: 'pork', amount: 'same', notes: 'Similar fat content' },
  ],
  'lamb': [
    { name: 'beef', amount: 'same', notes: 'More common, similar profile' },
    { name: 'venison', amount: 'same', notes: 'Leaner alternative' },
    { name: 'goat', amount: 'same', notes: 'Similar taste, less common allergen' },
  ],
  'pork': [
    { name: 'beef', amount: 'same', notes: 'Similar fat content' },
    { name: 'chicken', amount: 'same', notes: 'Leaner option' },
    { name: 'turkey', amount: 'same', notes: 'Lower fat alternative' },
  ],
  'venison': [
    { name: 'rabbit', amount: 'same', notes: 'Both novel proteins, lean' },
    { name: 'bison', amount: 'same', notes: 'Similar lean profile' },
    { name: 'duck', amount: 'same', notes: 'Novel protein alternative' },
  ],
  // Proteins - Fish
  'salmon': [
    { name: 'sardines', amount: 'same', notes: 'High in omega-3s, smaller bones' },
    { name: 'mackerel', amount: 'same', notes: 'Rich in healthy fats' },
    { name: 'white fish (cod/tilapia)', amount: 'same', notes: 'Milder flavor, lower fat' },
    { name: 'trout', amount: 'same', notes: 'Similar omega-3 content' },
  ],
  'fish': [
    { name: 'salmon', amount: 'same', notes: 'Rich in omega-3 fatty acids' },
    { name: 'sardines', amount: 'same', notes: 'Small, nutrient-dense' },
    { name: 'whitefish', amount: 'same', notes: 'Mild, easy to digest' },
  ],
  'sardines': [
    { name: 'salmon', amount: 'same', notes: 'Similar omega-3 benefits' },
    { name: 'mackerel', amount: 'same', notes: 'Rich fatty fish' },
    { name: 'anchovies', amount: 'same', notes: 'Small, nutrient-dense' },
  ],
  // Proteins - Organ Meats
  'liver': [
    { name: 'kidney', amount: 'same', notes: 'Rich in B vitamins' },
    { name: 'heart', amount: 'same', notes: 'High in taurine' },
    { name: 'gizzards', amount: 'same', notes: 'Good texture, nutrient-rich' },
  ],
  'heart': [
    { name: 'liver', amount: '0.5x', notes: 'More nutrient-dense, use less' },
    { name: 'gizzards', amount: 'same', notes: 'Similar muscle meat texture' },
    { name: 'lean ground beef', amount: 'same', notes: 'Similar protein content' },
  ],
  // Proteins - Eggs
  'egg': [
    { name: 'cottage cheese', amount: '2 tbsp per egg', notes: 'Good protein, calcium boost' },
    { name: 'quail eggs', amount: '3 per chicken egg', notes: 'Novel protein, nutrient-dense' },
    { name: 'plain yogurt', amount: '2 tbsp per egg', notes: 'Probiotic benefits' },
  ],
  'eggs': [
    { name: 'cottage cheese', amount: '2 tbsp per egg', notes: 'Good protein, calcium boost' },
    { name: 'quail eggs', amount: '3 per chicken egg', notes: 'Novel protein source' },
    { name: 'plain yogurt', amount: '2 tbsp per egg', notes: 'Probiotic benefits' },
  ],
  // Carbohydrates - Grains
  'rice': [
    { name: 'quinoa', amount: 'same', notes: 'Higher protein, complete amino acids' },
    { name: 'oatmeal', amount: 'same', notes: 'Good for digestion, high fiber' },
    { name: 'barley', amount: 'same', notes: 'Fiber-rich, helps blood sugar' },
    { name: 'millet', amount: 'same', notes: 'Easy to digest grain' },
  ],
  'brown rice': [
    { name: 'white rice', amount: 'same', notes: 'Easier to digest' },
    { name: 'quinoa', amount: 'same', notes: 'Higher protein content' },
    { name: 'oats', amount: 'same', notes: 'More fiber, heart-healthy' },
  ],
  'oatmeal': [
    { name: 'rice', amount: 'same', notes: 'Gentler on stomach' },
    { name: 'quinoa', amount: 'same', notes: 'Complete protein source' },
    { name: 'barley', amount: 'same', notes: 'Similar fiber content' },
  ],
  'oats': [
    { name: 'rice', amount: 'same', notes: 'Easier to digest' },
    { name: 'quinoa', amount: 'same', notes: 'More protein' },
    { name: 'millet', amount: 'same', notes: 'Gluten-free alternative' },
  ],
  'pasta': [
    { name: 'rice', amount: 'same', notes: 'Simple carbohydrate' },
    { name: 'quinoa', amount: 'same', notes: 'Higher protein' },
    { name: 'sweet potato', amount: '1.5x', notes: 'More nutrients, adjust amount' },
  ],
  // Carbohydrates - Starchy Vegetables
  'sweet potato': [
    { name: 'pumpkin', amount: 'same', notes: 'Lower calorie, great for digestion' },
    { name: 'butternut squash', amount: 'same', notes: 'Similar nutrients, sweeter' },
    { name: 'regular potato', amount: 'same', notes: 'Must be cooked, no green parts' },
    { name: 'carrots', amount: 'same', notes: 'Lower starch, more fiber' },
  ],
  'potato': [
    { name: 'sweet potato', amount: 'same', notes: 'More vitamins A & C' },
    { name: 'pumpkin', amount: 'same', notes: 'Easier on digestion' },
    { name: 'rice', amount: '0.75x', notes: 'Simple carb alternative' },
  ],
  'pumpkin': [
    { name: 'sweet potato', amount: 'same', notes: 'Similar benefits' },
    { name: 'butternut squash', amount: 'same', notes: 'Nearly identical nutrition' },
    { name: 'canned pumpkin (plain)', amount: 'same', notes: 'Convenient option' },
  ],
  'squash': [
    { name: 'pumpkin', amount: 'same', notes: 'Very similar nutritionally' },
    { name: 'sweet potato', amount: 'same', notes: 'Good vitamin A source' },
    { name: 'zucchini', amount: 'same', notes: 'Lower calorie option' },
  ],
  // Vegetables - Leafy Greens
  'spinach': [
    { name: 'kale', amount: 'same', notes: 'Similar nutrients, feed in moderation' },
    { name: 'collard greens', amount: 'same', notes: 'Rich in vitamins' },
    { name: 'green beans', amount: '1.5x', notes: 'Safer for daily feeding' },
  ],
  'kale': [
    { name: 'spinach', amount: 'same', notes: 'Similar profile, use sparingly' },
    { name: 'broccoli', amount: 'same', notes: 'Good fiber, limit to 10% of diet' },
    { name: 'green beans', amount: '1.5x', notes: 'Safer option' },
  ],
  // Vegetables - Common
  'carrots': [
    { name: 'sweet potato', amount: 'same', notes: 'Similar vitamin A content' },
    { name: 'green beans', amount: 'same', notes: 'Lower calorie option' },
    { name: 'pumpkin', amount: 'same', notes: 'Good for digestion' },
    { name: 'peas', amount: 'same', notes: 'Higher protein veggie' },
  ],
  'green beans': [
    { name: 'peas', amount: 'same', notes: 'Higher in protein' },
    { name: 'zucchini', amount: 'same', notes: 'Low calorie, hydrating' },
    { name: 'carrots', amount: 'same', notes: 'More vitamin A' },
    { name: 'broccoli', amount: '0.75x', notes: 'Limit amount, can cause gas' },
  ],
  'peas': [
    { name: 'green beans', amount: 'same', notes: 'Lower calorie alternative' },
    { name: 'carrots', amount: 'same', notes: 'Different nutrient profile' },
    { name: 'lentils', amount: 'same', notes: 'Higher protein, cook well' },
  ],
  'broccoli': [
    { name: 'cauliflower', amount: 'same', notes: 'Milder, less gas' },
    { name: 'green beans', amount: '1.25x', notes: 'Easier on stomach' },
    { name: 'zucchini', amount: 'same', notes: 'Very gentle option' },
  ],
  'zucchini': [
    { name: 'cucumber', amount: 'same', notes: 'Hydrating, low calorie' },
    { name: 'green beans', amount: 'same', notes: 'More fiber' },
    { name: 'squash', amount: 'same', notes: 'Similar texture' },
  ],
  // Fruits (dog-safe)
  'apple': [
    { name: 'pear', amount: 'same', notes: 'Similar sweetness, remove seeds' },
    { name: 'blueberries', amount: '0.5x', notes: 'Antioxidant-rich' },
    { name: 'watermelon', amount: '1.5x', notes: 'Seedless, hydrating' },
  ],
  'blueberries': [
    { name: 'cranberries', amount: 'same', notes: 'Good for urinary health' },
    { name: 'strawberries', amount: 'same', notes: 'Vitamin C boost' },
    { name: 'apple (diced)', amount: '1.5x', notes: 'Common, safe option' },
  ],
  'banana': [
    { name: 'pumpkin puree', amount: 'same', notes: 'Lower sugar option' },
    { name: 'apple', amount: 'same', notes: 'Less potassium' },
    { name: 'watermelon', amount: '1.5x', notes: 'Hydrating, lower calorie' },
  ],
  // Dairy (dog-safe)
  'yogurt': [
    { name: 'kefir', amount: 'same', notes: 'More probiotics' },
    { name: 'cottage cheese', amount: 'same', notes: 'Higher protein' },
    { name: "goat's milk", amount: 'same', notes: 'Easier to digest' },
  ],
  'cottage cheese': [
    { name: 'plain yogurt', amount: 'same', notes: 'Probiotic benefits' },
    { name: 'ricotta', amount: 'same', notes: 'Similar texture' },
    { name: 'eggs', amount: '1 egg per 2 tbsp', notes: 'Protein alternative' },
  ],
  // Oils & Fats
  'olive oil': [
    { name: 'coconut oil', amount: 'same', notes: 'Good for skin and coat' },
    { name: 'fish oil', amount: '0.5x', notes: 'Omega-3 rich, use less' },
    { name: 'flaxseed oil', amount: 'same', notes: 'Plant-based omega-3s' },
  ],
  'coconut oil': [
    { name: 'olive oil', amount: 'same', notes: 'Heart-healthy fats' },
    { name: 'fish oil', amount: '0.5x', notes: 'Omega-3 benefits' },
    { name: 'sunflower oil', amount: 'same', notes: 'Vitamin E rich' },
  ],
  'fish oil': [
    { name: 'salmon oil', amount: 'same', notes: 'Specific omega profile' },
    { name: 'sardines (whole)', amount: '1 sardine per tsp oil', notes: 'Whole food option' },
    { name: 'flaxseed oil', amount: '1.5x', notes: 'Plant-based, less potent' },
  ],
  // Legumes
  'lentils': [
    { name: 'chickpeas', amount: 'same', notes: 'Higher in fiber' },
    { name: 'black beans', amount: 'same', notes: 'Good protein, must cook well' },
    { name: 'peas', amount: 'same', notes: 'Easier to digest' },
  ],
  'chickpeas': [
    { name: 'lentils', amount: 'same', notes: 'Higher protein' },
    { name: 'white beans', amount: 'same', notes: 'Milder flavor' },
    { name: 'peas', amount: 'same', notes: 'Gentler option' },
  ],
};

const INGREDIENT_INFO: Record<string, { benefits: string[]; cautions: string[] }> = {
  // Proteins - Poultry
  'chicken': {
    benefits: ['High-quality protein', 'Easy to digest', 'Rich in B vitamins', 'Affordable and accessible'],
    cautions: ['Common allergen for some dogs', 'Always cook thoroughly', 'Remove bones before serving'],
  },
  'turkey': {
    benefits: ['Lean protein source', 'Lower fat than chicken', 'Rich in tryptophan', 'Good for weight management'],
    cautions: ['Avoid seasoned/processed turkey', 'Remove skin for lower fat', 'Can be dry if overcooked'],
  },
  'duck': {
    benefits: ['Rich in iron', 'Novel protein for allergies', 'High in B vitamins', 'Flavorful'],
    cautions: ['Higher in fat', 'More expensive', 'Cook thoroughly'],
  },
  // Proteins - Red Meat
  'beef': {
    benefits: ['Iron-rich', 'High protein', 'Contains zinc', 'B12 vitamin source'],
    cautions: ['Higher fat content in some cuts', 'Some dogs may be sensitive', 'Choose lean cuts when possible'],
  },
  'lamb': {
    benefits: ['Novel protein for allergies', 'Rich in B vitamins', 'Good iron source', 'Palatable for picky eaters'],
    cautions: ['Higher fat content', 'Can be expensive', 'Strong flavor some dogs dislike'],
  },
  'pork': {
    benefits: ['Good protein source', 'Contains thiamine', 'Affordable', 'Palatable'],
    cautions: ['Must be fully cooked', 'Higher fat in some cuts', 'Never feed raw or undercooked'],
  },
  'venison': {
    benefits: ['Very lean', 'Novel protein', 'Low allergen risk', 'Nutrient-dense'],
    cautions: ['More expensive', 'Must be from reliable source', 'Cook thoroughly'],
  },
  // Proteins - Fish
  'salmon': {
    benefits: ['Omega-3 fatty acids', 'Good for skin and coat', 'Anti-inflammatory', 'Brain health support'],
    cautions: ['Never serve raw (salmon poisoning risk)', 'Remove all bones', 'Limit due to potential mercury'],
  },
  'sardines': {
    benefits: ['High omega-3s', 'Bones are soft and safe', 'Complete nutrition', 'Small and convenient'],
    cautions: ['Choose low-sodium options', 'Packed in water preferred', 'Can cause fishy breath'],
  },
  'fish': {
    benefits: ['Omega-3 fatty acids', 'Lean protein', 'Good for skin and coat'],
    cautions: ['Always cook thoroughly', 'Remove bones', 'Avoid high-mercury fish'],
  },
  // Proteins - Organ Meats
  'liver': {
    benefits: ['Extremely nutrient-dense', 'Rich in vitamin A', 'High in iron', 'B vitamins galore'],
    cautions: ['Feed in moderation (5-10% of diet)', 'Too much can cause vitamin A toxicity', 'Can cause loose stools if overfed'],
  },
  'heart': {
    benefits: ['High in taurine', 'Lean muscle meat', 'Rich in CoQ10', 'Affordable organ meat'],
    cautions: ['Limit to 10% of diet', 'Some dogs need time to adjust', 'Cook before serving'],
  },
  // Proteins - Eggs
  'egg': {
    benefits: ['Complete protein', 'Contains all essential amino acids', 'Good for coat health', 'Easy to digest'],
    cautions: ['Cook to avoid biotin deficiency from raw whites', 'Some dogs are allergic', 'Moderate cholesterol'],
  },
  'eggs': {
    benefits: ['Complete protein', 'Contains all essential amino acids', 'Good for coat health', 'Easy to digest'],
    cautions: ['Cook to avoid biotin deficiency from raw whites', 'Some dogs are allergic', 'Moderate cholesterol'],
  },
  // Carbohydrates - Grains
  'rice': {
    benefits: ['Easy to digest', 'Good energy source', 'Gentle on upset stomachs', 'Affordable'],
    cautions: ['Can cause weight gain if overfed', 'Lower in nutrients than whole grains', 'Choose brown for more fiber'],
  },
  'brown rice': {
    benefits: ['More fiber than white rice', 'Contains minerals', 'Sustained energy release'],
    cautions: ['Harder to digest than white rice', 'Cook well for better absorption'],
  },
  'oatmeal': {
    benefits: ['High in fiber', 'Good for skin health', 'Helps with digestion', 'Contains beta-glucans'],
    cautions: ['Some dogs are sensitive to gluten', 'Serve plain (no sugar/flavoring)', 'Cook before serving'],
  },
  'oats': {
    benefits: ['High in fiber', 'Supports digestion', 'Good for skin', 'Heart-healthy'],
    cautions: ['Serve cooked and plain', 'Some dogs may be sensitive', 'Can cause gas in some dogs'],
  },
  'quinoa': {
    benefits: ['Complete protein', 'All essential amino acids', 'High in fiber', 'Nutrient-dense'],
    cautions: ['Rinse well before cooking', 'Introduce gradually', 'Some dogs may not like taste'],
  },
  // Carbohydrates - Starchy Vegetables
  'sweet potato': {
    benefits: ['High in fiber', 'Rich in vitamins A and C', 'Antioxidants', 'Great for digestion'],
    cautions: ['Always cook before serving', 'High in natural sugars', 'Feed in moderation for diabetic dogs'],
  },
  'potato': {
    benefits: ['Good energy source', 'Contains vitamin C', 'Easy to digest when cooked'],
    cautions: ['Never feed raw', 'Avoid green parts (solanine)', 'Remove skin for sensitive dogs'],
  },
  'pumpkin': {
    benefits: ['Excellent for digestion', 'High in fiber', 'Helps with diarrhea and constipation', 'Low calorie'],
    cautions: ['Use plain pumpkin (not pie filling)', 'Feed in moderation', 'Too much can cause diarrhea'],
  },
  'squash': {
    benefits: ['Low calorie', 'High in vitamins', 'Good for digestion', 'Hydrating'],
    cautions: ['Remove seeds and skin', 'Cook before serving', 'Introduce gradually'],
  },
  // Vegetables
  'carrots': {
    benefits: ['Rich in beta-carotene', 'Good for eye health', 'Natural teeth cleaner', 'Low calorie'],
    cautions: ['High in natural sugar', 'Cut into appropriate sizes to prevent choking', 'Some dogs prefer cooked'],
  },
  'green beans': {
    benefits: ['Low calorie', 'High in fiber', 'Good for weight management', 'Contains vitamins K and C'],
    cautions: ['Feed plain (no salt/seasoning)', 'Cut to prevent choking', 'Can cause gas in some dogs'],
  },
  'peas': {
    benefits: ['High in protein for a vegetable', 'Contains vitamins A, K, B', 'Good fiber source'],
    cautions: ['Feed in moderation', 'Some controversy around legumes in dog food', 'Avoid if dog has kidney issues'],
  },
  'broccoli': {
    benefits: ['High in vitamin C', 'Contains fiber', 'Antioxidants', 'Low calorie'],
    cautions: ['Limit to 10% of diet', 'Can cause gas', 'Florets contain isothiocyanates'],
  },
  'spinach': {
    benefits: ['Rich in iron', 'High in vitamins A, C, K', 'Antioxidants'],
    cautions: ['Contains oxalates (limit for dogs with kidney issues)', 'Feed in moderation', 'Steam for better absorption'],
  },
  'kale': {
    benefits: ['Nutrient-dense', 'High in vitamins', 'Antioxidants', 'Anti-inflammatory'],
    cautions: ['Contains calcium oxalate', 'Feed sparingly', 'Can cause digestive upset if overfed'],
  },
  'zucchini': {
    benefits: ['Very low calorie', 'Good for weight loss', 'Hydrating', 'Contains vitamin A'],
    cautions: ['Bland taste some dogs dislike', 'Cut appropriately', 'No seasoning'],
  },
  // Fruits
  'apple': {
    benefits: ['Good source of vitamins A and C', 'Contains fiber', 'Freshens breath', 'Low in fat'],
    cautions: ['Remove seeds and core (contain cyanide)', 'Cut into small pieces', 'High in sugar'],
  },
  'blueberries': {
    benefits: ['Powerful antioxidants', 'Good for brain health', 'Low calorie', 'Contains fiber'],
    cautions: ['Feed in moderation', 'Can cause staining', 'Introduce slowly to avoid upset'],
  },
  'banana': {
    benefits: ['High in potassium', 'Good energy source', 'Contains vitamin B6', 'Easy to digest'],
    cautions: ['High in sugar', 'Feed as occasional treat', 'Can cause constipation if overfed'],
  },
  // Dairy
  'yogurt': {
    benefits: ['Probiotics for gut health', 'Good protein source', 'Contains calcium', 'Supports immune system'],
    cautions: ['Use plain, unsweetened only', 'Some dogs are lactose intolerant', 'Avoid artificial sweeteners (especially xylitol)'],
  },
  'cottage cheese': {
    benefits: ['High protein', 'Contains calcium', 'Easy to digest', 'Good for bland diets'],
    cautions: ['Some dogs are lactose intolerant', 'Choose low-sodium options', 'Feed in moderation'],
  },
  // Oils
  'olive oil': {
    benefits: ['Healthy fats', 'Good for skin and coat', 'Contains antioxidants', 'Anti-inflammatory'],
    cautions: ['High in calories', 'Use sparingly', 'Can cause diarrhea if overfed'],
  },
  'coconut oil': {
    benefits: ['Good for skin and coat', 'Contains MCTs', 'Antibacterial properties', 'Supports digestion'],
    cautions: ['High in saturated fat', 'Introduce slowly', 'Some dogs may not tolerate well'],
  },
  'fish oil': {
    benefits: ['Omega-3 fatty acids', 'Reduces inflammation', 'Great for skin and coat', 'Supports joint health'],
    cautions: ['Can cause fishy breath', 'Store properly (can go rancid)', 'May thin blood at high doses'],
  },
  // Legumes
  'lentils': {
    benefits: ['High in protein', 'Good fiber source', 'Contains iron', 'Low fat'],
    cautions: ['Must be cooked thoroughly', 'Can cause gas', 'Feed in moderation'],
  },
  'chickpeas': {
    benefits: ['High in protein and fiber', 'Contains vitamins and minerals', 'Good energy source'],
    cautions: ['Must be cooked well', 'Can cause gas', 'Some dogs may be sensitive'],
  },
};

export function IngredientActionModal({
  open,
  onClose,
  ingredient,
  onSubstitute,
  onDelete,
  dogName = 'your dog',
}: IngredientActionModalProps) {
  const [activeTab, setActiveTab] = useState<'actions' | 'substitute' | 'info'>('actions');
  const [loading, setLoading] = useState(false);

  if (!ingredient) return null;

  // Improved matching: check if any word in ingredient name matches substitutes keys
  const ingredientNameLower = ingredient.name.toLowerCase();
  const ingredientWords = ingredientNameLower.split(/[\s,]+/);
  
  // Find substitutes - try exact match first, then partial match
  let substitutes = SUBSTITUTES[ingredientNameLower] || [];
  
  if (substitutes.length === 0) {
    // Try matching individual words
    for (const word of ingredientWords) {
      if (SUBSTITUTES[word]) {
        substitutes = SUBSTITUTES[word];
        break;
      }
    }
  }
  
  if (substitutes.length === 0) {
    // Try partial matching
    for (const [key, subs] of Object.entries(SUBSTITUTES)) {
      if (ingredientNameLower.includes(key) || key.includes(ingredientWords[ingredientWords.length - 1])) {
        substitutes = subs;
        break;
      }
    }
  }
  
  // Find info - same approach
  let info = INGREDIENT_INFO[ingredientNameLower];
  
  if (!info) {
    for (const word of ingredientWords) {
      if (INGREDIENT_INFO[word]) {
        info = INGREDIENT_INFO[word];
        break;
      }
    }
  }
  
  if (!info) {
    for (const [key, infoData] of Object.entries(INGREDIENT_INFO)) {
      if (ingredientNameLower.includes(key) || key.includes(ingredientWords[ingredientWords.length - 1])) {
        info = infoData;
        break;
      }
    }
  }
  
  // Default info if nothing found
  if (!info) {
    info = { 
      benefits: ['Provides essential nutrients', 'Part of a balanced diet'],
      cautions: ['Always introduce new foods gradually', 'Monitor for any adverse reactions']
    };
  }

  const handleBuy = () => {
    const searchQuery = encodeURIComponent(`dog food grade ${ingredient.name}`);
    window.open(`https://www.amazon.com/s?k=${searchQuery}`, '_blank');
  };

  const handleSubstitute = (substitute: { name: string; amount: string; notes: string }) => {
    if (onSubstitute) {
      const newAmount = substitute.amount === 'same' 
        ? ingredient.amount 
        : ingredient.amount.replace(/[\d.]+/, (match) => (parseFloat(match) * 1.5).toString());
      
      onSubstitute(ingredient, {
        name: substitute.name,
        amount: newAmount,
        notes: substitute.notes,
      });
    }
    onClose();
  };

  const handleDelete = () => {
    if (onDelete) {
      onDelete(ingredient);
    }
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="text-2xl">🥘</span>
            {ingredient.amount} {ingredient.name}
          </DialogTitle>
          <DialogDescription>
            Choose an action for this ingredient
          </DialogDescription>
        </DialogHeader>

        {activeTab === 'actions' && (
          <div className="grid grid-cols-2 gap-3 py-4">
            <Button
              variant="outline"
              className="flex flex-col items-center gap-2 h-auto py-4 hover:border-[#F97316] hover:bg-[#FDF6E9]"
              onClick={() => setActiveTab('substitute')}
            >
              <RefreshCw className="w-6 h-6 text-[#F97316]" />
              <span className="font-medium">Substitute</span>
              <span className="text-xs text-gray-500">Find alternatives</span>
            </Button>

            <Button
              variant="outline"
              className="flex flex-col items-center gap-2 h-auto py-4 hover:border-red-500 hover:bg-red-50"
              onClick={handleDelete}
            >
              <Trash2 className="w-6 h-6 text-red-500" />
              <span className="font-medium">Delete</span>
              <span className="text-xs text-gray-500">Remove ingredient</span>
            </Button>

            <Button
              variant="outline"
              className="flex flex-col items-center gap-2 h-auto py-4 hover:border-blue-500 hover:bg-blue-50"
              onClick={() => setActiveTab('info')}
            >
              <Info className="w-6 h-6 text-blue-500" />
              <span className="font-medium">Info</span>
              <span className="text-xs text-gray-500">Learn more</span>
            </Button>

            <Button
              variant="outline"
              className="flex flex-col items-center gap-2 h-auto py-4 hover:border-green-500 hover:bg-green-50"
              onClick={handleBuy}
            >
              <ShoppingCart className="w-6 h-6 text-green-500" />
              <span className="font-medium">Buy</span>
              <span className="text-xs text-gray-500">Shop on Amazon</span>
            </Button>
          </div>
        )}

        {activeTab === 'substitute' && (
          <div className="py-4">
            <Button
              variant="ghost"
              size="sm"
              className="mb-4"
              onClick={() => setActiveTab('actions')}
            >
              ← Back
            </Button>
            
            {substitutes.length > 0 ? (
              <div className="space-y-3">
                <p className="text-sm text-gray-600 mb-4">
                  Safe alternatives for {dogName}:
                </p>
                {substitutes.map((sub, i) => (
                  <button
                    key={i}
                    onClick={() => handleSubstitute(sub)}
                    className="w-full p-3 rounded-lg border border-gray-200 hover:border-[#F97316] hover:bg-[#FDF6E9] text-left transition-all"
                  >
                    <div className="font-medium text-[#1C1917] capitalize">{sub.name}</div>
                    <div className="text-sm text-gray-500 mt-1">{sub.notes}</div>
                    <div className="text-xs text-[#F97316] mt-1">
                      Amount: {sub.amount === 'same' ? 'Same as original' : `Multiply by ${sub.amount}`}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 text-center py-4">
                No common substitutes found. Consult your vet for alternatives.
              </p>
            )}
          </div>
        )}

        {activeTab === 'info' && (
          <div className="py-4">
            <Button
              variant="ghost"
              size="sm"
              className="mb-4"
              onClick={() => setActiveTab('actions')}
            >
              ← Back
            </Button>
            
            <div className="space-y-4">
              <div>
                <h4 className="font-medium text-green-600 mb-2 flex items-center gap-2">
                  ✓ Benefits
                </h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  {info.benefits.map((benefit, i) => (
                    <li key={i}>• {benefit}</li>
                  ))}
                </ul>
              </div>
              
              <div>
                <h4 className="font-medium text-amber-600 mb-2 flex items-center gap-2">
                  ⚠ Cautions
                </h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  {info.cautions.map((caution, i) => (
                    <li key={i}>• {caution}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
