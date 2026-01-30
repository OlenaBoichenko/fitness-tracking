import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Dumbbell,
  Scale,
  Target,
  Flame,
  TrendingUp,
  TrendingDown,
  Minus,
  Plus,
  Utensils,
  Calendar,
  Zap,
} from 'lucide-react';
import { dashboardApi } from '../../api/client';
import type { DashboardData } from '../../api/client';
import { format } from 'date-fns';

const StatCard: React.FC<{
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: number;
  trendLabel?: string;
}> = ({ title, value, subtitle, icon, trend, trendLabel }) => (
  <div className="card">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm text-gray-500">{title}</p>
        <p className="text-2xl font-bold mt-1">{value}</p>
        {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
        {trend !== undefined && (
          <div className="flex items-center gap-1 mt-2">
            {trend > 0 ? (
              <TrendingUp className="w-4 h-4 text-green-500" />
            ) : trend < 0 ? (
              <TrendingDown className="w-4 h-4 text-red-500" />
            ) : (
              <Minus className="w-4 h-4 text-gray-400" />
            )}
            <span
              className={`text-sm ${
                trend > 0 ? 'text-green-600' : trend < 0 ? 'text-red-600' : 'text-gray-500'
              }`}
            >
              {trend > 0 ? '+' : ''}{trend}% {trendLabel}
            </span>
          </div>
        )}
      </div>
      <div className="p-3 bg-primary-50 rounded-lg">{icon}</div>
    </div>
  </div>
);

const GoalCard: React.FC<{
  goal: DashboardData['goals'][0];
}> = ({ goal }) => (
  <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
    <div className="flex-1">
      <p className="font-medium text-gray-900">{goal.title}</p>
      <div className="flex items-center gap-2 mt-2">
        <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-primary-500 rounded-full transition-all"
            style={{ width: `${Math.min(100, goal.progress)}%` }}
          />
        </div>
        <span className="text-sm font-medium text-gray-600">{goal.progress}%</span>
      </div>
      {goal.dueDate && (
        <p className="text-xs text-gray-500 mt-1">
          Due {format(new Date(goal.dueDate), 'MMM d, yyyy')}
        </p>
      )}
    </div>
  </div>
);

const WorkoutCard: React.FC<{
  workout: DashboardData['recentWorkouts'][0];
}> = ({ workout }) => (
  <Link
    to={`/workouts/${workout.id}`}
    className="block p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
  >
    <div className="flex items-center justify-between">
      <div>
        <p className="font-medium text-gray-900 capitalize">{workout.type}</p>
        <p className="text-sm text-gray-500">
          {format(new Date(workout.dateTime), 'MMM d, h:mm a')}
        </p>
      </div>
      <div className="text-right">
        <p className="text-sm text-gray-600">{workout.exerciseCount} exercises</p>
        {workout.durationMin && (
          <p className="text-sm text-gray-500">{workout.durationMin} min</p>
        )}
      </div>
    </div>
    {workout.exercises.length > 0 && (
      <p className="text-xs text-gray-400 mt-2 truncate">
        {workout.exercises.join(', ')}
      </p>
    )}
  </Link>
);

export const Dashboard: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const response = await dashboardApi.get();
      return response.data;
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (!data) {
    return <div>Failed to load dashboard</div>;
  }

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back, {data.user.name}!
          </h1>
          <p className="text-gray-500">Here's your fitness summary</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex gap-3 overflow-x-auto pb-2">
        {data.quickActions.map((action) => (
          <Link
            key={action.id}
            to={action.path}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg whitespace-nowrap hover:bg-primary-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            {action.label}
          </Link>
        ))}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Workouts This Week"
          value={data.summary.workoutsThisWeek}
          icon={<Dumbbell className="w-6 h-6 text-primary-600" />}
          trend={data.summary.workoutChange}
          trendLabel="vs last week"
        />
        <StatCard
          title="Current Weight"
          value={data.summary.currentWeight ? `${data.summary.currentWeight} kg` : '-'}
          subtitle={data.summary.lastWeightDate
            ? `Last: ${format(new Date(data.summary.lastWeightDate), 'MMM d')}`
            : undefined}
          icon={<Scale className="w-6 h-6 text-primary-600" />}
        />
        <StatCard
          title="Workout Streak"
          value={`${data.summary.streak} days`}
          icon={<Zap className="w-6 h-6 text-primary-600" />}
        />
        <StatCard
          title="Active Goals"
          value={data.summary.activeGoalsCount}
          icon={<Target className="w-6 h-6 text-primary-600" />}
        />
      </div>

      {/* Nutrition Summary */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="card-header mb-0">Nutrition (7-day average)</h2>
          <Link to="/nutrition" className="text-primary-600 text-sm hover:underline">
            View details
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="text-center p-4 bg-orange-50 rounded-lg">
            <Flame className="w-6 h-6 text-orange-500 mx-auto mb-2" />
            <p className="text-2xl font-bold text-gray-900">
              {data.nutrition.averages.calories}
            </p>
            <p className="text-sm text-gray-500">Calories</p>
          </div>
          <div className="text-center p-4 bg-red-50 rounded-lg">
            <p className="text-2xl font-bold text-gray-900">
              {data.nutrition.averages.protein}g
            </p>
            <p className="text-sm text-gray-500">Protein</p>
          </div>
          <div className="text-center p-4 bg-yellow-50 rounded-lg">
            <p className="text-2xl font-bold text-gray-900">
              {data.nutrition.averages.carbs}g
            </p>
            <p className="text-sm text-gray-500">Carbs</p>
          </div>
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <p className="text-2xl font-bold text-gray-900">
              {data.nutrition.averages.fat}g
            </p>
            <p className="text-sm text-gray-500">Fat</p>
          </div>
        </div>
        {data.nutrition.daysTracked < 7 && (
          <p className="text-sm text-gray-500 mt-4 text-center">
            Tracked {data.nutrition.daysTracked} of 7 days this week
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Goals */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="card-header mb-0">Active Goals</h2>
            <Link to="/goals" className="text-primary-600 text-sm hover:underline">
              View all
            </Link>
          </div>
          {data.goals.length > 0 ? (
            <div className="space-y-3">
              {data.goals.slice(0, 3).map((goal) => (
                <GoalCard key={goal.id} goal={goal} />
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Target className="w-12 h-12 mx-auto mb-2 text-gray-300" />
              <p>No active goals</p>
              <Link
                to="/goals/new"
                className="text-primary-600 hover:underline text-sm mt-2 inline-block"
              >
                Create your first goal
              </Link>
            </div>
          )}
        </div>

        {/* Recent Workouts */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="card-header mb-0">Recent Workouts</h2>
            <Link to="/workouts" className="text-primary-600 text-sm hover:underline">
              View all
            </Link>
          </div>
          {data.recentWorkouts.length > 0 ? (
            <div className="space-y-3">
              {data.recentWorkouts.slice(0, 3).map((workout) => (
                <WorkoutCard key={workout.id} workout={workout} />
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Dumbbell className="w-12 h-12 mx-auto mb-2 text-gray-300" />
              <p>No workouts yet</p>
              <Link
                to="/workouts/new"
                className="text-primary-600 hover:underline text-sm mt-2 inline-block"
              >
                Log your first workout
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
