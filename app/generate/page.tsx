'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { DisclaimerModal } from '@/components/modals/disclaimer-modal';
import { DogProfileSummary } from '@/components/dog-profile-summary';
import { ArrowLeft, Loader2, AlertCircle, ChefHat, Utensils, Calendar, CalendarDays, CalendarRange } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

// Portion size options
type PortionSize = 'single' | 'daily' | '3day' | 'weekly';

const PORTION_OPTIONS: { value: PortionSize; label: string; icon: any; desc: string; multiplier: number; days: number }[] = [
  { value: 'single', label: '🍽️ Single Meal', icon: Utensils, desc: '1 serving', multiplier: 1, days: 0 },
  { value: 'daily', label: '📅 Daily Batch', icon: Calendar, desc: '2-3 meals for today', multiplier: 2.5, days: 1 },
  { value: '3day', label: '🗓️ 3-Day Batch', icon: CalendarDays, desc: 'Prep once, eat for 3 days', multiplier: 7.5, days: 3 },
  { value: 'weekly', label: '🍲 Weekly Batch', icon: CalendarRange, desc: 'Big pot for the whole week', multiplier: 17.5, days: 7 },
];

export default function GenerateRecipePage() {
  const { data: session, status } = useSession() || {};
  const router = useRouter();
  const searchParams = useSearchParams();
  const dogId = searchParams?.get('dogId');

  const [dogs, setDogs] = useState<any[]>([]);
  const [selectedDogId, setSelectedDogId] = useState<string>(dogId ?? '');
  const [recipeType, setRecipeType] = useState<'regular' | 'dessert' | 'birthday_cake'>('regular');
  const [portionSize, setPortionSize] = useState<PortionSize>('daily');
  const [loading, setLoading] = useState(false);
  const [generatedRecipe, setGeneratedRecipe] = useState<any>(null);
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [disclaimerTier, setDisclaimerTier] = useState<'standard' | 'critical'>('standard');
  const [errorMessage, setErrorMessage] = useState('');
  const [healthRestrictions, setHealthRestrictions] = useState<any>(null);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/login');
      return;
    }

    if (status === 'authenticated') {
      fetchDogs();
    }
  }, [status, router]);

  async function fetchDogs() {
    try {
      const response = await fetch('/api/dogs');
      if (!response.ok) throw new Error('Failed to fetch dogs');
      const data = await response.json();
      setDogs(data?.dogs ?? []);
      
      // Set first dog as selected if none provided
      if (!selectedDogId && data?.dogs?.length > 0) {
        setSelectedDogId(data.dogs[0].id);
      }
    } catch (error) {
      toast.error('Failed to load dog profiles');
    }
  }

  // Get the selected dog object for displaying profile summary
  const selectedDog = dogs.find((dog) => dog?.id === selectedDogId) || null;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');
    setHealthRestrictions(null);

    // Use sensible default nutrition values based on AAFCO standards
    const kibbleNutrition = {
      protein: '22',   // AAFCO minimum for adult maintenance
      fat: '8',        // AAFCO minimum for adult maintenance
      fiber: '4',      // Typical fiber content
      calcium: '1.0',  // AAFCO minimum
      phosphorus: '0.8', // AAFCO minimum
    };

    // Get portion option details
    const selectedPortion = PORTION_OPTIONS.find(p => p.value === portionSize) || PORTION_OPTIONS[1];

    try {
      const response = await fetch('/api/recipes/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dogProfileId: selectedDogId,
          kibbleNutrition,
          recipeType,
          portionSize: {
            type: portionSize,
            multiplier: selectedPortion.multiplier,
            days: selectedPortion.days,
            label: selectedPortion.label,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data?.error ?? 'Failed to generate recipe');
        setDisclaimerTier(data?.disclaimerTier ?? 'critical');
        setHealthRestrictions(data?.healthRestrictions);
        setShowDisclaimer(true);
        return;
      }

      // Success - show disclaimer before showing recipe
      setGeneratedRecipe(data.recipe);
      setHealthRestrictions(data.healthRestrictions);
      setDisclaimerTier('standard');
      setShowDisclaimer(true);
    } catch (error) {
      toast.error('Failed to generate recipe');
    } finally {
      setLoading(false);
    }
  }

  async function saveRecipe() {
    if (!generatedRecipe) return;

    try {
      const response = await fetch('/api/recipes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dogProfileId: selectedDogId,
          ...generatedRecipe,
        }),
      });

      if (!response.ok) throw new Error('Failed to save recipe');

      const data = await response.json();
      toast.success('Recipe saved!');
      router.push(`/recipe/${data?.recipe?.id}`);
    } catch (error) {
      toast.error('Failed to save recipe');
    }
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-[#FDF6E9] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#F97316]" />
      </div>
    );
  }

  if (status === 'unauthenticated') {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#FDF6E9] py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <Link href="/my-dogs">
          <Button variant="ghost" className="mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to My Dogs
          </Button>
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-lg shadow-md p-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <ChefHat className="w-8 h-8 text-[#F97316]" />
            <div>
              <h1 className="text-3xl font-bold text-[#1C1917]">Generate Recipe</h1>
              <p className="text-[#78716C]">Create a personalized homemade recipe for your dog</p>
            </div>
          </div>

          {dogs?.length === 0 ? (
            <Card className="p-6 bg-[#FDF6E9] border-[#F97316]">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-[#F97316] flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-[#1C1917] font-medium mb-2">No Dog Profiles Found</p>
                  <p className="text-[#78716C] text-sm mb-4">
                    You need to create a dog profile before generating recipes.
                  </p>
                  <Link href="/my-dogs/new">
                    <Button size="sm" className="bg-[#F97316] hover:bg-[#ea580c]">
                      Create Dog Profile
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
          ) : (
            <form onSubmit={onSubmit} className="space-y-6">
              <div>
                <Label htmlFor="dogId">Select Dog</Label>
                <select
                  id="dogId"
                  value={selectedDogId}
                  onChange={(e) => setSelectedDogId(e.target.value)}
                  required
                  autoComplete="off"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F97316]"
                >
                  <option value="">Choose a dog</option>
                  {dogs.map((dog) => (
                    <option key={dog?.id} value={dog?.id}>
                      {dog?.name ?? 'Unknown'} - {dog?.breed ?? 'Mixed Breed'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="recipeType">Recipe Type</Label>
                <div className="grid grid-cols-3 gap-3 mt-2">
                  {[
                    { value: 'regular', label: '🍖 Regular Meal', desc: 'Balanced daily nutrition' },
                    { value: 'dessert', label: '🍪 Healthy Treat', desc: 'Dog-safe dessert' },
                    { value: 'birthday_cake', label: '🎂 Birthday Cake', desc: 'Special celebration cake' },
                  ].map((type) => (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => setRecipeType(type.value as any)}
                      className={`p-4 rounded-lg border-2 text-left transition-all ${
                        recipeType === type.value
                          ? 'border-[#F97316] bg-[#FDF6E9]'
                          : 'border-gray-200 hover:border-[#F97316]/50'
                      }`}
                    >
                      <div className="text-lg font-medium text-[#1C1917]">{type.label}</div>
                      <div className="text-xs text-[#78716C] mt-1">{type.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Portion Size Selector */}
              <div>
                <Label htmlFor="portionSize">Batch Size</Label>
                <p className="text-sm text-[#78716C] mb-2">How much do you want to make?</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-2">
                  {PORTION_OPTIONS.map((portion) => {
                    const Icon = portion.icon;
                    return (
                      <button
                        key={portion.value}
                        type="button"
                        onClick={() => setPortionSize(portion.value)}
                        className={`p-4 rounded-lg border-2 text-left transition-all ${
                          portionSize === portion.value
                            ? 'border-[#F97316] bg-[#FDF6E9] shadow-md'
                            : 'border-gray-200 hover:border-[#F97316]/50'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <Icon className={`w-5 h-5 ${portionSize === portion.value ? 'text-[#F97316]' : 'text-[#78716C]'}`} />
                        </div>
                        <div className="text-sm font-medium text-[#1C1917]">{portion.label}</div>
                        <div className="text-xs text-[#78716C] mt-1">{portion.desc}</div>
                      </button>
                    );
                  })}
                </div>
                {selectedDog && (
                  <div className="mt-3 p-3 bg-[#FDF6E9] rounded-lg border border-[#F97316]/20">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-[#F97316]">📊</span>
                      <span className="text-[#1C1917]">
                        {portionSize === 'single' && (
                          <>This will make <strong>1 meal</strong> for {selectedDog.name}</>
                        )}
                        {portionSize === 'daily' && (
                          <>This will make <strong>2-3 meals</strong> for {selectedDog.name} (1 day's worth)</>
                        )}
                        {portionSize === '3day' && (
                          <>This will make <strong>~8 meals</strong> for {selectedDog.name} (3 days' worth)</>
                        )}
                        {portionSize === 'weekly' && (
                          <>This will make <strong>~18 meals</strong> for {selectedDog.name} (7 days' worth)</>
                        )}
                      </span>
                    </div>
                    {portionSize !== 'single' && (
                      <p className="text-xs text-[#78716C] mt-1">
                        {portionSize === 'weekly' ? 'Freeze portions for best freshness. Thaw in fridge overnight.' : 'Store in fridge for up to 3-4 days.'}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Dog Profile Summary - replaces kibble nutrition form */}
              <DogProfileSummary dog={selectedDog} />

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-[#F97316] hover:bg-[#ea580c]"
              >
                {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Generate Recipe
              </Button>
            </form>
          )}
        </motion.div>
      </div>

      <DisclaimerModal
        open={showDisclaimer}
        onClose={() => setShowDisclaimer(false)}
        onAccept={() => {
          setShowDisclaimer(false);
          if (generatedRecipe && disclaimerTier === 'standard') {
            saveRecipe();
          }
        }}
        tier={disclaimerTier}
        dogProfileId={selectedDogId}
        customMessage={errorMessage || undefined}
      />
    </div>
  );
}