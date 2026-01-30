import { Router, Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import { prisma } from '../index.js';
import { AppError } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import { goalValidation } from '../utils/validation.js';
import { calculateGoalProgress } from '../utils/calculations.js';

const router = Router();

// List goals
router.get('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status, type } = req.query;

    const where: any = { userId: req.user!.userId };
    if (status) where.status = status;
    if (type) where.type = type;

    const goals = await prisma.goal.findMany({
      where,
      orderBy: [{ status: 'asc' }, { dueDate: 'asc' }]
    });

    // Calculate progress for each goal
    const goalsWithProgress = goals.map(goal => ({
      ...goal,
      progressPercentage: calculateGoalProgress(goal.currentValue, goal.targetValue, goal.type)
    }));

    res.json(goalsWithProgress);
  } catch (error) {
    next(error);
  }
});

// Get single goal
router.get('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const goal = await prisma.goal.findFirst({
      where: {
        id,
        userId: req.user!.userId
      }
    });

    if (!goal) {
      throw new AppError('Goal not found', 404);
    }

    res.json({
      ...goal,
      progressPercentage: calculateGoalProgress(goal.currentValue, goal.targetValue, goal.type)
    });
  } catch (error) {
    next(error);
  }
});

// Create goal
router.post('/', authenticate, goalValidation, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { type, title, targetValue, unit, startDate, dueDate, exerciseId, notes } = req.body;

    // Validate exercise ID for exercise goals
    if (type === 'exercise_pr' && exerciseId) {
      const exercise = await prisma.exercise.findUnique({ where: { id: exerciseId } });
      if (!exercise) {
        throw new AppError('Exercise not found', 404);
      }
    }

    // Calculate initial current value based on goal type
    let currentValue = 0;

    if (type === 'weight') {
      // Get latest weight
      const latestWeight = await prisma.bodyMetric.findFirst({
        where: { userId: req.user!.userId, weight: { not: null } },
        orderBy: { date: 'desc' }
      });
      currentValue = latestWeight?.weight || 0;
    } else if (type === 'workouts_per_week') {
      // Get workouts this week
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      currentValue = await prisma.workout.count({
        where: {
          userId: req.user!.userId,
          isTemplate: false,
          dateTime: { gte: weekAgo }
        }
      });
    } else if (type === 'exercise_pr' && exerciseId) {
      // Get current PR for exercise
      const sets = await prisma.exerciseSet.findMany({
        where: {
          workoutExercise: {
            exerciseId,
            workout: { userId: req.user!.userId, isTemplate: false }
          }
        }
      });
      currentValue = Math.max(...sets.map(s => s.weight || 0), 0);
    }

    const goal = await prisma.goal.create({
      data: {
        userId: req.user!.userId,
        type,
        title,
        targetValue,
        currentValue,
        unit,
        startDate: new Date(startDate),
        dueDate: dueDate ? new Date(dueDate) : null,
        exerciseId,
        notes
      }
    });

    res.status(201).json({
      ...goal,
      progressPercentage: calculateGoalProgress(goal.currentValue, goal.targetValue, goal.type)
    });
  } catch (error) {
    next(error);
  }
});

// Update goal
router.put('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const existing = await prisma.goal.findFirst({
      where: { id, userId: req.user!.userId }
    });

    if (!existing) {
      throw new AppError('Goal not found', 404);
    }

    const { title, targetValue, currentValue, unit, dueDate, status, notes } = req.body;

    const goal = await prisma.goal.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(targetValue !== undefined && { targetValue }),
        ...(currentValue !== undefined && { currentValue }),
        ...(unit !== undefined && { unit }),
        ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
        ...(status && { status }),
        ...(notes !== undefined && { notes })
      }
    });

    res.json({
      ...goal,
      progressPercentage: calculateGoalProgress(goal.currentValue, goal.targetValue, goal.type)
    });
  } catch (error) {
    next(error);
  }
});

// Update goal progress
router.patch('/:id/progress', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const existing = await prisma.goal.findFirst({
      where: { id, userId: req.user!.userId }
    });

    if (!existing) {
      throw new AppError('Goal not found', 404);
    }

    const { currentValue } = req.body;

    if (currentValue === undefined) {
      throw new AppError('Current value is required', 400);
    }

    // Check if goal is completed
    let status = existing.status;
    const progress = calculateGoalProgress(currentValue, existing.targetValue, existing.type);
    if (progress >= 100) {
      status = 'completed';
    }

    const goal = await prisma.goal.update({
      where: { id },
      data: { currentValue, status }
    });

    res.json({
      ...goal,
      progressPercentage: progress
    });
  } catch (error) {
    next(error);
  }
});

// Delete goal
router.delete('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const existing = await prisma.goal.findFirst({
      where: { id, userId: req.user!.userId }
    });

    if (!existing) {
      throw new AppError('Goal not found', 404);
    }

    await prisma.goal.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

// Recalculate all active goals (can be called periodically)
router.post('/recalculate', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const now = new Date();

    const activeGoals = await prisma.goal.findMany({
      where: { userId, status: 'active' }
    });

    const updates = await Promise.all(activeGoals.map(async (goal) => {
      let currentValue = goal.currentValue;
      let status = goal.status;

      // Check if expired
      if (goal.dueDate && goal.dueDate < now) {
        status = 'expired';
      } else {
        // Recalculate current value
        if (goal.type === 'weight') {
          const latestWeight = await prisma.bodyMetric.findFirst({
            where: { userId, weight: { not: null } },
            orderBy: { date: 'desc' }
          });
          currentValue = latestWeight?.weight || 0;
        } else if (goal.type === 'workouts_per_week') {
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          currentValue = await prisma.workout.count({
            where: { userId, isTemplate: false, dateTime: { gte: weekAgo } }
          });
        } else if (goal.type === 'exercise_pr' && goal.exerciseId) {
          const sets = await prisma.exerciseSet.findMany({
            where: {
              workoutExercise: {
                exerciseId: goal.exerciseId,
                workout: { userId, isTemplate: false }
              }
            }
          });
          currentValue = Math.max(...sets.map(s => s.weight || 0), 0);
        }

        // Check if completed
        const progress = calculateGoalProgress(currentValue, goal.targetValue, goal.type);
        if (progress >= 100) {
          status = 'completed';
        }
      }

      return prisma.goal.update({
        where: { id: goal.id },
        data: { currentValue, status }
      });
    }));

    res.json({ updated: updates.length });
  } catch (error) {
    next(error);
  }
});

export default router;
