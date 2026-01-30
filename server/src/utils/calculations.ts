// Calculate estimated 1RM using Epley formula
export const calculate1RM = (weight: number, reps: number): number => {
  if (reps === 1) return weight;
  if (reps <= 0 || weight <= 0) return 0;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
};

// Calculate BMR using Mifflin-St Jeor equation
export const calculateBMR = (
  weight: number, // kg
  height: number, // cm
  age: number,
  gender: 'male' | 'female'
): number => {
  const base = 10 * weight + 6.25 * height - 5 * age;
  return gender === 'male' ? base + 5 : base - 161;
};

// Calculate TDEE based on activity level
export const calculateTDEE = (
  bmr: number,
  activityLevel: string
): number => {
  const multipliers: Record<string, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9
  };
  return Math.round(bmr * (multipliers[activityLevel] || 1.55));
};

// Calculate macros from food entry
export const calculateMacros = (
  per100g: { calories: number; protein: number; fat: number; carbs: number },
  grams: number
) => {
  const factor = grams / 100;
  return {
    calories: Math.round(per100g.calories * factor * 10) / 10,
    protein: Math.round(per100g.protein * factor * 10) / 10,
    fat: Math.round(per100g.fat * factor * 10) / 10,
    carbs: Math.round(per100g.carbs * factor * 10) / 10
  };
};

// Calculate workout volume (tonnage)
export const calculateVolume = (sets: Array<{ reps?: number | null; weight?: number | null }>): number => {
  return sets.reduce((total, set) => {
    if (set.reps && set.weight) {
      return total + set.reps * set.weight;
    }
    return total;
  }, 0);
};

// Convert units
export const kgToLbs = (kg: number): number => Math.round(kg * 2.20462 * 10) / 10;
export const lbsToKg = (lbs: number): number => Math.round(lbs / 2.20462 * 10) / 10;
export const cmToInches = (cm: number): number => Math.round(cm / 2.54 * 10) / 10;
export const inchesToCm = (inches: number): number => Math.round(inches * 2.54 * 10) / 10;
export const kmToMiles = (km: number): number => Math.round(km * 0.621371 * 10) / 10;
export const milesToKm = (miles: number): number => Math.round(miles / 0.621371 * 10) / 10;

// Calculate goal progress percentage
export const calculateGoalProgress = (current: number, target: number, type: string): number => {
  if (target === 0) return 0;

  // For weight loss goals, progress is inverse
  if (type === 'weight' && current > target) {
    // Starting weight would be needed for accurate calculation
    // For now, just cap at 100%
    return Math.min(100, Math.round((current / target) * 100));
  }

  return Math.min(100, Math.round((current / target) * 100));
};

// Calculate streak (consecutive days with activity)
export const calculateStreak = (dates: Date[]): number => {
  if (dates.length === 0) return 0;

  const sorted = dates.sort((a, b) => b.getTime() - a.getTime());
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let streak = 0;
  let currentDate = today;

  for (const date of sorted) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);

    const diffDays = Math.floor((currentDate.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 0 || diffDays === 1) {
      streak++;
      currentDate = d;
    } else {
      break;
    }
  }

  return streak;
};
