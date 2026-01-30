import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../index.js';
import { AppError } from '../middleware/errorHandler.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

// Get current user profile
router.get('/profile', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        gender: true,
        birthDate: true,
        height: true,
        weight: true,
        activityLevel: true,
        units: true,
        locale: true,
        isEmailVerified: true,
        createdAt: true
      }
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    res.json(user);
  } catch (error) {
    next(error);
  }
});

// Update profile
router.put('/profile', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, gender, birthDate, height, weight, activityLevel, units, locale } = req.body;

    const user = await prisma.user.update({
      where: { id: req.user!.userId },
      data: {
        ...(name && { name }),
        ...(gender !== undefined && { gender }),
        ...(birthDate !== undefined && { birthDate: birthDate ? new Date(birthDate) : null }),
        ...(height !== undefined && { height }),
        ...(weight !== undefined && { weight }),
        ...(activityLevel !== undefined && { activityLevel }),
        ...(units && { units }),
        ...(locale && { locale })
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        gender: true,
        birthDate: true,
        height: true,
        weight: true,
        activityLevel: true,
        units: true,
        locale: true
      }
    });

    res.json(user);
  } catch (error) {
    next(error);
  }
});

// Export user data (GDPR compliance)
router.get('/export', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const format = req.query.format as string || 'json';

    const userData = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        gender: true,
        birthDate: true,
        height: true,
        weight: true,
        activityLevel: true,
        units: true,
        locale: true,
        createdAt: true,
        workouts: {
          include: {
            exercises: {
              include: {
                exercise: true,
                sets: true
              }
            }
          }
        },
        bodyMetrics: true,
        mealDays: {
          include: {
            entries: {
              include: {
                food: true
              }
            }
          }
        },
        goals: true,
        customExercises: true,
        customFoods: true
      }
    });

    if (!userData) {
      throw new AppError('User not found', 404);
    }

    if (format === 'csv') {
      // Simplified CSV export (workouts only for brevity)
      const csvRows = ['date,type,duration,rpe,notes'];
      userData.workouts.forEach(w => {
        csvRows.push(`${w.dateTime.toISOString()},${w.type},${w.durationMin || ''},${w.rpe || ''},"${w.notes || ''}"`);
      });

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=fitness-data.csv');
      return res.send(csvRows.join('\n'));
    }

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename=fitness-data.json');
    res.json(userData);
  } catch (error) {
    next(error);
  }
});

// Delete account
router.delete('/account', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { password } = req.body;
    const userId = req.user!.userId;

    // Require password confirmation
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new AppError('User not found', 404);
    }

    const bcrypt = await import('bcryptjs');
    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      throw new AppError('Invalid password', 401);
    }

    // Delete user (cascade will handle related data)
    await prisma.user.delete({ where: { id: userId } });

    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    next(error);
  }
});

// Admin: List users
router.get('/admin/users', authenticate, requireRole('admin'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          createdAt: true
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.user.count()
    ]);

    res.json({
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
});

// Admin: Update user role
router.patch('/admin/users/:id/role', authenticate, requireRole('admin'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!['user', 'admin', 'coach'].includes(role)) {
      throw new AppError('Invalid role', 400);
    }

    const user = await prisma.user.update({
      where: { id },
      data: { role },
      select: {
        id: true,
        email: true,
        name: true,
        role: true
      }
    });

    res.json(user);
  } catch (error) {
    next(error);
  }
});

export default router;
