import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  User,
  Scale,
  Globe,
  Download,
  Trash2,
  Lock,
  Bell,
  Link,
  LogOut,
  AlertTriangle,
  Check,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { userApi, authApi } from '../../api/client';
import { useNavigate } from 'react-router-dom';

export const Settings: React.FC = () => {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    gender: user?.gender || '',
    height: user?.height?.toString() || '',
    weight: user?.weight?.toString() || '',
    activityLevel: user?.activityLevel || '',
  });

  const [preferencesForm, setPreferencesForm] = useState({
    units: user?.units || 'metric',
    locale: user?.locale || 'en',
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [deletePassword, setDeletePassword] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const profileMutation = useMutation({
    mutationFn: (data: any) => userApi.updateProfile(data),
    onSuccess: (response) => {
      updateUser(response.data);
      showSuccess('Profile updated successfully');
    },
  });

  const preferencesMutation = useMutation({
    mutationFn: (data: any) => userApi.updateProfile(data),
    onSuccess: (response) => {
      updateUser(response.data);
      showSuccess('Preferences updated successfully');
    },
  });

  const passwordMutation = useMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string }) =>
      authApi.changePassword(data),
    onSuccess: async () => {
      showSuccess('Password changed successfully. Please log in again.');
      await logout();
      navigate('/login');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (password: string) => userApi.deleteAccount(password),
    onSuccess: async () => {
      await logout();
      navigate('/login');
    },
  });

  const showSuccess = (message: string) => {
    setSuccessMessage(message);
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    profileMutation.mutate({
      name: profileForm.name,
      gender: profileForm.gender || null,
      height: profileForm.height ? parseFloat(profileForm.height) : null,
      weight: profileForm.weight ? parseFloat(profileForm.weight) : null,
      activityLevel: profileForm.activityLevel || null,
    });
  };

  const handlePreferencesSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    preferencesMutation.mutate({
      units: preferencesForm.units,
      locale: preferencesForm.locale,
    });
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      alert('Passwords do not match');
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      alert('Password must be at least 8 characters');
      return;
    }
    passwordMutation.mutate({
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword,
    });
  };

  const handleExport = async (format: 'json' | 'csv') => {
    try {
      const response = await userApi.exportData(format);
      const blob = new Blob([response.data], {
        type: format === 'json' ? 'application/json' : 'text/csv',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fitness-data.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      showSuccess(`Data exported as ${format.toUpperCase()}`);
    } catch (error) {
      alert('Export failed');
    }
  };

  const handleDelete = () => {
    if (!deletePassword) {
      alert('Please enter your password');
      return;
    }
    deleteMutation.mutate(deletePassword);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-20 lg:pb-0">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-500">Manage your account and preferences</p>
      </div>

      {successMessage && (
        <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700">
          <Check className="w-5 h-5" />
          {successMessage}
        </div>
      )}

      {/* Profile Section */}
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <User className="w-5 h-5 text-primary-600" />
          <h2 className="card-header mb-0">Profile</h2>
        </div>

        <form onSubmit={handleProfileSubmit} className="space-y-4">
          <div>
            <label className="label">Name</label>
            <input
              type="text"
              value={profileForm.name}
              onChange={(e) =>
                setProfileForm((f) => ({ ...f, name: e.target.value }))
              }
              className="input"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Gender</label>
              <select
                value={profileForm.gender}
                onChange={(e) =>
                  setProfileForm((f) => ({ ...f, gender: e.target.value }))
                }
                className="input"
              >
                <option value="">Not specified</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="label">Activity Level</label>
              <select
                value={profileForm.activityLevel}
                onChange={(e) =>
                  setProfileForm((f) => ({ ...f, activityLevel: e.target.value }))
                }
                className="input"
              >
                <option value="">Not specified</option>
                <option value="sedentary">Sedentary</option>
                <option value="light">Lightly Active</option>
                <option value="moderate">Moderately Active</option>
                <option value="active">Active</option>
                <option value="very_active">Very Active</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Height (cm)</label>
              <input
                type="number"
                value={profileForm.height}
                onChange={(e) =>
                  setProfileForm((f) => ({ ...f, height: e.target.value }))
                }
                className="input"
                min="50"
                max="300"
              />
            </div>
            <div>
              <label className="label">Weight (kg)</label>
              <input
                type="number"
                value={profileForm.weight}
                onChange={(e) =>
                  setProfileForm((f) => ({ ...f, weight: e.target.value }))
                }
                className="input"
                min="20"
                max="500"
                step="0.1"
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={profileMutation.isPending}
          >
            {profileMutation.isPending ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </div>

      {/* Preferences Section */}
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <Globe className="w-5 h-5 text-primary-600" />
          <h2 className="card-header mb-0">Preferences</h2>
        </div>

        <form onSubmit={handlePreferencesSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Units</label>
              <select
                value={preferencesForm.units}
                onChange={(e) =>
                  setPreferencesForm((f) => ({ ...f, units: e.target.value }))
                }
                className="input"
              >
                <option value="metric">Metric (kg, km)</option>
                <option value="imperial">Imperial (lbs, mi)</option>
              </select>
            </div>
            <div>
              <label className="label">Language</label>
              <select
                value={preferencesForm.locale}
                onChange={(e) =>
                  setPreferencesForm((f) => ({ ...f, locale: e.target.value }))
                }
                className="input"
              >
                <option value="en">English</option>
                <option value="ru">Russian</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={preferencesMutation.isPending}
          >
            {preferencesMutation.isPending ? 'Saving...' : 'Save Preferences'}
          </button>
        </form>
      </div>

      {/* Password Section */}
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <Lock className="w-5 h-5 text-primary-600" />
          <h2 className="card-header mb-0">Change Password</h2>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div>
            <label className="label">Current Password</label>
            <input
              type="password"
              value={passwordForm.currentPassword}
              onChange={(e) =>
                setPasswordForm((f) => ({ ...f, currentPassword: e.target.value }))
              }
              className="input"
              required
            />
          </div>
          <div>
            <label className="label">New Password</label>
            <input
              type="password"
              value={passwordForm.newPassword}
              onChange={(e) =>
                setPasswordForm((f) => ({ ...f, newPassword: e.target.value }))
              }
              className="input"
              required
              minLength={8}
            />
          </div>
          <div>
            <label className="label">Confirm New Password</label>
            <input
              type="password"
              value={passwordForm.confirmPassword}
              onChange={(e) =>
                setPasswordForm((f) => ({ ...f, confirmPassword: e.target.value }))
              }
              className="input"
              required
            />
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={passwordMutation.isPending}
          >
            {passwordMutation.isPending ? 'Changing...' : 'Change Password'}
          </button>
        </form>
      </div>

      {/* Export Data Section */}
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <Download className="w-5 h-5 text-primary-600" />
          <h2 className="card-header mb-0">Export Data</h2>
        </div>

        <p className="text-gray-500 mb-4">
          Download all your fitness data including workouts, nutrition, and progress.
        </p>

        <div className="flex gap-3">
          <button
            onClick={() => handleExport('json')}
            className="btn-secondary"
          >
            Export as JSON
          </button>
          <button
            onClick={() => handleExport('csv')}
            className="btn-secondary"
          >
            Export as CSV
          </button>
        </div>
      </div>

      {/* Delete Account Section */}
      <div className="card border-red-200">
        <div className="flex items-center gap-3 mb-4">
          <AlertTriangle className="w-5 h-5 text-red-600" />
          <h2 className="card-header mb-0 text-red-600">Danger Zone</h2>
        </div>

        <p className="text-gray-500 mb-4">
          Permanently delete your account and all associated data. This action
          cannot be undone.
        </p>

        {!showDeleteConfirm ? (
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="btn-danger"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Delete Account
          </button>
        ) : (
          <div className="space-y-4 p-4 bg-red-50 rounded-lg">
            <p className="text-sm text-red-700 font-medium">
              Are you sure? Enter your password to confirm:
            </p>
            <input
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              className="input"
              placeholder="Your password"
            />
            <div className="flex gap-3">
              <button
                onClick={handleDelete}
                className="btn-danger"
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Confirm Delete'}
              </button>
              <button
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setDeletePassword('');
                }}
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
