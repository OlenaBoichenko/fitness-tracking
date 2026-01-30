import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../index.js';
import { authenticate } from '../middleware/auth.js';
import { calculateGoalProgress, calculateStreak } from '../utils/calculations.js';

const router = Router();

// Get dashboard data
router.get('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    // Run queries in parallel for performance
    const [
      user,
      workoutsThisWeek,
      workoutsLastWeek,
      latestWeight,
      previousWeight,
      activeGoals,
      recentWorkouts,
      weekNutrition,
      workoutDates
    ] = await Promise.all([
      // User profile
      prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, units: true }
      }),

      // Workouts this week
      prisma.workout.count({
        where: { userId, isTemplate: false, dateTime: { gte: weekAgo } }
      }),

      // Workouts last week (for comparison)
      prisma.workout.count({
        where: {
          userId,
          isTemplate: false,
          dateTime: { gte: twoWeeksAgo, lt: weekAgo }
        }
      }),

      // Latest weight
      prisma.bodyMetric.findFirst({
        where: { userId, weight: { not: null } },
        orderBy: { date: 'desc' },
        select: { weight: true, date: true }
      }),

      // Previous weight (for comparison)
      prisma.bodyMetric.findFirst({
        where: { userId, weight: { not: null }, date: { lt: weekAgo } },
        orderBy: { date: 'desc' },
        select: { weight: true }
      }),

      // Active goals
      prisma.goal.findMany({
        where: { userId, status: 'active' },
        take: 5,
        orderBy: { dueDate: 'asc' }
      }),

      // Recent workouts
      prisma.workout.findMany({
        where: { userId, isTemplate: false },
        orderBy: { dateTime: 'desc' },
        take: 5,
        include: {
          exercises: {
            include: { exercise: true },
            take: 3
          }
        }
      }),

      // This week's nutrition
      prisma.mealDay.findMany({
        where: {
          userId,
          date: { gte: weekAgo }
        },
        include: { entries: true }
      }),

      // All workout dates for streak calculation
      prisma.workout.findMany({
        where: { userId, isTemplate: false },
        select: { dateTime: true },
        orderBy: { dateTime: 'desc' },
        take: 100
      })
    ]);

    // Calculate workout change
    const workoutChange = workoutsLastWeek > 0
      ? Math.round(((workoutsThisWeek - workoutsLastWeek) / workoutsLastWeek) * 100)
      : workoutsThisWeek > 0 ? 100 : 0;

    // Calculate weight change
    const weightChange = latestWeight?.weight && previousWeight?.weight
      ? Math.round((latestWeight.weight - previousWeight.weight) * 10) / 10
      : null;

    // Process goals
    const goalsWithProgress = activeGoals.map(g => ({
      id: g.id,
      title: g.title,
      type: g.type,
      progress: calculateGoalProgress(g.currentValue, g.targetValue, g.type),
      targetValue: g.targetValue,
      currentValue: g.currentValue,
      unit: g.unit,
      dueDate: g.dueDate
    }));

    // Calculate nutrition averages
    const nutritionDays = weekNutrition.length || 1;
    const nutritionTotals = weekNutrition.reduce((acc, day) => {
      const dayTotals = day.entries.reduce((dayAcc, entry) => ({
        calories: dayAcc.calories + entry.calories,
        protein: dayAcc.protein + entry.protein,
        fat: dayAcc.fat + entry.fat,
        carbs: dayAcc.carbs + entry.carbs
      }), { calories: 0, protein: 0, fat: 0, carbs: 0 });

      return {
        calories: acc.calories + dayTotals.calories,
        protein: acc.protein + dayTotals.protein,
        fat: acc.fat + dayTotals.fat,
        carbs: acc.carbs + dayTotals.carbs
      };
    }, { calories: 0, protein: 0, fat: 0, carbs: 0 });

    const avgNutrition = {
      calories: Math.round(nutritionTotals.calories / nutritionDays),
      protein: Math.round(nutritionTotals.protein / nutritionDays),
      fat: Math.round(nutritionTotals.fat / nutritionDays),
      carbs: Math.round(nutritionTotals.carbs / nutritionDays)
    };

    // Calculate streak
    const streak = calculateStreak(workoutDates.map(w => w.dateTime));

    // Format recent workouts
    const formattedWorkouts = recentWorkouts.map(w => ({
      id: w.id,
      dateTime: w.dateTime,
      type: w.type,
      durationMin: w.durationMin,
      exerciseCount: w.exercises.length,
      exercises: w.exercises.map(e => e.exercise.name).slice(0, 3)
    }));

    res.json({
      user: {
        name: user?.name,
        units: user?.units
      },
      summary: {
        workoutsThisWeek,
        workoutChange,
        currentWeight: latestWeight?.weight,
        lastWeightDate: latestWeight?.date,
        weightChange,
        streak,
        activeGoalsCount: activeGoals.length
      },
      goals: goalsWithProgress,
      recentWorkouts: formattedWorkouts,
      nutrition: {
        averages: avgNutrition,
        daysTracked: weekNutrition.length
      },
      quickActions: [
        { id: 'workout', label: 'Add Workout', icon: 'dumbbell', path: '/workouts/new' },
        { id: 'meal', label: 'Log Meal', icon: 'utensils', path: '/nutrition/today' },
        { id: 'weight', label: 'Log Weight', icon: 'scale', path: '/progress/add' }
      ]
    });
  } catch (error) {
    next(error);
  }
});

// Get recommendations (optional feature)
router.get('/recommendations', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const recommendations: Array<{ type: string; message: string; priority: number }> = [];

    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    // Check workout frequency
    const [thisWeek, lastWeek] = await Promise.all([
      prisma.workout.count({
        where: { userId, isTemplate: false, dateTime: { gte: weekAgo } }
      }),
      prisma.workout.count({
        where: { userId, isTemplate: false, dateTime: { gte: twoWeeksAgo, lt: weekAgo } }
      })
    ]);

    if (thisWeek < lastWeek * 0.7 && lastWeek > 0) {
      recommendations.push({
        type: 'workout',
        message: `Your workouts decreased by ${Math.round((1 - thisWeek / lastWeek) * 100)}% this week. Time to get back on track!`,
        priority: 1
      });
    }

    // Check if weight was logged recently
    const lastWeight = await prisma.bodyMetric.findFirst({
      where: { userId, weight: { not: null } },
      orderBy: { date: 'desc' }
    });

    if (!lastWeight || lastWeight.date < weekAgo) {
      recommendations.push({
        type: 'weight',
        message: 'Log your weight to track progress',
        priority: 2
      });
    }

    // Check nutrition tracking
    const nutritionDays = await prisma.mealDay.count({
      where: { userId, date: { gte: weekAgo } }
    });

    if (nutritionDays < 3) {
      recommendations.push({
        type: 'nutrition',
        message: 'Track your meals consistently for better insights',
        priority: 2
      });
    }

    // Check expiring goals
    const expiringGoals = await prisma.goal.findMany({
      where: {
        userId,
        status: 'active',
        dueDate: {
          gte: now,
          lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
        }
      }
    });

    expiringGoals.forEach(goal => {
      const progress = calculateGoalProgress(goal.currentValue, goal.targetValue, goal.type);
      if (progress < 80) {
        recommendations.push({
          type: 'goal',
          message: `Goal "${goal.title}" is due soon with only ${progress}% progress`,
          priority: 1
        });
      }
    });

    // Sort by priority
    recommendations.sort((a, b) => a.priority - b.priority);

    res.json(recommendations.slice(0, 5));
  } catch (error) {
    next(error);
  }
});

export default router;
