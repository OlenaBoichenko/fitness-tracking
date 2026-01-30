import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Trash2,
  Save,
  ArrowLeft,
  Search,
  X,
  GripVertical,
} from 'lucide-react';
import { workoutApi, exerciseApi } from '../../api/client';
import type { Exercise } from '../../api/client';
import { format } from 'date-fns';

interface SetData {
  id?: string;
  setNumber: number;
  reps?: number;
  weight?: number;
  durationSec?: number;
  distanceM?: number;
  restSec?: number;
}

interface ExerciseData {
  exerciseId: string;
  exercise?: Exercise;
  sets: SetData[];
}

export const WorkoutForm: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEdit = !!id;

  const [dateTime, setDateTime] = useState(format(new Date(), "yyyy-MM-dd'T'HH:mm"));
  const [type, setType] = useState('strength');
  const [durationMin, setDurationMin] = useState<number | ''>('');
  const [rpe, setRpe] = useState<number | ''>('');
  const [notes, setNotes] = useState('');
  const [exercises, setExercises] = useState<ExerciseData[]>([]);
  const [showExerciseSearch, setShowExerciseSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isTemplate, setIsTemplate] = useState(false);
  const [templateName, setTemplateName] = useState('');

  // Load existing workout for edit
  const { data: existingWorkout } = useQuery({
    queryKey: ['workout', id],
    queryFn: async () => {
      if (!id) return null;
      const response = await workoutApi.get(id);
      return response.data;
    },
    enabled: !!id,
  });

  // Load exercises for search
  const { data: exerciseList } = useQuery({
    queryKey: ['exercises', searchQuery],
    queryFn: async () => {
      const response = await exerciseApi.list({ search: searchQuery });
      return response.data;
    },
  });

  // Populate form with existing data
  useEffect(() => {
    if (existingWorkout) {
      setDateTime(format(new Date(existingWorkout.dateTime), "yyyy-MM-dd'T'HH:mm"));
      setType(existingWorkout.type);
      setDurationMin(existingWorkout.durationMin || '');
      setRpe(existingWorkout.rpe || '');
      setNotes(existingWorkout.notes || '');
      setIsTemplate(existingWorkout.isTemplate);
      setTemplateName(existingWorkout.templateName || '');
      setExercises(
        existingWorkout.exercises.map((ex) => ({
          exerciseId: ex.exerciseId,
          exercise: ex.exercise,
          sets: ex.sets.map((s) => ({
            ...s,
            setNumber: s.setNumber,
          })),
        }))
      );
    }
  }, [existingWorkout]);

  // Save mutation
  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (isEdit) {
        return workoutApi.update(id!, data);
      }
      return workoutApi.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workouts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigate('/workouts');
    },
  });

  const handleAddExercise = (exercise: Exercise) => {
    setExercises((prev) => [
      ...prev,
      {
        exerciseId: exercise.id,
        exercise,
        sets: [{ setNumber: 1, reps: 10, weight: 0 }],
      },
    ]);
    setShowExerciseSearch(false);
    setSearchQuery('');
  };

  const handleRemoveExercise = (index: number) => {
    setExercises((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddSet = (exerciseIndex: number) => {
    setExercises((prev) =>
      prev.map((ex, i) =>
        i === exerciseIndex
          ? {
              ...ex,
              sets: [
                ...ex.sets,
                {
                  setNumber: ex.sets.length + 1,
                  reps: ex.sets[ex.sets.length - 1]?.reps || 10,
                  weight: ex.sets[ex.sets.length - 1]?.weight || 0,
                },
              ],
            }
          : ex
      )
    );
  };

  const handleRemoveSet = (exerciseIndex: number, setIndex: number) => {
    setExercises((prev) =>
      prev.map((ex, i) =>
        i === exerciseIndex
          ? {
              ...ex,
              sets: ex.sets
                .filter((_, si) => si !== setIndex)
                .map((s, si) => ({ ...s, setNumber: si + 1 })),
            }
          : ex
      )
    );
  };

  const handleSetChange = (
    exerciseIndex: number,
    setIndex: number,
    field: keyof SetData,
    value: number | undefined
  ) => {
    setExercises((prev) =>
      prev.map((ex, i) =>
        i === exerciseIndex
          ? {
              ...ex,
              sets: ex.sets.map((s, si) =>
                si === setIndex ? { ...s, [field]: value } : s
              ),
            }
          : ex
      )
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const data = {
      dateTime: new Date(dateTime).toISOString(),
      type,
      durationMin: durationMin || null,
      rpe: rpe || null,
      notes: notes || null,
      isTemplate,
      templateName: isTemplate ? templateName : null,
      exercises: exercises.map((ex, index) => ({
        exerciseId: ex.exerciseId,
        order: index,
        sets: ex.sets.map((s, setIndex) => ({
          setNumber: setIndex + 1,
          reps: s.reps,
          weight: s.weight,
          durationSec: s.durationSec,
          distanceM: s.distanceM,
          restSec: s.restSec,
        })),
      })),
    };

    saveMutation.mutate(data);
  };

  return (
    <div className="max-w-3xl mx-auto pb-20 lg:pb-0">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate(-1)} className="btn-ghost p-2">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {isEdit ? 'Edit Workout' : 'New Workout'}
          </h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="card">
          <h2 className="card-header">Workout Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Date & Time</label>
              <input
                type="datetime-local"
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="input"
              >
                <option value="strength">Strength</option>
                <option value="cardio">Cardio</option>
                <option value="flexibility">Flexibility</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="label">Duration (minutes)</label>
              <input
                type="number"
                value={durationMin}
                onChange={(e) =>
                  setDurationMin(e.target.value ? parseInt(e.target.value) : '')
                }
                className="input"
                min="1"
                max="600"
                placeholder="Optional"
              />
            </div>
            <div>
              <label className="label">RPE (1-10)</label>
              <input
                type="number"
                value={rpe}
                onChange={(e) =>
                  setRpe(e.target.value ? parseInt(e.target.value) : '')
                }
                className="input"
                min="1"
                max="10"
                placeholder="Rate of Perceived Exertion"
              />
            </div>
          </div>
          <div className="mt-4">
            <label className="label">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input min-h-[80px]"
              placeholder="How did it feel?"
            />
          </div>

          <div className="mt-4 flex items-center gap-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isTemplate}
                onChange={(e) => setIsTemplate(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm text-gray-700">Save as template</span>
            </label>
            {isTemplate && (
              <input
                type="text"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                className="input flex-1"
                placeholder="Template name"
              />
            )}
          </div>
        </div>

        {/* Exercises */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="card-header mb-0">Exercises</h2>
            <button
              type="button"
              onClick={() => setShowExerciseSearch(true)}
              className="btn-secondary btn-sm"
            >
              <Plus className="w-4 h-4 mr-1" />
              Add Exercise
            </button>
          </div>

          {exercises.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              No exercises added yet
            </p>
          ) : (
            <div className="space-y-4">
              {exercises.map((ex, exIndex) => (
                <div
                  key={exIndex}
                  className="border border-gray-200 rounded-lg p-4"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <GripVertical className="w-5 h-5 text-gray-400" />
                      <span className="font-medium">{ex.exercise?.name}</span>
                      <span className="text-sm text-gray-500 capitalize">
                        ({ex.exercise?.muscleGroup})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveExercise(exIndex)}
                      className="text-red-500 hover:text-red-700 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-gray-500">
                          <th className="pb-2 pr-4">Set</th>
                          <th className="pb-2 pr-4">Reps</th>
                          <th className="pb-2 pr-4">Weight (kg)</th>
                          <th className="pb-2"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {ex.sets.map((set, setIndex) => (
                          <tr key={setIndex}>
                            <td className="py-1 pr-4 text-gray-600">
                              {set.setNumber}
                            </td>
                            <td className="py-1 pr-4">
                              <input
                                type="number"
                                value={set.reps || ''}
                                onChange={(e) =>
                                  handleSetChange(
                                    exIndex,
                                    setIndex,
                                    'reps',
                                    e.target.value ? parseInt(e.target.value) : undefined
                                  )
                                }
                                className="input w-20"
                                min="0"
                              />
                            </td>
                            <td className="py-1 pr-4">
                              <input
                                type="number"
                                value={set.weight || ''}
                                onChange={(e) =>
                                  handleSetChange(
                                    exIndex,
                                    setIndex,
                                    'weight',
                                    e.target.value ? parseFloat(e.target.value) : undefined
                                  )
                                }
                                className="input w-24"
                                min="0"
                                step="0.5"
                              />
                            </td>
                            <td className="py-1">
                              {ex.sets.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSet(exIndex, setIndex)}
                                  className="text-gray-400 hover:text-red-500 p-1"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddSet(exIndex)}
                    className="mt-2 text-sm text-primary-600 hover:underline"
                  >
                    + Add Set
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Submit */}
        <div className="flex gap-4">
          <button type="submit" className="btn-primary flex-1" disabled={saveMutation.isPending}>
            <Save className="w-5 h-5 mr-2" />
            {saveMutation.isPending ? 'Saving...' : 'Save Workout'}
          </button>
        </div>
      </form>

      {/* Exercise Search Modal */}
      {showExerciseSearch && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-t-xl sm:rounded-xl w-full max-w-md max-h-[80vh] flex flex-col">
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">Add Exercise</h3>
                <button
                  onClick={() => {
                    setShowExerciseSearch(false);
                    setSearchQuery('');
                  }}
                  className="p-1 hover:bg-gray-100 rounded"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="input pl-10"
                  placeholder="Search exercises..."
                  autoFocus
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {exerciseList?.map((exercise) => (
                <button
                  key={exercise.id}
                  onClick={() => handleAddExercise(exercise)}
                  className="w-full text-left p-3 hover:bg-gray-50 rounded-lg"
                >
                  <p className="font-medium">{exercise.name}</p>
                  <p className="text-sm text-gray-500 capitalize">
                    {exercise.muscleGroup} · {exercise.category}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
