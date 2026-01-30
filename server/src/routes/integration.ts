import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../index.js';
import { AppError } from '../middleware/errorHandler.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Supported providers
const SUPPORTED_PROVIDERS = ['google_fit', 'strava', 'fitbit', 'apple_health'];

// List user's integrations
router.get('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const integrations = await prisma.integrationAccount.findMany({
      where: { userId: req.user!.userId },
      select: {
        id: true,
        provider: true,
        scopes: true,
        lastSyncAt: true,
        status: true,
        createdAt: true
      }
    });

    res.json(integrations);
  } catch (error) {
    next(error);
  }
});

// Get available providers
router.get('/providers', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const connected = await prisma.integrationAccount.findMany({
      where: { userId: req.user!.userId },
      select: { provider: true }
    });

    const connectedProviders = new Set(connected.map(c => c.provider));

    const providers = SUPPORTED_PROVIDERS.map(p => ({
      id: p,
      name: p.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
      connected: connectedProviders.has(p),
      description: getProviderDescription(p)
    }));

    res.json(providers);
  } catch (error) {
    next(error);
  }
});

function getProviderDescription(provider: string): string {
  const descriptions: Record<string, string> = {
    google_fit: 'Sync workouts, steps, and heart rate from Google Fit',
    strava: 'Import running, cycling, and other activities from Strava',
    fitbit: 'Sync activity, sleep, and heart rate data from Fitbit',
    apple_health: 'Import health and fitness data from Apple Health (iOS only)'
  };
  return descriptions[provider] || 'Connect to sync fitness data';
}

// Initiate OAuth connection (simplified - in production, redirect to provider)
router.post('/:provider/connect', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { provider } = req.params;

    if (!SUPPORTED_PROVIDERS.includes(provider)) {
      throw new AppError('Unsupported provider', 400);
    }

    // Check if already connected
    const existing = await prisma.integrationAccount.findFirst({
      where: { userId: req.user!.userId, provider }
    });

    if (existing) {
      throw new AppError('Provider already connected', 400);
    }

    // In production, this would redirect to OAuth flow
    // For demo, we'll simulate a successful connection
    const { accessToken, refreshToken, scopes } = req.body;

    if (!accessToken) {
      // Return OAuth URL (simulated)
      return res.json({
        authUrl: `https://oauth.example.com/${provider}/authorize?client_id=demo&redirect_uri=http://localhost:3001/api/integrations/${provider}/callback`,
        state: uuidv4()
      });
    }

    // Create integration
    const integration = await prisma.integrationAccount.create({
      data: {
        userId: req.user!.userId,
        provider,
        accessToken,
        refreshToken,
        scopes,
        status: 'active'
      }
    });

    // Log the connection
    await prisma.integrationLog.create({
      data: {
        integrationId: integration.id,
        action: 'auth',
        status: 'success',
        message: 'Integration connected successfully'
      }
    });

    res.status(201).json({
      id: integration.id,
      provider: integration.provider,
      status: integration.status,
      createdAt: integration.createdAt
    });
  } catch (error) {
    next(error);
  }
});

// Disconnect integration
router.delete('/:provider', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const integration = await prisma.integrationAccount.findFirst({
      where: {
        userId: req.user!.userId,
        provider: req.params.provider
      }
    });

    if (!integration) {
      throw new AppError('Integration not found', 404);
    }

    await prisma.integrationAccount.delete({ where: { id: integration.id } });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

// Trigger manual sync
router.post('/:provider/sync', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const integration = await prisma.integrationAccount.findFirst({
      where: {
        userId: req.user!.userId,
        provider: req.params.provider
      }
    });

    if (!integration) {
      throw new AppError('Integration not found', 404);
    }

    const { startDate, endDate } = req.body;

    // In production, this would call the provider's API
    // For demo, we'll simulate a sync with mock data
    const correlationId = uuidv4();

    try {
      // Simulate API call and data import
      const mockActivities = generateMockActivities(
        startDate ? new Date(startDate) : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        endDate ? new Date(endDate) : new Date()
      );

      // Import as workouts
      let imported = 0;
      for (const activity of mockActivities) {
        await prisma.workout.create({
          data: {
            userId: req.user!.userId,
            dateTime: activity.date,
            type: activity.type,
            durationMin: activity.durationMin,
            notes: `Imported from ${req.params.provider}: ${activity.name}`
          }
        });
        imported++;
      }

      // Log success
      await prisma.integrationLog.create({
        data: {
          integrationId: integration.id,
          action: 'sync',
          status: 'success',
          message: `Imported ${imported} activities`,
          dataCount: imported,
          correlationId
        }
      });

      // Update last sync time
      await prisma.integrationAccount.update({
        where: { id: integration.id },
        data: { lastSyncAt: new Date(), status: 'active' }
      });

      res.json({
        success: true,
        imported,
        correlationId
      });
    } catch (syncError) {
      // Log error
      await prisma.integrationLog.create({
        data: {
          integrationId: integration.id,
          action: 'sync',
          status: 'error',
          message: syncError instanceof Error ? syncError.message : 'Sync failed',
          correlationId
        }
      });

      await prisma.integrationAccount.update({
        where: { id: integration.id },
        data: { status: 'error' }
      });

      throw new AppError('Sync failed', 500);
    }
  } catch (error) {
    next(error);
  }
});

// Get sync logs
router.get('/:provider/logs', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const integration = await prisma.integrationAccount.findFirst({
      where: {
        userId: req.user!.userId,
        provider: req.params.provider
      }
    });

    if (!integration) {
      throw new AppError('Integration not found', 404);
    }

    const logs = await prisma.integrationLog.findMany({
      where: { integrationId: integration.id },
      orderBy: { createdAt: 'desc' },
      take: 50
    });

    res.json(logs);
  } catch (error) {
    next(error);
  }
});

// Admin: View all integration logs
router.get('/admin/logs', authenticate, requireRole('admin'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status, provider } = req.query;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;

    const where: any = {};
    if (status) where.status = status;
    if (provider) {
      where.integration = { provider };
    }

    const [logs, total] = await Promise.all([
      prisma.integrationLog.findMany({
        where,
        include: {
          integration: {
            select: {
              provider: true,
              user: { select: { email: true } }
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.integrationLog.count({ where })
    ]);

    res.json({
      logs,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    next(error);
  }
});

// Helper function to generate mock activities for demo
function generateMockActivities(startDate: Date, endDate: Date) {
  const activities = [];
  const types = ['cardio', 'strength'];
  const names = ['Running', 'Weight Training', 'Cycling', 'Swimming'];

  let current = new Date(startDate);
  while (current <= endDate) {
    if (Math.random() > 0.5) {
      activities.push({
        date: new Date(current),
        type: types[Math.floor(Math.random() * types.length)],
        name: names[Math.floor(Math.random() * names.length)],
        durationMin: Math.floor(Math.random() * 60) + 20
      });
    }
    current.setDate(current.getDate() + 1);
  }

  return activities;
}

export default router;
