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
  'chicken': [
    { name: 'turkey', amount: 'same', notes: 'Leaner alternative' },
    { name: 'duck', amount: 'same', notes: 'Rich in iron' },
    { name: 'rabbit', amount: 'same', notes: 'Hypoallergenic option' },
  ],
  'beef': [
    { name: 'bison', amount: 'same', notes: 'Leaner red meat' },
    { name: 'lamb', amount: 'same', notes: 'Good for sensitive stomachs' },
    { name: 'venison', amount: 'same', notes: 'Novel protein' },
  ],
  'rice': [
    { name: 'quinoa', amount: 'same', notes: 'Higher protein content' },
    { name: 'oatmeal', amount: 'same', notes: 'Good for digestion' },
    { name: 'sweet potato', amount: '1.5x', notes: 'Adjust amount for similar carbs' },
  ],
  'salmon': [
    { name: 'sardines', amount: 'same', notes: 'High in omega-3s' },
    { name: 'mackerel', amount: 'same', notes: 'Rich in healthy fats' },
    { name: 'white fish', amount: 'same', notes: 'Milder flavor' },
  ],
};

const INGREDIENT_INFO: Record<string, { benefits: string[]; cautions: string[] }> = {
  'chicken': {
    benefits: ['High-quality protein', 'Easy to digest', 'Rich in B vitamins'],
    cautions: ['Some dogs are allergic', 'Always cook thoroughly'],
  },
  'beef': {
    benefits: ['Iron-rich', 'High protein', 'Contains zinc'],
    cautions: ['Higher fat content', 'Some dogs may be sensitive'],
  },
  'salmon': {
    benefits: ['Omega-3 fatty acids', 'Good for skin and coat', 'Anti-inflammatory'],
    cautions: ['Never serve raw', 'Remove all bones'],
  },
  'rice': {
    benefits: ['Easy to digest', 'Good energy source', 'Gentle on stomach'],
    cautions: ['Can cause weight gain if overfed', 'Low in nutrients'],
  },
  'sweet potato': {
    benefits: ['High in fiber', 'Rich in vitamins A and C', 'Antioxidants'],
    cautions: ['Always cook before serving', 'High in natural sugars'],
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

  const ingredientKey = ingredient.name.toLowerCase().split(' ').pop() || '';
  const substitutes = Object.entries(SUBSTITUTES).find(([key]) => 
    ingredientKey.includes(key)
  )?.[1] || [];
  
  const info = Object.entries(INGREDIENT_INFO).find(([key]) => 
    ingredientKey.includes(key)
  )?.[1] || { benefits: ['Provides essential nutrients'], cautions: ['Always introduce new foods gradually'] };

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
