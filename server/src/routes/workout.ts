import { Router, Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import { prisma } from '../index.js';
import { AppError } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import { workoutValidation, idParam, paginationQuery, dateRangeQuery } from '../utils/validation.js';

const router = Router();

// List workouts with filters
router.get('/', authenticate, [...paginationQuery, ...dateRangeQuery], async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const { type, muscleGroup, exerciseId, startDate, endDate } = req.query;

    const where: any = {
      userId,
      isTemplate: false
    };

    if (type) where.type = type;
    if (startDate || endDate) {
      where.dateTime = {};
      if (startDate) where.dateTime.gte = new Date(startDate as string);
      if (endDate) where.dateTime.lte = new Date(endDate as string);
    }
    if (muscleGroup || exerciseId) {
      where.exercises = {
        some: {
          exercise: {
            ...(muscleGroup && { muscleGroup }),
            ...(exerciseId && { id: exerciseId })
          }
        }
      };
    }

    const [workouts, total] = await Promise.all([
      prisma.workout.findMany({
        where,
        skip,
        take: limit,
        orderBy: { dateTime: 'desc' },
        include: {
          exercises: {
            include: {
              exercise: true,
              sets: true
            },
            orderBy: { order: 'asc' }
          }
        }
      }),
      prisma.workout.count({ where })
    ]);

    res.json({
      workouts,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    next(error);
  }
});

// Get single workout
router.get('/:id', authenticate, idParam('id'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const workout = await prisma.workout.findFirst({
      where: {
        id,
        userId: req.user!.userId
      },
      include: {
        exercises: {
          include: {
            exercise: true,
            sets: { orderBy: { setNumber: 'asc' } }
          },
          orderBy: { order: 'asc' }
        }
      }
    });

    if (!workout) {
      throw new AppError('Workout not found', 404);
    }

    res.json(workout);
  } catch (error) {
    next(error);
  }
});

// Create workout
router.post('/', authenticate, workoutValidation, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { dateTime, type, durationMin, rpe, notes, exercises, isTemplate, templateName } = req.body;

    const workout = await prisma.workout.create({
      data: {
        userId: req.user!.userId,
        dateTime: new Date(dateTime),
        type,
        durationMin,
        rpe,
        notes,
        isTemplate: isTemplate || false,
        templateName,
        exercises: exercises ? {
          create: exercises.map((ex: any, index: number) => ({
            exerciseId: ex.exerciseId,
            order: index,
            sets: ex.sets ? {
              create: ex.sets.map((set: any, setIndex: number) => ({
                setNumber: setIndex + 1,
                reps: set.reps,
                weight: set.weight,
                durationSec: set.durationSec,
                distanceM: set.distanceM,
                restSec: set.restSec,
                notes: set.notes
              }))
            } : undefined
          }))
        } : undefined
      },
      include: {
        exercises: {
          include: {
            exercise: true,
            sets: true
          }
        }
      }
    });

    res.status(201).json(workout);
  } catch (error) {
    next(error);
  }
});

// Update workout
router.put('/:id', authenticate, idParam('id'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const { dateTime, type, durationMin, rpe, notes, exercises } = req.body;

    // Verify ownership
    const existing = await prisma.workout.findFirst({
      where: { id, userId: req.user!.userId }
    });

    if (!existing) {
      throw new AppError('Workout not found', 404);
    }

    // Delete existing exercises and recreate
    if (exercises) {
      await prisma.workoutExercise.deleteMany({ where: { workoutId: id } });
    }

    const workout = await prisma.workout.update({
      where: { id },
      data: {
        ...(dateTime && { dateTime: new Date(dateTime) }),
        ...(type && { type }),
        ...(durationMin !== undefined && { durationMin }),
        ...(rpe !== undefined && { rpe }),
        ...(notes !== undefined && { notes }),
        ...(exercises && {
          exercises: {
            create: exercises.map((ex: any, index: number) => ({
              exerciseId: ex.exerciseId,
              order: index,
              sets: ex.sets ? {
                create: ex.sets.map((set: any, setIndex: number) => ({
                  setNumber: setIndex + 1,
                  reps: set.reps,
                  weight: set.weight,
                  durationSec: set.durationSec,
                  distanceM: set.distanceM,
                  restSec: set.restSec,
                  notes: set.notes
                }))
              } : undefined
            }))
          }
        })
      },
      include: {
        exercises: {
          include: {
            exercise: true,
            sets: true
          }
        }
      }
    });

    res.json(workout);
  } catch (error) {
    next(error);
  }
});

// Delete workout
router.delete('/:id', authenticate, idParam('id'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const existing = await prisma.workout.findFirst({
      where: { id, userId: req.user!.userId }
    });

    if (!existing) {
      throw new AppError('Workout not found', 404);
    }

    await prisma.workout.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

// Copy workout
router.post('/:id/copy', authenticate, idParam('id'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const original = await prisma.workout.findFirst({
      where: { id, userId: req.user!.userId },
      include: {
        exercises: {
          include: { sets: true }
        }
      }
    });

    if (!original) {
      throw new AppError('Workout not found', 404);
    }

    const { dateTime } = req.body;

    const copy = await prisma.workout.create({
      data: {
        userId: req.user!.userId,
        dateTime: dateTime ? new Date(dateTime) : new Date(),
        type: original.type,
        durationMin: original.durationMin,
        notes: original.notes,
        exercises: {
          create: original.exercises.map((ex) => ({
            exerciseId: ex.exerciseId,
            order: ex.order,
            sets: {
              create: ex.sets.map((set) => ({
                setNumber: set.setNumber,
                reps: set.reps,
                weight: set.weight,
                durationSec: set.durationSec,
                distanceM: set.distanceM,
                restSec: set.restSec
              }))
            }
          }))
        }
      },
      include: {
        exercises: {
          include: {
            exercise: true,
            sets: true
          }
        }
      }
    });

    res.status(201).json(copy);
  } catch (error) {
    next(error);
  }
});

// Get templates
router.get('/templates/list', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const templates = await prisma.workout.findMany({
      where: {
        userId: req.user!.userId,
        isTemplate: true
      },
      include: {
        exercises: {
          include: {
            exercise: true,
            sets: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(templates);
  } catch (error) {
    next(error);
  }
});

// Create workout from template
router.post('/templates/:id/apply', authenticate, idParam('id'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const template = await prisma.workout.findFirst({
      where: {
        id,
        userId: req.user!.userId,
        isTemplate: true
      },
      include: {
        exercises: {
          include: { sets: true }
        }
      }
    });

    if (!template) {
      throw new AppError('Template not found', 404);
    }

    const { dateTime } = req.body;

    const workout = await prisma.workout.create({
      data: {
        userId: req.user!.userId,
        dateTime: dateTime ? new Date(dateTime) : new Date(),
        type: template.type,
        durationMin: template.durationMin,
        notes: template.notes,
        isTemplate: false,
        exercises: {
          create: template.exercises.map((ex) => ({
            exerciseId: ex.exerciseId,
            order: ex.order,
            sets: {
              create: ex.sets.map((set) => ({
                setNumber: set.setNumber,
                reps: set.reps,
                weight: set.weight,
                durationSec: set.durationSec,
                distanceM: set.distanceM,
                restSec: set.restSec
              }))
            }
          }))
        }
      },
      include: {
        exercises: {
          include: {
            exercise: true,
            sets: true
          }
        }
      }
    });

    res.status(201).json(workout);
  } catch (error) {
    next(error);
  }
});

export default router;
