import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Plus, Scale, TrendingUp, Calendar, Trash2 } from 'lucide-react';
import { progressApi } from '../../api/client';
import type { BodyMetric } from '../../api/client';
import { format } from 'date-fns';

export const Progress: React.FC = () => {
  const [period, setPeriod] = useState('month');
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    weight: '',
    bodyFatPct: '',
    chest: '',
    waist: '',
    hips: '',
    notes: '',
  });

  const queryClient = useQueryClient();

  const { data: chartsData, isLoading: chartsLoading } = useQuery({
    queryKey: ['progress-charts', period],
    queryFn: async () => {
      const response = await progressApi.getCharts({ period });
      return response.data;
    },
  });

  const { data: metrics } = useQuery({
    queryKey: ['body-metrics'],
    queryFn: async () => {
      const response = await progressApi.getMetrics();
      return response.data;
    },
  });

  const { data: summary } = useQuery({
    queryKey: ['progress-summary'],
    queryFn: async () => {
      const response = await progressApi.getSummary();
      return response.data;
    },
  });

  const addMutation = useMutation({
    mutationFn: (data: any) => progressApi.addMetric(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['body-metrics'] });
      queryClient.invalidateQueries({ queryKey: ['progress-charts'] });
      queryClient.invalidateQueries({ queryKey: ['progress-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setShowAddForm(false);
      setFormData({
        date: format(new Date(), 'yyyy-MM-dd'),
        weight: '',
        bodyFatPct: '',
        chest: '',
        waist: '',
        hips: '',
        notes: '',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => progressApi.deleteMetric(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['body-metrics'] });
      queryClient.invalidateQueries({ queryKey: ['progress-charts'] });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addMutation.mutate({
      date: formData.date,
      weight: formData.weight ? parseFloat(formData.weight) : null,
      bodyFatPct: formData.bodyFatPct ? parseFloat(formData.bodyFatPct) : null,
      chest: formData.chest ? parseFloat(formData.chest) : null,
      waist: formData.waist ? parseFloat(formData.waist) : null,
      hips: formData.hips ? parseFloat(formData.hips) : null,
      notes: formData.notes || null,
    });
  };

  const chartData =
    chartsData?.bodyMetrics?.map((m: any) => ({
      date: format(new Date(m.date), 'MMM d'),
      weight: m.weight,
      bodyFat: m.bodyFatPct,
    })) || [];

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Progress</h1>
          <p className="text-gray-500">Track your body metrics over time</p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="btn-primary"
        >
          <Plus className="w-5 h-5 mr-2" />
          Add Measurement
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="card text-center">
          <Scale className="w-8 h-8 mx-auto mb-2 text-primary-600" />
          <p className="text-2xl font-bold">
            {summary?.currentWeight ? `${summary.currentWeight} kg` : '-'}
          </p>
          <p className="text-sm text-gray-500">Current Weight</p>
        </div>
        <div className="card text-center">
          <TrendingUp className="w-8 h-8 mx-auto mb-2 text-primary-600" />
          <p className="text-2xl font-bold">
            {summary?.weightChangeLastMonth !== null
              ? `${summary?.weightChangeLastMonth > 0 ? '+' : ''}${summary?.weightChangeLastMonth} kg`
              : '-'}
          </p>
          <p className="text-sm text-gray-500">30-day Change</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold">{summary?.workoutsThisWeek || 0}</p>
          <p className="text-sm text-gray-500">Workouts This Week</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold">{summary?.totalWorkouts || 0}</p>
          <p className="text-sm text-gray-500">Total Workouts</p>
        </div>
      </div>

      {/* Weight Chart */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="card-header mb-0">Weight Progress</h2>
          <div className="flex gap-2">
            {['week', 'month', 'quarter', 'year'].map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`btn btn-sm ${
                  period === p ? 'btn-primary' : 'btn-secondary'
                } capitalize`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {chartsLoading ? (
          <div className="h-64 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
          </div>
        ) : chartData.length > 0 ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" fontSize={12} />
                <YAxis fontSize={12} domain={['auto', 'auto']} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="weight"
                  stroke="#16a34a"
                  strokeWidth={2}
                  dot={{ fill: '#16a34a' }}
                  name="Weight (kg)"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-64 flex items-center justify-center text-gray-500">
            No data for this period
          </div>
        )}
      </div>

      {/* Recent Measurements */}
      <div className="card">
        <h2 className="card-header">Recent Measurements</h2>
        {metrics && metrics.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b border-gray-200">
                  <th className="pb-3 pr-4">Date</th>
                  <th className="pb-3 pr-4">Weight</th>
                  <th className="pb-3 pr-4">Body Fat</th>
                  <th className="pb-3 pr-4">Notes</th>
                  <th className="pb-3"></th>
                </tr>
              </thead>
              <tbody>
                {metrics.slice(0, 10).map((metric) => (
                  <tr key={metric.id} className="border-b border-gray-100">
                    <td className="py-3 pr-4">
                      {format(new Date(metric.date), 'MMM d, yyyy')}
                    </td>
                    <td className="py-3 pr-4">
                      {metric.weight ? `${metric.weight} kg` : '-'}
                    </td>
                    <td className="py-3 pr-4">
                      {metric.bodyFatPct ? `${metric.bodyFatPct}%` : '-'}
                    </td>
                    <td className="py-3 pr-4 text-gray-500 truncate max-w-[200px]">
                      {metric.notes || '-'}
                    </td>
                    <td className="py-3">
                      <button
                        onClick={() => {
                          if (confirm('Delete this measurement?')) {
                            deleteMutation.mutate(metric.id);
                          }
                        }}
                        className="text-gray-400 hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">No measurements yet</p>
        )}
      </div>

      {/* Add Measurement Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-t-xl sm:rounded-xl w-full max-w-md">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="font-semibold">Add Measurement</h3>
              <button
                onClick={() => setShowAddForm(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              <div>
                <label className="label">Date</label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) =>
                    setFormData((f) => ({ ...f, date: e.target.value }))
                  }
                  className="input"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Weight (kg)</label>
                  <input
                    type="number"
                    value={formData.weight}
                    onChange={(e) =>
                      setFormData((f) => ({ ...f, weight: e.target.value }))
                    }
                    className="input"
                    step="0.1"
                    min="20"
                    max="500"
                  />
                </div>
                <div>
                  <label className="label">Body Fat (%)</label>
                  <input
                    type="number"
                    value={formData.bodyFatPct}
                    onChange={(e) =>
                      setFormData((f) => ({ ...f, bodyFatPct: e.target.value }))
                    }
                    className="input"
                    step="0.1"
                    min="1"
                    max="60"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="label">Chest (cm)</label>
                  <input
                    type="number"
                    value={formData.chest}
                    onChange={(e) =>
                      setFormData((f) => ({ ...f, chest: e.target.value }))
                    }
                    className="input"
                    step="0.1"
                  />
                </div>
                <div>
                  <label className="label">Waist (cm)</label>
                  <input
                    type="number"
                    value={formData.waist}
                    onChange={(e) =>
                      setFormData((f) => ({ ...f, waist: e.target.value }))
                    }
                    className="input"
                    step="0.1"
                  />
                </div>
                <div>
                  <label className="label">Hips (cm)</label>
                  <input
                    type="number"
                    value={formData.hips}
                    onChange={(e) =>
                      setFormData((f) => ({ ...f, hips: e.target.value }))
                    }
                    className="input"
                    step="0.1"
                  />
                </div>
              </div>
              <div>
                <label className="label">Notes</label>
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
                disabled={addMutation.isPending}
              >
                {addMutation.isPending ? 'Saving...' : 'Save Measurement'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
