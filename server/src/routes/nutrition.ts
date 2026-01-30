import { Router, Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import { prisma } from '../index.js';
import { AppError } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import { mealEntryValidation, foodValidation } from '../utils/validation.js';
import { calculateMacros } from '../utils/calculations.js';

const router = Router();

// Get meal day with entries
router.get('/days/:date', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const date = new Date(req.params.date);
    date.setHours(0, 0, 0, 0);

    let mealDay = await prisma.mealDay.findFirst({
      where: {
        userId: req.user!.userId,
        date
      },
      include: {
        entries: {
          include: { food: true },
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    if (!mealDay) {
      // Return empty structure
      return res.json({
        date,
        entries: [],
        totals: { calories: 0, protein: 0, fat: 0, carbs: 0 }
      });
    }

    // Calculate totals
    const totals = mealDay.entries.reduce((acc, entry) => ({
      calories: acc.calories + entry.calories,
      protein: acc.protein + entry.protein,
      fat: acc.fat + entry.fat,
      carbs: acc.carbs + entry.carbs
    }), { calories: 0, protein: 0, fat: 0, carbs: 0 });

    res.json({
      ...mealDay,
      totals: {
        calories: Math.round(totals.calories),
        protein: Math.round(totals.protein * 10) / 10,
        fat: Math.round(totals.fat * 10) / 10,
        carbs: Math.round(totals.carbs * 10) / 10
      }
    });
  } catch (error) {
    next(error);
  }
});

// Get nutrition summary for date range
router.get('/summary', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { startDate, endDate } = req.query;

    const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate as string) : new Date();

    const mealDays = await prisma.mealDay.findMany({
      where: {
        userId: req.user!.userId,
        date: {
          gte: start,
          lte: end
        }
      },
      include: {
        entries: true
      },
      orderBy: { date: 'asc' }
    });

    const dailyData = mealDays.map(day => {
      const totals = day.entries.reduce((acc, entry) => ({
        calories: acc.calories + entry.calories,
        protein: acc.protein + entry.protein,
        fat: acc.fat + entry.fat,
        carbs: acc.carbs + entry.carbs
      }), { calories: 0, protein: 0, fat: 0, carbs: 0 });

      return {
        date: day.date,
        calories: Math.round(totals.calories),
        protein: Math.round(totals.protein * 10) / 10,
        fat: Math.round(totals.fat * 10) / 10,
        carbs: Math.round(totals.carbs * 10) / 10
      };
    });

    // Calculate averages
    const daysCount = dailyData.length || 1;
    const avgCalories = Math.round(dailyData.reduce((sum, d) => sum + d.calories, 0) / daysCount);
    const avgProtein = Math.round(dailyData.reduce((sum, d) => sum + d.protein, 0) / daysCount * 10) / 10;
    const avgFat = Math.round(dailyData.reduce((sum, d) => sum + d.fat, 0) / daysCount * 10) / 10;
    const avgCarbs = Math.round(dailyData.reduce((sum, d) => sum + d.carbs, 0) / daysCount * 10) / 10;

    res.json({
      startDate: start,
      endDate: end,
      dailyData,
      averages: {
        calories: avgCalories,
        protein: avgProtein,
        fat: avgFat,
        carbs: avgCarbs
      }
    });
  } catch (error) {
    next(error);
  }
});

// Add meal entry
router.post('/entries', authenticate, mealEntryValidation, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { date, mealType, foodId, grams, notes } = req.body;
    const entryDate = new Date(date);
    entryDate.setHours(0, 0, 0, 0);

    // Get or create meal day
    let mealDay = await prisma.mealDay.findFirst({
      where: {
        userId: req.user!.userId,
        date: entryDate
      }
    });

    if (!mealDay) {
      mealDay = await prisma.mealDay.create({
        data: {
          userId: req.user!.userId,
          date: entryDate
        }
      });
    }

    // Get food and calculate macros (foodId is now Int)
    const food = await prisma.food.findUnique({ where: { id: foodId } });
    if (!food) {
      throw new AppError('Food not found', 404);
    }

    const macros = calculateMacros({
      calories: food.caloriesPer100g,
      protein: food.proteinPer100g,
      fat: food.fatPer100g,
      carbs: food.carbsPer100g
    }, grams);

    const entry = await prisma.mealEntry.create({
      data: {
        mealDayId: mealDay.id,
        mealType,
        foodId,
        grams,
        calories: macros.calories,
        protein: macros.protein,
        fat: macros.fat,
        carbs: macros.carbs,
        notes
      },
      include: { food: true }
    });

    res.status(201).json(entry);
  } catch (error) {
    next(error);
  }
});

