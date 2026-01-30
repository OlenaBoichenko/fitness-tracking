import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // Create default exercises
  const exercises = [
    // Chest
    { name: 'Bench Press', category: 'compound', muscleGroup: 'chest' },
    { name: 'Incline Bench Press', category: 'compound', muscleGroup: 'chest' },
    { name: 'Dumbbell Fly', category: 'isolation', muscleGroup: 'chest' },
    { name: 'Push-up', category: 'compound', muscleGroup: 'chest' },
    { name: 'Cable Crossover', category: 'isolation', muscleGroup: 'chest' },

    // Back
    { name: 'Deadlift', category: 'compound', muscleGroup: 'back' },
    { name: 'Pull-up', category: 'compound', muscleGroup: 'back' },
    { name: 'Barbell Row', category: 'compound', muscleGroup: 'back' },
    { name: 'Lat Pulldown', category: 'compound', muscleGroup: 'back' },
    { name: 'Seated Cable Row', category: 'compound', muscleGroup: 'back' },

    // Shoulders
    { name: 'Overhead Press', category: 'compound', muscleGroup: 'shoulders' },
    { name: 'Lateral Raise', category: 'isolation', muscleGroup: 'shoulders' },
    { name: 'Front Raise', category: 'isolation', muscleGroup: 'shoulders' },
    { name: 'Face Pull', category: 'isolation', muscleGroup: 'shoulders' },
    { name: 'Arnold Press', category: 'compound', muscleGroup: 'shoulders' },

    // Arms
    { name: 'Barbell Curl', category: 'isolation', muscleGroup: 'arms' },
    { name: 'Tricep Pushdown', category: 'isolation', muscleGroup: 'arms' },
    { name: 'Hammer Curl', category: 'isolation', muscleGroup: 'arms' },
    { name: 'Skull Crusher', category: 'isolation', muscleGroup: 'arms' },
    { name: 'Dumbbell Curl', category: 'isolation', muscleGroup: 'arms' },

    // Legs
    { name: 'Squat', category: 'compound', muscleGroup: 'legs' },
    { name: 'Leg Press', category: 'compound', muscleGroup: 'legs' },
    { name: 'Romanian Deadlift', category: 'compound', muscleGroup: 'legs' },
    { name: 'Leg Curl', category: 'isolation', muscleGroup: 'legs' },
    { name: 'Leg Extension', category: 'isolation', muscleGroup: 'legs' },
    { name: 'Calf Raise', category: 'isolation', muscleGroup: 'legs' },
    { name: 'Lunges', category: 'compound', muscleGroup: 'legs' },

    // Core
    { name: 'Plank', category: 'isolation', muscleGroup: 'core' },
    { name: 'Crunch', category: 'isolation', muscleGroup: 'core' },
    { name: 'Russian Twist', category: 'isolation', muscleGroup: 'core' },
    { name: 'Hanging Leg Raise', category: 'isolation', muscleGroup: 'core' },
    { name: 'Ab Wheel Rollout', category: 'isolation', muscleGroup: 'core' },

    // Cardio
    { name: 'Running', category: 'cardio', muscleGroup: 'full_body' },
    { name: 'Cycling', category: 'cardio', muscleGroup: 'legs' },
    { name: 'Rowing', category: 'cardio', muscleGroup: 'full_body' },
    { name: 'Jump Rope', category: 'cardio', muscleGroup: 'full_body' },
    { name: 'Swimming', category: 'cardio', muscleGroup: 'full_body' },
    { name: 'Elliptical', category: 'cardio', muscleGroup: 'full_body' },

    // Flexibility
    { name: 'Stretching', category: 'flexibility', muscleGroup: 'full_body' },
    { name: 'Yoga', category: 'flexibility', muscleGroup: 'full_body' },
  ];

  // Insert exercises if they don't exist
  for (const exercise of exercises) {
    const existing = await prisma.exercise.findFirst({
      where: { name: exercise.name, isCustom: false }
    });
    if (!existing) {
      await prisma.exercise.create({
        data: {
          ...exercise,
          isCustom: false
        }
      });
    }
  }
  console.log(`Processed ${exercises.length} exercises`);

  // Create default foods
  const foods = [
    { name: 'Chicken Breast', caloriesPer100g: 165, proteinPer100g: 31, fatPer100g: 3.6, carbsPer100g: 0 },
    { name: 'Brown Rice', caloriesPer100g: 112, proteinPer100g: 2.6, fatPer100g: 0.9, carbsPer100g: 24 },
    { name: 'Broccoli', caloriesPer100g: 34, proteinPer100g: 2.8, fatPer100g: 0.4, carbsPer100g: 7 },
    { name: 'Salmon', caloriesPer100g: 208, proteinPer100g: 20, fatPer100g: 13, carbsPer100g: 0 },
    { name: 'Egg', caloriesPer100g: 155, proteinPer100g: 13, fatPer100g: 11, carbsPer100g: 1.1 },
    { name: 'Oatmeal', caloriesPer100g: 68, proteinPer100g: 2.4, fatPer100g: 1.4, carbsPer100g: 12 },
    { name: 'Greek Yogurt', caloriesPer100g: 59, proteinPer100g: 10, fatPer100g: 0.7, carbsPer100g: 3.6 },
    { name: 'Banana', caloriesPer100g: 89, proteinPer100g: 1.1, fatPer100g: 0.3, carbsPer100g: 23 },
    { name: 'Apple', caloriesPer100g: 52, proteinPer100g: 0.3, fatPer100g: 0.2, carbsPer100g: 14 },
    { name: 'Almonds', caloriesPer100g: 579, proteinPer100g: 21, fatPer100g: 50, carbsPer100g: 22 },
    { name: 'Sweet Potato', caloriesPer100g: 86, proteinPer100g: 1.6, fatPer100g: 0.1, carbsPer100g: 20 },
    { name: 'Avocado', caloriesPer100g: 160, proteinPer100g: 2, fatPer100g: 15, carbsPer100g: 9 },
    { name: 'Tuna', caloriesPer100g: 132, proteinPer100g: 28, fatPer100g: 1, carbsPer100g: 0 },
    { name: 'Beef (lean)', caloriesPer100g: 250, proteinPer100g: 26, fatPer100g: 15, carbsPer100g: 0 },
    { name: 'Cottage Cheese', caloriesPer100g: 98, proteinPer100g: 11, fatPer100g: 4.3, carbsPer100g: 3.4 },
    { name: 'Quinoa', caloriesPer100g: 120, proteinPer100g: 4.4, fatPer100g: 1.9, carbsPer100g: 21 },
    { name: 'Spinach', caloriesPer100g: 23, proteinPer100g: 2.9, fatPer100g: 0.4, carbsPer100g: 3.6 },
    { name: 'Whole Wheat Bread', caloriesPer100g: 247, proteinPer100g: 13, fatPer100g: 3.4, carbsPer100g: 41 },
    { name: 'Milk (whole)', caloriesPer100g: 61, proteinPer100g: 3.2, fatPer100g: 3.3, carbsPer100g: 4.8 },
    { name: 'Protein Powder (whey)', caloriesPer100g: 400, proteinPer100g: 80, fatPer100g: 5, carbsPer100g: 10 },
  ];

  // Insert foods if they don't exist
  for (const food of foods) {
    const existing = await prisma.food.findFirst({
      where: { name: food.name, isCustom: false }
    });
    if (!existing) {
      await prisma.food.create({
        data: {
          ...food,
          isCustom: false
        }
      });
    }
  }
  console.log(`Processed ${foods.length} foods`);

  // Create demo admin user
  const adminPassword = await bcrypt.hash('Admin123!', 12);
  const existingAdmin = await prisma.user.findUnique({ where: { email: 'admin@fitness.local' } });
  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        email: 'admin@fitness.local',
        passwordHash: adminPassword,
        name: 'Admin',
        role: 'admin'
      }
    });
  }

  // Create demo user
  const userPassword = await bcrypt.hash('User123!', 12);
  let demoUser = await prisma.user.findUnique({ where: { email: 'demo@fitness.local' } });
  if (!demoUser) {
    demoUser = await prisma.user.create({
      data: {
        email: 'demo@fitness.local',
        passwordHash: userPassword,
        name: 'Demo User',
        role: 'user',
        height: 175,
        weight: 75,
        gender: 'male',
        activityLevel: 'moderate'
      }
    });
  }

  // Create some demo data for the demo user
  const benchPress = await prisma.exercise.findFirst({ where: { name: 'Bench Press' } });
  const squat = await prisma.exercise.findFirst({ where: { name: 'Squat' } });
  const deadlift = await prisma.exercise.findFirst({ where: { name: 'Deadlift' } });

  // Check if demo workout already exists
  const existingWorkout = await prisma.workout.findFirst({
    where: { userId: demoUser.id }
  });

  if (benchPress && squat && deadlift && !existingWorkout) {
    // Create a sample workout
    await prisma.workout.create({
      data: {
        userId: demoUser.id,
        dateTime: new Date(),
        type: 'strength',
        durationMin: 60,
        rpe: 7,
        notes: 'Great push day!',
        exercises: {
          create: [
            {
              exerciseId: benchPress.id,
              order: 0,
              sets: {
                create: [
                  { setNumber: 1, reps: 10, weight: 60, restSec: 90 },
                  { setNumber: 2, reps: 8, weight: 70, restSec: 90 },
                  { setNumber: 3, reps: 6, weight: 80, restSec: 120 },
                ]
              }
            }
          ]
        }
      }
    });

    // Create a goal
    await prisma.goal.create({
      data: {
        userId: demoUser.id,
        type: 'exercise_pr',
        title: 'Bench Press 100kg',
        targetValue: 100,
        currentValue: 80,
        unit: 'kg',
        startDate: new Date(),
        dueDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days
        exerciseId: benchPress.id
      }
    });

    // Create body metric
    await prisma.bodyMetric.create({
      data: {
        userId: demoUser.id,
        date: new Date(),
        weight: 75,
        bodyFatPct: 15
      }
    });

    console.log('Created demo data for demo user');
  }

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
