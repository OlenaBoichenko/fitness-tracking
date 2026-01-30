import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Plus, Filter, Calendar, Dumbbell, Clock, ChevronRight } from 'lucide-react';
import { workoutApi } from '../../api/client';
import type { Workout } from '../../api/client';
import { format } from 'date-fns';

const workoutTypeColors: Record<string, string> = {
  strength: 'bg-blue-100 text-blue-700',
  cardio: 'bg-orange-100 text-orange-700',
  flexibility: 'bg-purple-100 text-purple-700',
  other: 'bg-gray-100 text-gray-700',
};

const WorkoutCard: React.FC<{ workout: Workout }> = ({ workout }) => {
  const totalSets = workout.exercises.reduce(
    (sum, ex) => sum + ex.sets.length,
    0
  );
  const totalVolume = workout.exercises.reduce(
    (sum, ex) =>
      sum +
      ex.sets.reduce(
        (setSum, set) => setSum + (set.weight || 0) * (set.reps || 0),
        0
      ),
    0
  );

  return (
    <Link
      to={`/workouts/${workout.id}`}
      className="card hover:shadow-md transition-shadow"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span
              className={`badge ${workoutTypeColors[workout.type] || workoutTypeColors.other}`}
            >
              {workout.type}
            </span>
            {workout.rpe && (
              <span className="badge bg-gray-100 text-gray-700">
                RPE {workout.rpe}
              </span>
            )}
          </div>
          <p className="font-semibold text-gray-900">
            {format(new Date(workout.dateTime), 'EEEE, MMM d')}
          </p>
          <p className="text-sm text-gray-500">
            {format(new Date(workout.dateTime), 'h:mm a')}
          </p>
        </div>
        <ChevronRight className="w-5 h-5 text-gray-400" />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-4 text-center">
        <div>
          <p className="text-2xl font-bold text-gray-900">
            {workout.exercises.length}
          </p>
          <p className="text-xs text-gray-500">Exercises</p>
        </div>
        <div>
          <p className="text-2xl font-bold text-gray-900">{totalSets}</p>
          <p className="text-xs text-gray-500">Sets</p>
        </div>
        <div>
          <p className="text-2xl font-bold text-gray-900">
            {workout.durationMin || '-'}
          </p>
          <p className="text-xs text-gray-500">Minutes</p>
        </div>
      </div>

      {workout.exercises.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          <p className="text-sm text-gray-500">
            {workout.exercises
              .slice(0, 3)
              .map((e) => e.exercise.name)
              .join(', ')}
            {workout.exercises.length > 3 && ` +${workout.exercises.length - 3} more`}
          </p>
        </div>
      )}
    </Link>
  );
};

export const WorkoutList: React.FC = () => {
  const [filter, setFilter] = useState<string>('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['workouts', filter, page],
    queryFn: async () => {
      const params: any = { page, limit: 10 };
      if (filter) params.type = filter;
      const response = await workoutApi.list(params);
      return response.data;
    },
  });

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Workouts</h1>
          <p className="text-gray-500">Track your training sessions</p>
        </div>
        <Link to="/workouts/new" className="btn-primary">
          <Plus className="w-5 h-5 mr-2" />
          New Workout
        </Link>
      </div>

      {/* Filters */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        <button
          onClick={() => setFilter('')}
          className={`btn ${!filter ? 'btn-primary' : 'btn-secondary'} btn-sm whitespace-nowrap`}
        >
          All
        </button>
        {['strength', 'cardio', 'flexibility'].map((type) => (
          <button
            key={type}
            onClick={() => setFilter(type)}
            className={`btn ${filter === type ? 'btn-primary' : 'btn-secondary'} btn-sm whitespace-nowrap capitalize`}
          >
            {type}
          </button>
        ))}
      </div>

      {/* Workout List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
        </div>
      ) : data?.workouts.length === 0 ? (
        <div className="text-center py-12 card">
          <Dumbbell className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No workouts yet
          </h3>
          <p className="text-gray-500 mb-4">
            Start tracking your fitness journey
          </p>
          <Link to="/workouts/new" className="btn-primary">
            <Plus className="w-5 h-5 mr-2" />
            Log Your First Workout
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data?.workouts.map((workout) => (
            <WorkoutCard key={workout.id} workout={workout} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {data && data.pagination.pages > 1 && (
        <div className="flex justify-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="btn btn-secondary btn-sm"
          >
            Previous
          </button>
          <span className="flex items-center px-4 text-sm text-gray-600">
            Page {page} of {data.pagination.pages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(data.pagination.pages, p + 1))}
            disabled={page === data.pagination.pages}
            className="btn btn-secondary btn-sm"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};