// Update meal entry
router.put('/entries/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const existing = await prisma.mealEntry.findFirst({
      where: { id },
      include: {
        mealDay: { select: { userId: true } }
      }
    });

    if (!existing || existing.mealDay.userId !== req.user!.userId) {
      throw new AppError('Entry not found', 404);
    }

    const { mealType, foodId, grams, notes } = req.body;

    let macros = null;
    if (grams || foodId) {
      const food = await prisma.food.findUnique({
        where: { id: foodId || existing.foodId }
      });
      if (food) {
        macros = calculateMacros({
          calories: food.caloriesPer100g,
          protein: food.proteinPer100g,
          fat: food.fatPer100g,
          carbs: food.carbsPer100g
        }, grams || existing.grams);
      }
    }

    const entry = await prisma.mealEntry.update({
      where: { id },
      data: {
        ...(mealType && { mealType }),
        ...(foodId && { foodId }),
        ...(grams && { grams }),
        ...(macros && {
          calories: macros.calories,
          protein: macros.protein,
          fat: macros.fat,
          carbs: macros.carbs
        }),
        ...(notes !== undefined && { notes })
      },
      include: { food: true }
    });

    res.json(entry);
  } catch (error) {
    next(error);
  }
});

// Delete meal entry
router.delete('/entries/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const existing = await prisma.mealEntry.findFirst({
      where: { id },
      include: {
        mealDay: { select: { userId: true } }
      }
    });

    if (!existing || existing.mealDay.userId !== req.user!.userId) {
      throw new AppError('Entry not found', 404);
    }

    await prisma.mealEntry.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

// List foods
router.get('/foods', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { search, includeCustom } = req.query;

    const where: any = {
      OR: [
        { isCustom: false },
        { isCustom: true, ownerUserId: req.user!.userId }
      ]
    };

    if (includeCustom === 'false') {
      where.OR = [{ isCustom: false }];
    }

    if (search) {
      where.AND = {
        OR: [
          { name: { contains: search as string, mode: 'insensitive' } },
          { brand: { contains: search as string, mode: 'insensitive' } }
        ]
      };
    }

    const foods = await prisma.food.findMany({
      where,
      orderBy: [{ isCustom: 'asc' }, { name: 'asc' }],
      take: 50
    });

    res.json(foods);
  } catch (error) {
    next(error);
  }
});

// Create custom food
router.post('/foods', authenticate, foodValidation, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, brand, caloriesPer100g, proteinPer100g, fatPer100g, carbsPer100g, fiberPer100g } = req.body;

    const food = await prisma.food.create({
      data: {
        name,
        brand,
        caloriesPer100g,
        proteinPer100g,
        fatPer100g,
        carbsPer100g,
        fiberPer100g,
        isCustom: true,
        ownerUserId: req.user!.userId
      }
    });

    res.status(201).json(food);
  } catch (error) {
    next(error);
  }
});

// Update custom food
router.put('/foods/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const existing = await prisma.food.findFirst({
      where: {
        id,
        isCustom: true,
        ownerUserId: req.user!.userId
      }
    });

    if (!existing) {
      throw new AppError('Custom food not found', 404);
    }

    const { name, brand, caloriesPer100g, proteinPer100g, fatPer100g, carbsPer100g, fiberPer100g } = req.body;

    const food = await prisma.food.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(brand !== undefined && { brand }),
        ...(caloriesPer100g !== undefined && { caloriesPer100g }),
        ...(proteinPer100g !== undefined && { proteinPer100g }),
        ...(fatPer100g !== undefined && { fatPer100g }),
        ...(carbsPer100g !== undefined && { carbsPer100g }),
        ...(fiberPer100g !== undefined && { fiberPer100g })
      }
    });

    res.json(food);
  } catch (error) {
    next(error);
  }
});

// Delete custom food
router.delete('/foods/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const existing = await prisma.food.findFirst({
      where: {
        id,
        isCustom: true,
        ownerUserId: req.user!.userId
      }
    });

    if (!existing) {
      throw new AppError('Custom food not found', 404);
    }

    await prisma.food.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
