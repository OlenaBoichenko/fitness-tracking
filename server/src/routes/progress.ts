import { Router, Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import { prisma } from '../index.js';
import { AppError } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import { bodyMetricValidation, dateRangeQuery } from '../utils/validation.js';

const router = Router();

// Get body metrics with optional date range
router.get('/metrics', authenticate, dateRangeQuery, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { startDate, endDate, type } = req.query;

    const where: any = { userId: req.user!.userId };

    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate as string);
      if (endDate) where.date.lte = new Date(endDate as string);
    }

    const metrics = await prisma.bodyMetric.findMany({
      where,
      orderBy: { date: 'desc' }
    });

    // If type specified, filter to that metric only
    if (type && typeof type === 'string') {
      const filtered = metrics.map(m => ({
        id: m.id,
        date: m.date,
        value: (m as any)[type],
        notes: m.notes
      })).filter(m => m.value !== null);

      return res.json(filtered);
    }

    res.json(metrics);
  } catch (error) {
    next(error);
  }
});

// Add body metric
router.post('/metrics', authenticate, bodyMetricValidation, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { date, weight, bodyFatPct, chest, waist, hips, biceps, thighs, notes } = req.body;

    const metric = await prisma.bodyMetric.create({
      data: {
        userId: req.user!.userId,
        date: new Date(date),
        weight,
        bodyFatPct,
        chest,
        waist,
        hips,
        biceps,
        thighs,
        notes
      }
    });

    // Update user's current weight
    if (weight) {
      await prisma.user.update({
        where: { id: req.user!.userId },
        data: { weight }
      });
    }

    res.status(201).json(metric);
  } catch (error) {
    next(error);
  }
});

// Update body metric
router.put('/metrics/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const existing = await prisma.bodyMetric.findFirst({
      where: { id, userId: req.user!.userId }
    });

    if (!existing) {
      throw new AppError('Metric not found', 404);
    }

    const { date, weight, bodyFatPct, chest, waist, hips, biceps, thighs, notes } = req.body;

    const metric = await prisma.bodyMetric.update({
      where: { id },
      data: {
        ...(date && { date: new Date(date) }),
        ...(weight !== undefined && { weight }),
        ...(bodyFatPct !== undefined && { bodyFatPct }),
        ...(chest !== undefined && { chest }),
        ...(waist !== undefined && { waist }),
        ...(hips !== undefined && { hips }),
        ...(biceps !== undefined && { biceps }),
        ...(thighs !== undefined && { thighs }),
        ...(notes !== undefined && { notes })
      }
    });

    res.json(metric);
  } catch (error) {
    next(error);
  }
});

// Delete body metric
router.delete('/metrics/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const existing = await prisma.bodyMetric.findFirst({
      where: { id, userId: req.user!.userId }
    });

    if (!existing) {
      throw new AppError('Metric not found', 404);
    }

    await prisma.bodyMetric.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

// Get charts data
router.get('/charts', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { period, metric } = req.query;

    const now = new Date();
    let startDate: Date;

    switch (period) {
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'quarter':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case 'year':
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    // Weight/body metrics chart
    const bodyMetrics = await prisma.bodyMetric.findMany({
      where: {
        userId: req.user!.userId,
        date: { gte: startDate }
      },
      orderBy: { date: 'asc' },
      select: {
        date: true,
        weight: true,
        bodyFatPct: true
      }
    });

    // Workout volume chart
    const workouts = await prisma.workout.findMany({
      where: {
        userId: req.user!.userId,
        isTemplate: false,
        dateTime: { gte: startDate }
      },
      include: {
        exercises: {
          include: { sets: true }
        }
      },
      orderBy: { dateTime: 'asc' }
    });

    const workoutData = workouts.map(w => {
      const totalVolume = w.exercises.reduce((sum, ex) => {
        return sum + ex.sets.reduce((setSum, s) => {
          return setSum + ((s.weight || 0) * (s.reps || 0));
        }, 0);
      }, 0);

      const totalSets = w.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
      const totalReps = w.exercises.reduce((sum, ex) => {
        return sum + ex.sets.reduce((setSum, s) => setSum + (s.reps || 0), 0);
      }, 0);

      return {
        date: w.dateTime,
        type: w.type,
        duration: w.durationMin,
        volume: Math.round(totalVolume),
        sets: totalSets,
        reps: totalReps
      };
    });

    res.json({
      period,
      startDate,
      endDate: now,
      bodyMetrics,
      workouts: workoutData
    });
  } catch (error) {
    next(error);
  }
});

// Get summary statistics
router.get('/summary', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Workouts this week
    const workoutsThisWeek = await prisma.workout.count({
      where: {
        userId: req.user!.userId,
        isTemplate: false,
        dateTime: { gte: weekAgo }
      }
    });

    // Total workouts
    const totalWorkouts = await prisma.workout.count({
      where: {
        userId: req.user!.userId,
        isTemplate: false
      }
    });

    // Latest weight
    const latestWeight = await prisma.bodyMetric.findFirst({
      where: { userId: req.user!.userId, weight: { not: null } },
      orderBy: { date: 'desc' },
      select: { weight: true, date: true }
    });

    // Weight change (last month)
    const monthAgoWeight = await prisma.bodyMetric.findFirst({
      where: {
        userId: req.user!.userId,
        weight: { not: null },
        date: { lte: monthAgo }
      },
      orderBy: { date: 'desc' },
      select: { weight: true }
    });

    const weightChange = latestWeight?.weight && monthAgoWeight?.weight
      ? Math.round((latestWeight.weight - monthAgoWeight.weight) * 10) / 10
      : null;

    // Active goals
    const activeGoals = await prisma.goal.count({
      where: {
        userId: req.user!.userId,
        status: 'active'
      }
    });

    // Completed goals this month
    const completedGoalsThisMonth = await prisma.goal.count({
      where: {
        userId: req.user!.userId,
        status: 'completed',
        updatedAt: { gte: monthAgo }
      }
    });

    res.json({
      workoutsThisWeek,
      totalWorkouts,
      currentWeight: latestWeight?.weight,
      lastWeightDate: latestWeight?.date,
      weightChangeLastMonth: weightChange,
      activeGoals,
      completedGoalsThisMonth
    });
  } catch (error) {
    next(error);
  }
});

export default router;
