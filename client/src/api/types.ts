// API Types
export type User = {
  id: number;
  email: string;
  name: string;
  role: string;
  gender?: string;
  birthDate?: string;
  height?: number;
  weight?: number;
  activityLevel?: string;
  units: string;
  locale: string;
};

export type Workout = {
  id: number;
  dateTime: string;
  type: string;
  durationMin?: number;
  rpe?: number;
  notes?: string;
  isTemplate: boolean;
  templateName?: string;
  exercises: WorkoutExercise[];
};

export type WorkoutExercise = {
  id: number;
  exerciseId: number;
  order: number;
  exercise: Exercise;
  sets: ExerciseSet[];
};

export type Exercise = {
  id: number;
  name: string;
  category: string;
  muscleGroup: string;
  description?: string;
  isCustom: boolean;
};

export type ExerciseSet = {
  id: number;
  setNumber: number;
  reps?: number;
  weight?: number;
  durationSec?: number;
  distanceM?: number;
  restSec?: number;
  notes?: string;
};

export type BodyMetric = {
  id: number;
  date: string;
  weight?: number;
  bodyFatPct?: number;
  chest?: number;
  waist?: number;
  hips?: number;
  biceps?: number;
  thighs?: number;
  notes?: string;
};

export type Goal = {
  id: number;
  type: string;
  title: string;
  targetValue: number;
  currentValue: number;
  unit?: string;
  startDate: string;
  dueDate?: string;
  status: string;
  exerciseId?: number;
  notes?: string;
  progressPercentage: number;
};

export type Food = {
  id: number;
  name: string;
  brand?: string;
  caloriesPer100g: number;
  proteinPer100g: number;
  fatPer100g: number;
  carbsPer100g: number;
  fiberPer100g?: number;
  isCustom: boolean;
};

export type MealEntry = {
  id: number;
  mealType: string;
  foodId: number;
  food: Food;
  grams: number;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  notes?: string;
};

export type MealDay = {
  id: number;
  date: string;
  entries: MealEntry[];
  totals: {
    calories: number;
    protein: number;
    fat: number;
    carbs: number;
  };
};

export type DashboardData = {
  user: {
    name: string;
    units: string;
  };
  summary: {
    workoutsThisWeek: number;
    workoutChange: number;
    currentWeight?: number;
    lastWeightDate?: string;
    weightChange?: number;
    streak: number;
    activeGoalsCount: number;
  };
  goals: Array<{
    id: number;
    title: string;
    type: string;
    progress: number;
    targetValue: number;
    currentValue: number;
    unit?: string;
    dueDate?: string;
  }>;
  recentWorkouts: Array<{
    id: number;
    dateTime: string;
    type: string;
    durationMin?: number;
    exerciseCount: number;
    exercises: string[];
  }>;
  nutrition: {
    averages: {
      calories: number;
      protein: number;
      fat: number;
      carbs: number;
    };
    daysTracked: number;
  };
  quickActions: Array<{
    id: string;
    label: string;
    icon: string;
    path: string;
  }>;
};
