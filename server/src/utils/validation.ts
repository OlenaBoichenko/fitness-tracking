import { body, param, query, ValidationChain } from 'express-validator';

// Auth validations
export const registerValidation: ValidationChain[] = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/[a-z]/)
    .withMessage('Password must contain lowercase letter')
    .matches(/[A-Z]/)
    .withMessage('Password must contain uppercase letter')
    .matches(/[0-9]/)
    .withMessage('Password must contain a number'),
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters')
];

export const loginValidation: ValidationChain[] = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

// Workout validations
export const workoutValidation: ValidationChain[] = [
  body('dateTime')
    .isISO8601()
    .withMessage('Valid date is required'),
  body('type')
    .isIn(['strength', 'cardio', 'flexibility', 'other'])
    .withMessage('Valid workout type is required'),
  body('durationMin')
    .optional()
    .isInt({ min: 1, max: 600 })
    .withMessage('Duration must be between 1 and 600 minutes'),
  body('rpe')
    .optional()
    .isInt({ min: 1, max: 10 })
    .withMessage('RPE must be between 1 and 10')
];

// Exercise set validation
export const setValidation: ValidationChain[] = [
  body('reps')
    .optional()
    .isInt({ min: 0, max: 1000 })
    .withMessage('Reps must be between 0 and 1000'),
  body('weight')
    .optional()
    .isFloat({ min: 0, max: 2000 })
    .withMessage('Weight must be between 0 and 2000'),
  body('durationSec')
    .optional()
    .isInt({ min: 0, max: 36000 })
    .withMessage('Duration must be reasonable'),
  body('distanceM')
    .optional()
    .isFloat({ min: 0, max: 100000 })
    .withMessage('Distance must be reasonable')
];

// Body metric validation
export const bodyMetricValidation: ValidationChain[] = [
  body('date')
    .isISO8601()
    .withMessage('Valid date is required'),
  body('weight')
    .optional()
    .isFloat({ min: 20, max: 500 })
    .withMessage('Weight must be between 20 and 500 kg'),
  body('bodyFatPct')
    .optional()
    .isFloat({ min: 1, max: 60 })
    .withMessage('Body fat percentage must be between 1 and 60')
];

// Meal entry validation
export const mealEntryValidation: ValidationChain[] = [
  body('date')
    .isISO8601()
    .withMessage('Valid date is required'),
  body('mealType')
    .isIn(['breakfast', 'lunch', 'dinner', 'snack'])
    .withMessage('Valid meal type is required'),
  body('foodId')
    .isInt({ min: 1 })
    .withMessage('Valid food ID is required'),
  body('grams')
    .isFloat({ min: 1, max: 5000 })
    .withMessage('Grams must be between 1 and 5000')
];

// Food validation
export const foodValidation: ValidationChain[] = [
  body('name')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Food name is required'),
  body('caloriesPer100g')
    .isFloat({ min: 0, max: 1000 })
    .withMessage('Calories must be between 0 and 1000 per 100g'),
  body('proteinPer100g')
    .isFloat({ min: 0, max: 100 })
    .withMessage('Protein must be between 0 and 100g per 100g'),
  body('fatPer100g')
    .isFloat({ min: 0, max: 100 })
    .withMessage('Fat must be between 0 and 100g per 100g'),
  body('carbsPer100g')
    .isFloat({ min: 0, max: 100 })
    .withMessage('Carbs must be between 0 and 100g per 100g')
];

// Goal validation
export const goalValidation: ValidationChain[] = [
  body('type')
    .isIn(['weight', 'workouts_per_week', 'exercise_pr', 'nutrition'])
    .withMessage('Valid goal type is required'),
  body('title')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Goal title is required'),
  body('targetValue')
    .isFloat({ min: 0 })
    .withMessage('Target value must be positive'),
  body('startDate')
    .isISO8601()
    .withMessage('Valid start date is required')
];

// Common validators - now uses Int IDs
export const idParam = (paramName: string): ValidationChain => {
  return param(paramName)
    .isInt({ min: 1 })
    .toInt()
    .withMessage(`Invalid ${paramName}`);
};

export const paginationQuery: ValidationChain[] = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
];

export const dateRangeQuery: ValidationChain[] = [
  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('Valid start date required'),
  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('Valid end date required')
];
