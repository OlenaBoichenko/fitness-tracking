import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../index.js';
import { AppError } from '../middleware/errorHandler.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

// List exercises (including custom)
router.get('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { search, category, muscleGroup, includeCustom } = req.query;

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
      where.name = { contains: search as string };
    }
    if (category) where.category = category;
    if (muscleGroup) where.muscleGroup = muscleGroup;

    const exercises = await prisma.exercise.findMany({
      where,
      orderBy: [{ isCustom: 'asc' }, { name: 'asc' }]
    });

    res.json(exercises);
  } catch (error) {
    next(error);
  }
});

// Get exercise by ID
router.get('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const exercise = await prisma.exercise.findFirst({
      where: {
        id: req.params.id,
        OR: [
          { isCustom: false },
          { isCustom: true, ownerUserId: req.user!.userId }
        ]
      }
    });

    if (!exercise) {
      throw new AppError('Exercise not found', 404);
    }

    res.json(exercise);
  } catch (error) {
    next(error);
  }
});

// Create custom exercise
router.post('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, category, muscleGroup, description } = req.body;

    if (!name || !category || !muscleGroup) {
      throw new AppError('Name, category, and muscle group are required', 400);
    }

    const exercise = await prisma.exercise.create({
      data: {
        name,
        category,
        muscleGroup,
        description,
        isCustom: true,
        ownerUserId: req.user!.userId
      }
    });

    res.status(201).json(exercise);
  } catch (error) {
    next(error);
  }
});

// Update custom exercise
router.put('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await prisma.exercise.findFirst({
      where: {
        id: req.params.id,
        isCustom: true,
        ownerUserId: req.user!.userId
      }
    });

    if (!existing) {
      throw new AppError('Custom exercise not found', 404);
    }

    const { name, category, muscleGroup, description } = req.body;

    const exercise = await prisma.exercise.update({
      where: { id: req.params.id },
      data: {
        ...(name && { name }),
        ...(category && { category }),
        ...(muscleGroup && { muscleGroup }),
        ...(description !== undefined && { description })
      }
    });

    res.json(exercise);
  } catch (error) {
    next(error);
  }
});

// Delete custom exercise
router.delete('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await prisma.exercise.findFirst({
      where: {
        id: req.params.id,
        isCustom: true,
        ownerUserId: req.user!.userId
      }
    });

    if (!existing) {
      throw new AppError('Custom exercise not found', 404);
    }

    await prisma.exercise.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

// Admin: Create global exercise
router.post('/admin', authenticate, requireRole('admin'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, category, muscleGroup, description } = req.body;

    const exercise = await prisma.exercise.create({
      data: {
        name,
        category,
        muscleGroup,
        description,
        isCustom: false
      }
    });

    res.status(201).json(exercise);
  } catch (error) {
    next(error);
  }
});

// Get exercise history (PR tracking)
router.get('/:id/history', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { startDate, endDate } = req.query;

    const workoutExercises = await prisma.workoutExercise.findMany({
      where: {
        exerciseId: req.params.id,
        workout: {
          userId: req.user!.userId,
          isTemplate: false,
          ...(startDate || endDate ? {
            dateTime: {
              ...(startDate && { gte: new Date(startDate as string) }),
              ...(endDate && { lte: new Date(endDate as string) })
            }
          } : {})
        }
      },
      include: {
        workout: { select: { dateTime: true } },
        sets: true
      },
      orderBy: { workout: { dateTime: 'asc' } }
    });

    // Calculate PR metrics
    let maxWeight = 0;
    let maxReps = 0;
    let max1RM = 0;
    let maxVolume = 0;

    const history = workoutExercises.map(we => {
      const sets = we.sets;
      const sessionMaxWeight = Math.max(...sets.map(s => s.weight || 0));
      const sessionMaxReps = Math.max(...sets.map(s => s.reps || 0));
      const sessionVolume = sets.reduce((sum, s) => sum + ((s.weight || 0) * (s.reps || 0)), 0);

      // Calculate estimated 1RM for each set
      const session1RMs = sets
        .filter(s => s.weight && s.reps)
        .map(s => s.weight! * (1 + s.reps! / 30));
      const sessionMax1RM = Math.max(...session1RMs, 0);

      if (sessionMaxWeight > maxWeight) maxWeight = sessionMaxWeight;
      if (sessionMaxReps > maxReps) maxReps = sessionMaxReps;
      if (sessionMax1RM > max1RM) max1RM = sessionMax1RM;
      if (sessionVolume > maxVolume) maxVolume = sessionVolume;

      return {
        date: we.workout.dateTime,
        sets: sets.map(s => ({
          reps: s.reps,
          weight: s.weight,
          durationSec: s.durationSec,
          distanceM: s.distanceM
        })),
        maxWeight: sessionMaxWeight,
        volume: sessionVolume,
        estimated1RM: Math.round(sessionMax1RM * 10) / 10
      };
    });

    res.json({
      exercise: { id: req.params.id },
      history,
      personalRecords: {
        maxWeight: Math.round(maxWeight * 10) / 10,
        maxReps,
        estimated1RM: Math.round(max1RM * 10) / 10,
        maxVolume: Math.round(maxVolume * 10) / 10
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
