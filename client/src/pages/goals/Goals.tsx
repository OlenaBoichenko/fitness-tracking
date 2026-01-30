import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Target, Trash2, Edit2, CheckCircle, Clock, X } from 'lucide-react';
import { goalApi } from '../../api/client';
import type { Goal } from '../../api/client';
import { format } from 'date-fns';

const goalTypeLabels: Record<string, string> = {
  weight: 'Weight Goal',
  workouts_per_week: 'Workout Frequency',
  exercise_pr: 'Exercise PR',
  nutrition: 'Nutrition Goal',
};

const statusColors: Record<string, string> = {
  active: 'badge-info',
  completed: 'badge-success',
  expired: 'badge-danger',
  paused: 'badge-warning',
};

const GoalCard: React.FC<{
  goal: Goal;
  onEdit: (goal: Goal) => void;
  onDelete: (id: string) => void;
}> = ({ goal, onEdit, onDelete }) => (
  <div className="card">
    <div className="flex items-start justify-between mb-3">
      <div>
        <span className={`badge ${statusColors[goal.status]} mb-2`}>
          {goal.status}
        </span>
        <h3 className="font-semibold text-gray-900">{goal.title}</h3>
        <p className="text-sm text-gray-500">{goalTypeLabels[goal.type]}</p>
      </div>
      <div className="flex gap-1">
        <button
          onClick={() => onEdit(goal)}
          className="p-2 text-gray-400 hover:text-gray-600"
        >
          <Edit2 className="w-4 h-4" />
        </button>
        <button
          onClick={() => onDelete(goal.id)}
          className="p-2 text-gray-400 hover:text-red-500"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>

    <div className="mb-3">
      <div className="flex justify-between text-sm mb-1">
        <span className="text-gray-600">
          {goal.currentValue} / {goal.targetValue} {goal.unit}
        </span>
        <span className="font-medium">{goal.progressPercentage}%</span>
      </div>
      <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${
            goal.status === 'completed'
              ? 'bg-green-500'
              : goal.progressPercentage >= 75
              ? 'bg-primary-500'
              : goal.progressPercentage >= 50
              ? 'bg-yellow-500'
              : 'bg-orange-500'
          }`}
          style={{ width: `${Math.min(100, goal.progressPercentage)}%` }}
        />
      </div>
    </div>

    <div className="flex items-center gap-4 text-sm text-gray-500">
      <span className="flex items-center gap-1">
        <Clock className="w-4 h-4" />
        Started {format(new Date(goal.startDate), 'MMM d')}
      </span>
      {goal.dueDate && (
        <span>Due {format(new Date(goal.dueDate), 'MMM d, yyyy')}</span>
      )}
    </div>

    {goal.notes && (
      <p className="mt-3 text-sm text-gray-600 border-t border-gray-100 pt-3">
        {goal.notes}
      </p>
    )}
  </div>
);

export const Goals: React.FC = () => {
  const [filter, setFilter] = useState<string>('');
  const [showForm, setShowForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [formData, setFormData] = useState({
    type: 'weight',
    title: '',
    targetValue: '',
    unit: 'kg',
    startDate: format(new Date(), 'yyyy-MM-dd'),
    dueDate: '',
    notes: '',
  });

  const queryClient = useQueryClient();

  const { data: goals, isLoading } = useQuery({
    queryKey: ['goals', filter],
    queryFn: async () => {
      const params: any = {};
      if (filter) params.status = filter;
      const response = await goalApi.list(params);
      return response.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => goalApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      goalApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => goalApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const resetForm = () => {
    setShowForm(false);
    setEditingGoal(null);
    setFormData({
      type: 'weight',
      title: '',
      targetValue: '',
      unit: 'kg',
      startDate: format(new Date(), 'yyyy-MM-dd'),
      dueDate: '',
      notes: '',
    });
  };

  const handleEdit = (goal: Goal) => {
    setEditingGoal(goal);
    setFormData({
      type: goal.type,
      title: goal.title,
      targetValue: goal.targetValue.toString(),
      unit: goal.unit || '',
      startDate: format(new Date(goal.startDate), 'yyyy-MM-dd'),
      dueDate: goal.dueDate ? format(new Date(goal.dueDate), 'yyyy-MM-dd') : '',
      notes: goal.notes || '',
    });
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this goal?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      type: formData.type,
      title: formData.title,
      targetValue: parseFloat(formData.targetValue),
      unit: formData.unit || null,
      startDate: formData.startDate,
      dueDate: formData.dueDate || null,
      notes: formData.notes || null,
    };

    if (editingGoal) {
      updateMutation.mutate({ id: editingGoal.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const activeGoals = goals?.filter((g) => g.status === 'active') || [];
  const completedGoals = goals?.filter((g) => g.status === 'completed') || [];
  const otherGoals = goals?.filter((g) => !['active', 'completed'].includes(g.status)) || [];

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Goals</h1>
          <p className="text-gray-500">Set and track your fitness goals</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus className="w-5 h-5 mr-2" />
          New Goal
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        <button
          onClick={() => setFilter('')}
          className={`btn btn-sm ${!filter ? 'btn-primary' : 'btn-secondary'}`}
        >
          All
        </button>
        {['active', 'completed', 'expired', 'paused'].map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`btn btn-sm capitalize ${
              filter === status ? 'btn-primary' : 'btn-secondary'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
        </div>
      ) : goals?.length === 0 ? (
        <div className="text-center py-12 card">
          <Target className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No goals yet</h3>
          <p className="text-gray-500 mb-4">Set a goal to start tracking</p>
          <button onClick={() => setShowForm(true)} className="btn-primary">
            <Plus className="w-5 h-5 mr-2" />
            Create Your First Goal
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {activeGoals.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Target className="w-5 h-5 text-primary-600" />
                Active Goals ({activeGoals.length})
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {activeGoals.map((goal) => (
                  <GoalCard
                    key={goal.id}
                    goal={goal}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            </div>
          )}

          {completedGoals.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                Completed ({completedGoals.length})
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {completedGoals.map((goal) => (
                  <GoalCard
                    key={goal.id}
                    goal={goal}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            </div>
          )}

          {otherGoals.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold mb-4">Other ({otherGoals.length})</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {otherGoals.map((goal) => (
                  <GoalCard
                    key={goal.id}
                    goal={goal}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Goal Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-t-xl sm:rounded-xl w-full max-w-md">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="font-semibold">
                {editingGoal ? 'Edit Goal' : 'New Goal'}
              </h3>
              <button onClick={resetForm} className="p-1 hover:bg-gray-100 rounded">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              <div>
                <label className="label">Goal Type</label>
                <select
                  value={formData.type}
                  onChange={(e) =>
                    setFormData((f) => ({ ...f, type: e.target.value }))
                  }
                  className="input"
                >
                  <option value="weight">Weight Goal</option>
                  <option value="workouts_per_week">Workouts per Week</option>
                  <option value="exercise_pr">Exercise PR</option>
                  <option value="nutrition">Nutrition Goal</option>
                </select>
              </div>

              <div>
                <label className="label">Goal Title</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData((f) => ({ ...f, title: e.target.value }))
                  }
                  className="input"
                  placeholder="e.g., Reach 75kg by summer"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Target Value</label>
                  <input
                    type="number"
                    value={formData.targetValue}
                    onChange={(e) =>
                      setFormData((f) => ({ ...f, targetValue: e.target.value }))
                    }
                    className="input"
                    step="0.1"
                    required
                  />
                </div>
                <div>
                  <label className="label">Unit</label>
                  <input
                    type="text"
                    value={formData.unit}
                    onChange={(e) =>
                      setFormData((f) => ({ ...f, unit: e.target.value }))
                    }
                    className="input"
                    placeholder="kg, times, etc."
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Start Date</label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) =>
                      setFormData((f) => ({ ...f, startDate: e.target.value }))
                    }
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="label">Due Date (optional)</label>
                  <input
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) =>
                      setFormData((f) => ({ ...f, dueDate: e.target.value }))
                    }
                    className="input"
                  />
                </div>
              </div>

              <div>
                <label className="label">Notes (optional)</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData((f) => ({ ...f, notes: e.target.value }))
                  }
                  className="input"
                  rows={2}
                />
              </div>

              <button
                type="submit"
                className="btn-primary w-full"
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {createMutation.isPending || updateMutation.isPending
                  ? 'Saving...'
                  : editingGoal
                  ? 'Update Goal'
                  : 'Create Goal'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
