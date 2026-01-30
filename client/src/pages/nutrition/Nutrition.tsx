import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Search,
  X,
  Flame,
} from 'lucide-react';
import { nutritionApi } from '../../api/client';
import type { Food } from '../../api/client';
import { format, addDays, subDays } from 'date-fns';

const mealTypes = [
  { id: 'breakfast', label: 'Breakfast', icon: '🌅' },
  { id: 'lunch', label: 'Lunch', icon: '☀️' },
  { id: 'dinner', label: 'Dinner', icon: '🌙' },
  { id: 'snack', label: 'Snacks', icon: '🍎' },
];

export const Nutrition: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showAddFood, setShowAddFood] = useState(false);
  const [selectedMealType, setSelectedMealType] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [grams, setGrams] = useState('100');

  const queryClient = useQueryClient();
  const dateStr = format(selectedDate, 'yyyy-MM-dd');

  const { data: mealDay, isLoading } = useQuery({
    queryKey: ['meal-day', dateStr],
    queryFn: async () => {
      const response = await nutritionApi.getDay(dateStr);
      return response.data;
    },
  });

  const { data: foods } = useQuery({
    queryKey: ['foods', searchQuery],
    queryFn: async () => {
      const response = await nutritionApi.listFoods({ search: searchQuery });
      return response.data;
    },
    enabled: showAddFood,
  });

  const addEntryMutation = useMutation({
    mutationFn: (data: any) => nutritionApi.addEntry(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meal-day', dateStr] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setShowAddFood(false);
      setSelectedFood(null);
      setGrams('100');
      setSearchQuery('');
    },
  });

  const deleteEntryMutation = useMutation({
    mutationFn: (id: string) => nutritionApi.deleteEntry(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meal-day', dateStr] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const handleAddFood = () => {
    if (!selectedFood || !selectedMealType) return;

    addEntryMutation.mutate({
      date: dateStr,
      mealType: selectedMealType,
      foodId: selectedFood.id,
      grams: parseFloat(grams),
    });
  };

  const getEntriesByType = (type: string) => {
    return mealDay?.entries?.filter((e) => e.mealType === type) || [];
  };

  const macroPercent = (value: number, total: number) => {
    if (total === 0) return 0;
    return Math.round((value / total) * 100);
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Nutrition</h1>
          <p className="text-gray-500">Track your daily food intake</p>
        </div>
      </div>

      {/* Date Selector */}
      <div className="card flex items-center justify-between">
        <button
          onClick={() => setSelectedDate((d) => subDays(d, 1))}
          className="btn-ghost p-2"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="text-center">
          <p className="font-semibold">{format(selectedDate, 'EEEE')}</p>
          <p className="text-sm text-gray-500">
            {format(selectedDate, 'MMMM d, yyyy')}
          </p>
        </div>
        <button
          onClick={() => setSelectedDate((d) => addDays(d, 1))}
          className="btn-ghost p-2"
          disabled={format(selectedDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd')}
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Daily Summary */}
      <div className="card">
        <h2 className="card-header">Daily Summary</h2>
        <div className="grid grid-cols-4 gap-4 text-center">
          <div className="p-3 bg-orange-50 rounded-lg">
            <Flame className="w-6 h-6 text-orange-500 mx-auto mb-1" />
            <p className="text-xl font-bold">{mealDay?.totals?.calories || 0}</p>
            <p className="text-xs text-gray-500">Calories</p>
          </div>
          <div className="p-3 bg-red-50 rounded-lg">
            <p className="text-xl font-bold">{mealDay?.totals?.protein || 0}g</p>
            <p className="text-xs text-gray-500">Protein</p>
          </div>
          <div className="p-3 bg-yellow-50 rounded-lg">
            <p className="text-xl font-bold">{mealDay?.totals?.carbs || 0}g</p>
            <p className="text-xs text-gray-500">Carbs</p>
          </div>
          <div className="p-3 bg-blue-50 rounded-lg">
            <p className="text-xl font-bold">{mealDay?.totals?.fat || 0}g</p>
            <p className="text-xs text-gray-500">Fat</p>
          </div>
        </div>

        {/* Macro breakdown bar */}
        {mealDay?.totals && mealDay.totals.calories > 0 && (
          <div className="mt-4">
            <div className="flex h-4 rounded-full overflow-hidden">
              <div
                className="bg-red-400"
                style={{
                  width: `${macroPercent(mealDay.totals.protein * 4, mealDay.totals.calories)}%`,
                }}
              />
              <div
                className="bg-yellow-400"
                style={{
                  width: `${macroPercent(mealDay.totals.carbs * 4, mealDay.totals.calories)}%`,
                }}
              />
              <div
                className="bg-blue-400"
                style={{
                  width: `${macroPercent(mealDay.totals.fat * 9, mealDay.totals.calories)}%`,
                }}
              />
            </div>
            <div className="flex justify-between mt-1 text-xs text-gray-500">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 bg-red-400 rounded-full" />
                Protein
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 bg-yellow-400 rounded-full" />
                Carbs
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 bg-blue-400 rounded-full" />
                Fat
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Meals */}
      {mealTypes.map((mealType) => {
        const entries = getEntriesByType(mealType.id);
        const mealCalories = entries.reduce((sum, e) => sum + e.calories, 0);

        return (
          <div key={mealType.id} className="card">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="text-xl">{mealType.icon}</span>
                <h3 className="font-semibold">{mealType.label}</h3>
                {mealCalories > 0 && (
                  <span className="text-sm text-gray-500">
                    ({mealCalories} kcal)
                  </span>
                )}
              </div>
              <button
                onClick={() => {
                  setSelectedMealType(mealType.id);
                  setShowAddFood(true);
                }}
                className="btn-secondary btn-sm"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add
              </button>
            </div>

            {entries.length > 0 ? (
              <div className="space-y-2">
                {entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="flex-1">
                      <p className="font-medium">{entry.food.name}</p>
                      <p className="text-sm text-gray-500">
                        {entry.grams}g · {Math.round(entry.calories)} kcal
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span>P: {Math.round(entry.protein)}g</span>
                      <span>C: {Math.round(entry.carbs)}g</span>
                      <span>F: {Math.round(entry.fat)}g</span>
                      <button
                        onClick={() => deleteEntryMutation.mutate(entry.id)}
                        className="text-gray-400 hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-400 text-sm text-center py-4">
                No entries yet
              </p>
            )}
          </div>
        );
      })}

      {/* Add Food Modal */}
      {showAddFood && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-t-xl sm:rounded-xl w-full max-w-md max-h-[80vh] flex flex-col">
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">
                  Add to {mealTypes.find((m) => m.id === selectedMealType)?.label}
                </h3>
                <button
                  onClick={() => {
                    setShowAddFood(false);
                    setSelectedFood(null);
                    setSearchQuery('');
                  }}
                  className="p-1 hover:bg-gray-100 rounded"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {!selectedFood && (
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="input pl-10"
                    placeholder="Search foods..."
                    autoFocus
                  />
                </div>
              )}
            </div>

            {selectedFood ? (
              <div className="p-4 space-y-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="font-semibold">{selectedFood.name}</p>
                  <p className="text-sm text-gray-500">
                    Per 100g: {selectedFood.caloriesPer100g} kcal · P:{' '}
                    {selectedFood.proteinPer100g}g · C: {selectedFood.carbsPer100g}g · F:{' '}
                    {selectedFood.fatPer100g}g
                  </p>
                </div>

                <div>
                  <label className="label">Portion (grams)</label>
                  <input
                    type="number"
                    value={grams}
                    onChange={(e) => setGrams(e.target.value)}
                    className="input"
                    min="1"
                    max="5000"
                  />
                </div>

                <div className="p-4 bg-primary-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-2">This portion:</p>
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div>
                      <p className="font-bold">
                        {Math.round((selectedFood.caloriesPer100g * parseFloat(grams || '0')) / 100)}
                      </p>
                      <p className="text-xs text-gray-500">kcal</p>
                    </div>
                    <div>
                      <p className="font-bold">
                        {Math.round((selectedFood.proteinPer100g * parseFloat(grams || '0')) / 100 * 10) / 10}g
                      </p>
                      <p className="text-xs text-gray-500">Protein</p>
                    </div>
                    <div>
                      <p className="font-bold">
                        {Math.round((selectedFood.carbsPer100g * parseFloat(grams || '0')) / 100 * 10) / 10}g
                      </p>
                      <p className="text-xs text-gray-500">Carbs</p>
                    </div>
                    <div>
                      <p className="font-bold">
                        {Math.round((selectedFood.fatPer100g * parseFloat(grams || '0')) / 100 * 10) / 10}g
                      </p>
                      <p className="text-xs text-gray-500">Fat</p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedFood(null)}
                    className="btn-secondary flex-1"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleAddFood}
                    className="btn-primary flex-1"
                    disabled={addEntryMutation.isPending}
                  >
                    {addEntryMutation.isPending ? 'Adding...' : 'Add Food'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-2">
                {foods?.map((food) => (
                  <button
                    key={food.id}
                    onClick={() => setSelectedFood(food)}
                    className="w-full text-left p-3 hover:bg-gray-50 rounded-lg"
                  >
                    <p className="font-medium">{food.name}</p>
                    <p className="text-sm text-gray-500">
                      {food.caloriesPer100g} kcal/100g · P: {food.proteinPer100g}g
                    </p>
                  </button>
                ))}
                {foods?.length === 0 && (
                  <p className="text-center text-gray-500 py-8">No foods found</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
