'use client';

import {
  AlertTriangle,
  ThumbsDown,
  Heart,
  Activity,
  Flame,
  Pill,
  Dog,
  Scale,
  Calendar,
  Sparkles,
  Leaf,
} from 'lucide-react';

interface DogProfile {
  id: string;
  name: string;
  breed?: string;
  weight: number;
  age: number;
  size: string;
  lifeStage: string;
  activityLevel: string;
  allergies?: string[];
  healthConditions?: string[];
  dietaryRestrictions?: string[];
  medications?: string[];
  dailyCalories?: number;
  nutritionPhilosophy?: string;
  conditionDiet?: string;
  ayurvedicDosha?: string;
  tcvmConstitution?: string;
  tcvmThermalNature?: string;
}

interface DogProfileSummaryProps {
  dog: DogProfile | null;
}

export function DogProfileSummary({ dog }: DogProfileSummaryProps) {
  if (!dog) {
    return (
      <div className="border-t pt-6">
        <div className="text-center text-[#78716C] py-8">
          <Dog className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>Select a dog to view their profile summary</p>
        </div>
      </div>
    );
  }

  const allergies = Array.isArray(dog.allergies) ? dog.allergies : [];
  const healthConditions = Array.isArray(dog.healthConditions) ? dog.healthConditions : [];
  const dietaryRestrictions = Array.isArray(dog.dietaryRestrictions) ? dog.dietaryRestrictions : [];
  const medications = Array.isArray(dog.medications) ? dog.medications : [];

  const activityLabels: Record<string, { label: string; color: string }> = {
    low: { label: 'Low Activity', color: 'bg-blue-100 text-blue-700' },
    moderate: { label: 'Moderate Activity', color: 'bg-green-100 text-green-700' },
    high: { label: 'High Activity', color: 'bg-orange-100 text-orange-700' },
  };

  const lifeStageLabels: Record<string, string> = {
    puppy: '🐶 Puppy',
    adult: '🐕 Adult',
    senior: '🐕‍🦺 Senior',
  };

  const activity = activityLabels[dog.activityLevel] || activityLabels.moderate;

  return (
    <div className="border-t pt-6 space-y-5">
      <div className="flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-[#F97316]" />
        <h3 className="text-lg font-semibold text-[#1C1917]">{dog.name}'s Profile Summary</h3>
      </div>

      <p className="text-sm text-[#78716C]">
        This information helps generate personalized recipes tailored to your dog's needs
      </p>

      {/* Basic Info Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {dog.breed && (
          <div className="flex items-center gap-2 px-3 py-2 bg-[#FDF6E9] rounded-lg">
            <Dog className="w-4 h-4 text-[#F97316]" />
            <span className="text-sm text-[#1C1917] font-medium truncate">{dog.breed}</span>
          </div>
        )}
        <div className="flex items-center gap-2 px-3 py-2 bg-[#FDF6E9] rounded-lg">
          <Scale className="w-4 h-4 text-[#F97316]" />
          <span className="text-sm text-[#1C1917] font-medium">{dog.weight} lbs</span>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 bg-[#FDF6E9] rounded-lg">
          <Calendar className="w-4 h-4 text-[#F97316]" />
          <span className="text-sm text-[#1C1917] font-medium">
            {dog.age < 1 ? `${Math.round(dog.age * 12)} months` : `${dog.age} years`}
          </span>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 bg-[#FDF6E9] rounded-lg">
          <span className="text-sm text-[#1C1917] font-medium">
            {lifeStageLabels[dog.lifeStage] || dog.lifeStage}
          </span>
        </div>
      </div>

      {/* Activity Level & Daily Calories */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
          <div className={`p-2 rounded-full ${activity.color}`}>
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs text-[#78716C]">Activity Level</p>
            <p className="text-sm font-semibold text-[#1C1917]">{activity.label}</p>
          </div>
        </div>

        {dog.dailyCalories && (
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
            <div className="p-2 rounded-full bg-red-100 text-red-700">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-[#78716C]">Daily Calorie Needs</p>
              <p className="text-sm font-semibold text-[#1C1917]">{dog.dailyCalories} kcal/day</p>
            </div>
          </div>
        )}
      </div>

      {/* Allergies Section */}
      {allergies.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-500" />
            <h4 className="text-sm font-semibold text-[#1C1917]">Allergies</h4>
          </div>
          <div className="flex flex-wrap gap-2">
            {allergies.map((allergy, index) => (
              <span
                key={index}
                className="px-3 py-1 bg-red-50 text-red-700 border border-red-200 rounded-full text-sm font-medium"
              >
                {allergy}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Dietary Restrictions / Dislikes Section */}
      {dietaryRestrictions.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <ThumbsDown className="w-4 h-4 text-amber-500" />
            <h4 className="text-sm font-semibold text-[#1C1917]">Dietary Restrictions & Dislikes</h4>
          </div>
          <div className="flex flex-wrap gap-2">
            {dietaryRestrictions.map((restriction, index) => (
              <span
                key={index}
                className="px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full text-sm font-medium"
              >
                {restriction}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Health Conditions Section */}
      {healthConditions.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-pink-500" />
            <h4 className="text-sm font-semibold text-[#1C1917]">Health Conditions</h4>
          </div>
          <div className="flex flex-wrap gap-2">
            {healthConditions.map((condition, index) => (
              <span
                key={index}
                className="px-3 py-1 bg-pink-50 text-pink-700 border border-pink-200 rounded-full text-sm font-medium"
              >
                {condition}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Medications Section */}
      {medications.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Pill className="w-4 h-4 text-purple-500" />
            <h4 className="text-sm font-semibold text-[#1C1917]">Current Medications</h4>
          </div>
          <div className="flex flex-wrap gap-2">
            {medications.map((medication, index) => (
              <span
                key={index}
                className="px-3 py-1 bg-purple-50 text-purple-700 border border-purple-200 rounded-full text-sm font-medium"
              >
                {medication}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Holistic Options Section - PROMINENTLY DISPLAYED */}
      {(dog.ayurvedicDosha || dog.tcvmConstitution || dog.tcvmThermalNature) && (
        <div className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border-2 border-green-400">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1.5 bg-green-500 rounded-full">
              <Leaf className="w-4 h-4 text-white" />
            </div>
            <h4 className="text-sm font-semibold text-[#1C1917]">🌿 Holistic Options Active</h4>
          </div>
          <p className="text-xs text-green-700 mb-3">
            Your recipe will be customized based on these traditional healing system preferences:
          </p>
          <div className="flex flex-wrap gap-2">
            {dog.ayurvedicDosha && (
              <span className="px-3 py-1.5 bg-green-500 text-white rounded-full text-sm font-semibold flex items-center gap-1">
                <span>🧘</span> Ayurvedic: {dog.ayurvedicDosha.charAt(0).toUpperCase() + dog.ayurvedicDosha.slice(1)} Dosha
              </span>
            )}
            {dog.tcvmConstitution && (
              <span className="px-3 py-1.5 bg-amber-500 text-white rounded-full text-sm font-semibold flex items-center gap-1">
                <span>☯️</span> TCVM: {dog.tcvmConstitution.charAt(0).toUpperCase() + dog.tcvmConstitution.slice(1)} Element
              </span>
            )}
            {dog.tcvmThermalNature && (
              <span className="px-3 py-1.5 bg-blue-500 text-white rounded-full text-sm font-semibold flex items-center gap-1">
                {dog.tcvmThermalNature === 'yang-hot' ? '🔥' : dog.tcvmThermalNature === 'yin-cold' ? '❄️' : '⚖️'}
                {' '}{dog.tcvmThermalNature.replace('-', ' / ')}
              </span>
            )}
          </div>
          {dog.ayurvedicDosha && (
            <div className="mt-3 text-xs text-green-700 bg-white/60 p-2 rounded">
              <strong>What this means:</strong>{' '}
              {dog.ayurvedicDosha === 'pitta' && 'Recipe will use cooling ingredients (turkey, zucchini, barley, coconut oil) to balance heat and inflammation.'}
              {dog.ayurvedicDosha === 'vata' && 'Recipe will use warming, grounding ingredients (chicken, sweet potato, rice, olive oil) to calm nervous energy.'}
              {dog.ayurvedicDosha === 'kapha' && 'Recipe will use light, stimulating ingredients (lean turkey, broccoli, barley, turmeric) to boost metabolism.'}
            </div>
          )}
        </div>
      )}

      {/* Special Diets */}
      {(dog.nutritionPhilosophy || dog.conditionDiet) && (
        <div className="p-3 bg-gradient-to-r from-[#FDF6E9] to-orange-50 rounded-lg border border-[#F97316]/20">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-4 h-4 text-[#F97316]" />
            <h4 className="text-sm font-semibold text-[#1C1917]">Special Diet Preferences</h4>
          </div>
          <div className="flex flex-wrap gap-2">
            {dog.nutritionPhilosophy && (
              <span className="px-3 py-1 bg-white text-[#F97316] border border-[#F97316]/30 rounded-full text-sm font-medium">
                {dog.nutritionPhilosophy} Diet
              </span>
            )}
            {dog.conditionDiet && (
              <span className="px-3 py-1 bg-white text-[#F97316] border border-[#F97316]/30 rounded-full text-sm font-medium capitalize">
                {dog.conditionDiet.replace('-', ' ')} Diet
              </span>
            )}
          </div>
        </div>
      )}

      {/* Empty State for No Restrictions */}
      {allergies.length === 0 &&
        dietaryRestrictions.length === 0 &&
        healthConditions.length === 0 &&
        medications.length === 0 && (
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center gap-2 text-green-700">
              <Heart className="w-4 h-4" />
              <span className="text-sm font-medium">
                No allergies, restrictions, or health conditions recorded
              </span>
            </div>
            <p className="text-xs text-green-600 mt-1 ml-6">
              Recipes will be generated without dietary restrictions
            </p>
          </div>
        )}
    </div>
  );
}
