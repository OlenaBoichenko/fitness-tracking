import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Dumbbell,
  TrendingUp,
  Target,
  Utensils,
  BarChart3,
  Smartphone,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Zap,
  Shield,
  Clock,
} from 'lucide-react';
import { PublicLayout } from '../../components/public/PublicLayout';

// Feature cards data
const features = [
  {
    icon: Dumbbell,
    title: 'Quick Workout Logging',
    description: 'Log your workouts in seconds with our intuitive interface. Track sets, reps, and weights effortlessly.',
  },
  {
    icon: TrendingUp,
    title: 'Progress Charts',
    description: 'Visualize your fitness journey with beautiful charts. See your gains over time.',
  },
  {
    icon: Target,
    title: 'Goals & Progress',
    description: 'Set fitness goals and track your progress with smart progress bars and milestones.',
  },
  {
    icon: Utensils,
    title: 'Nutrition Tracking',
    description: 'Track calories, protein, carbs, and fats. Complete KBJU tracking for your meals.',
  },
  {
    icon: BarChart3,
    title: 'Detailed Analytics',
    description: 'Get insights into your training patterns, volume progression, and performance trends.',
  },
  {
    icon: Smartphone,
    title: 'Mobile Responsive',
    description: 'Access your fitness data anywhere. Works perfectly on phones, tablets, and desktops.',
  },
];

// How it works steps
const steps = [
  {
    number: '01',
    title: 'Create Account',
    description: 'Sign up in seconds and set up your fitness profile with your goals.',
  },
  {
    number: '02',
    title: 'Track Your Activity',
    description: 'Log workouts, meals, and body metrics with our easy-to-use interface.',
  },
  {
    number: '03',
    title: 'See Your Progress',
    description: 'Watch your progress unfold with charts, stats, and achievement tracking.',
  },
];

// Screenshots data with images (reduced by 1.5x: 533x333)
const screenshots = [
  {
    title: 'Dashboard',
    description: 'Your fitness overview at a glance',
    image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=533&h=333&fit=crop',
  },
  {
    title: 'Workouts',
    description: 'Log and track every training session',
    image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=533&h=333&fit=crop',
  },
  {
    title: 'Progress',
    description: 'Visualize your fitness journey',
    image: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=533&h=333&fit=crop',
  },
  {
    title: 'Nutrition',
    description: 'Track meals and macros',
    image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=533&h=333&fit=crop',
  },
  {
    title: 'Goals',
    description: 'Set and achieve your targets',
    image: 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=533&h=333&fit=crop',
  },
];

export const Landing: React.FC = () => {
  const [currentSlide, setCurrentSlide] = useState(0);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % screenshots.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + screenshots.length) % screenshots.length);
  };

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-primary-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left: Text Content */}
            <div className="text-center lg:text-left">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight">
                Your Complete{' '}
                <span className="text-primary-600">Fitness</span> Companion
              </h1>
              <p className="mt-6 text-lg sm:text-xl text-gray-600 max-w-2xl">
                Track workouts, monitor progress, and plan nutrition — all in one place.
                Achieve your fitness goals with powerful analytics and insights.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <Link
                  to="/login"
                  className="bg-primary-600 text-white px-8 py-4 rounded-xl font-semibold text-lg hover:bg-primary-700 transition-colors shadow-lg shadow-primary-600/30"
                >
                  Try Demo
                </Link>
                <Link
                  to="/register"
                  className="bg-white text-gray-900 px-8 py-4 rounded-xl font-semibold text-lg border-2 border-gray-200 hover:border-gray-300 transition-colors"
                >
                  Get Started Free
                </Link>
              </div>

              {/* Badges */}
              <div className="mt-8 flex flex-wrap gap-3 justify-center lg:justify-start">
                <span className="inline-flex items-center gap-2 bg-white px-4 py-2 rounded-full text-sm font-medium text-gray-700 shadow-sm">
                  <Smartphone className="w-4 h-4 text-primary-600" />
                  Mobile Responsive
                </span>
                <span className="inline-flex items-center gap-2 bg-white px-4 py-2 rounded-full text-sm font-medium text-gray-700 shadow-sm">
                  <BarChart3 className="w-4 h-4 text-primary-600" />
                  Smart Charts
                </span>
                <span className="inline-flex items-center gap-2 bg-white px-4 py-2 rounded-full text-sm font-medium text-gray-700 shadow-sm">
                  <Target className="w-4 h-4 text-primary-600" />
                  Goal Tracking
                </span>
              </div>
            </div>

            {/* Right: Dashboard Preview */}
            <div className="relative">
              <div className="relative bg-gradient-to-br from-primary-600 to-primary-800 rounded-2xl shadow-2xl p-6 sm:p-8">
                {/* Mock Dashboard */}
                <div className="bg-white rounded-xl p-4 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-500 text-sm">Welcome back</p>
                      <p className="text-gray-900 font-bold text-lg">Fitness Dashboard</p>
                    </div>
                    <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                      <Dumbbell className="w-5 h-5 text-primary-600" />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-primary-50 rounded-lg p-3 text-center">
                      <p className="text-2xl font-bold text-primary-600">12</p>
                      <p className="text-xs text-gray-500">Workouts</p>
                    </div>
                    <div className="bg-blue-50 rounded-lg p-3 text-center">
                      <p className="text-2xl font-bold text-blue-600">75kg</p>
                      <p className="text-xs text-gray-500">Weight</p>
                    </div>
                    <div className="bg-orange-50 rounded-lg p-3 text-center">
                      <p className="text-2xl font-bold text-orange-600">2100</p>
                      <p className="text-xs text-gray-500">Calories</p>
                    </div>
                  </div>

                  {/* Mini Chart */}
                  <div className="h-24 bg-gray-50 rounded-lg flex items-end justify-around px-4 py-2">
                    {[40, 65, 45, 80, 55, 70, 90].map((height, i) => (
                      <div
                        key={i}
                        className="w-6 bg-primary-500 rounded-t"
                        style={{ height: `${height}%` }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Decorative elements */}
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-primary-200 rounded-full blur-2xl opacity-60" />
              <div className="absolute -bottom-4 -left-4 w-32 h-32 bg-blue-200 rounded-full blur-2xl opacity-60" />
            </div>
          </div>
        </div>

        {/* Wave decoration */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M0 120L60 110C120 100 240 80 360 70C480 60 600 60 720 65C840 70 960 80 1080 85C1200 90 1320 90 1380 90L1440 90V120H1380C1320 120 1200 120 1080 120C960 120 840 120 720 120C600 120 480 120 360 120C240 120 120 120 60 120H0Z"
              fill="white"
            />
          </svg>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900">
              Everything You Need to{' '}
              <span className="text-primary-600">Succeed</span>
            </h2>
            <p className="mt-4 text-lg text-gray-600 max-w-2xl mx-auto">
              Powerful features designed to help you track, analyze, and improve your fitness journey
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="bg-white border border-gray-100 rounded-2xl p-6 hover:shadow-lg hover:border-primary-100 transition-all group"
              >
                <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center mb-4 group-hover:bg-primary-600 transition-colors">
                  <feature.icon className="w-6 h-6 text-primary-600 group-hover:text-white transition-colors" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-16 sm:py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900">
              How It <span className="text-primary-600">Works</span>
            </h2>
            <p className="mt-4 text-lg text-gray-600">
              Get started in three simple steps
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {steps.map((step, index) => (
              <div key={index} className="relative">
                {/* Connector line */}
                {index < steps.length - 1 && (
                  <div className="hidden md:block absolute top-12 left-1/2 w-full h-0.5 bg-primary-200" />
                )}

                <div className="relative bg-white rounded-2xl p-8 text-center shadow-sm">
                  <div className="w-16 h-16 bg-primary-600 rounded-full flex items-center justify-center mx-auto mb-6 text-2xl font-bold text-white">
                    {step.number}
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                    {step.title}
                  </h3>
                  <p className="text-gray-600">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Screenshots Carousel Section */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900">
              See It in <span className="text-primary-600">Action</span>
            </h2>
            <p className="mt-4 text-lg text-gray-600">
              Explore the key screens of FitTrack
            </p>
          </div>

          {/* Carousel */}
          <div className="relative">
            <div className="overflow-hidden rounded-2xl">
              <div
                className="flex transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${currentSlide * 100}%)` }}
              >
                {screenshots.map((screen, index) => (
                  <div key={index} className="w-full flex-shrink-0 px-4">
                    <div className="rounded-2xl overflow-hidden aspect-video relative">
                      <img
                        src={screen.image}
                        alt={screen.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex items-end justify-center pb-8">
                        <div className="text-center text-white">
                          <h3 className="text-2xl sm:text-3xl font-bold mb-2">{screen.title}</h3>
                          <p className="text-white/80">{screen.description}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Navigation Buttons */}
            <button
              onClick={prevSlide}
              className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 bg-white shadow-lg rounded-full p-3 hover:bg-gray-50 transition-colors"
            >
              <ChevronLeft className="w-6 h-6 text-gray-600" />
            </button>
            <button
              onClick={nextSlide}
              className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 bg-white shadow-lg rounded-full p-3 hover:bg-gray-50 transition-colors"
            >
              <ChevronRight className="w-6 h-6 text-gray-600" />
            </button>

            {/* Dots */}
            <div className="flex justify-center gap-2 mt-6">
              {screenshots.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentSlide(index)}
                  className={`w-3 h-3 rounded-full transition-colors ${
                    currentSlide === index ? 'bg-primary-600' : 'bg-gray-300'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Grid preview (visible on larger screens) */}
          <div className="hidden lg:grid grid-cols-5 gap-4 mt-12">
            {screenshots.map((screen, index) => (
              <button
                key={index}
                onClick={() => setCurrentSlide(index)}
                className={`rounded-xl overflow-hidden aspect-video relative transition-all ${
                  currentSlide === index ? 'ring-4 ring-primary-600 ring-offset-2' : 'opacity-70 hover:opacity-100'
                }`}
              >
                <img
                  src={screen.image}
                  alt={screen.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                  <p className="font-semibold text-sm text-white">{screen.title}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 sm:py-24 bg-gray-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold">
                Why Choose <span className="text-primary-400">FitTrack</span>?
              </h2>
              <p className="mt-4 text-gray-400 text-lg">
                Built by fitness enthusiasts, for fitness enthusiasts. We understand what you need to succeed.
              </p>

              <div className="mt-8 space-y-6">
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-10 h-10 bg-primary-600/20 rounded-lg flex items-center justify-center">
                    <Zap className="w-5 h-5 text-primary-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">Lightning Fast</h3>
                    <p className="text-gray-400">Log workouts in seconds, not minutes. Optimized for speed.</p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-10 h-10 bg-primary-600/20 rounded-lg flex items-center justify-center">
                    <Shield className="w-5 h-5 text-primary-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">Secure & Private</h3>
                    <p className="text-gray-400">Your data is encrypted and never shared with third parties.</p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-10 h-10 bg-primary-600/20 rounded-lg flex items-center justify-center">
                    <Clock className="w-5 h-5 text-primary-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">Always Available</h3>
                    <p className="text-gray-400">Access your fitness data anytime, anywhere, on any device.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-gray-800 rounded-2xl p-8">
              <div className="space-y-4">
                {[
                  'Unlimited workout tracking',
                  'Progress charts & analytics',
                  'Nutrition & macro tracking',
                  'Goal setting & milestones',
                  'Exercise library (40+ exercises)',
                  'Mobile-friendly interface',
                ].map((item, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-primary-400 flex-shrink-0" />
                    <span className="text-gray-300">{item}</span>
                  </div>
                ))}
              </div>

              <div className="mt-8 pt-8 border-t border-gray-700">
                <p className="text-gray-400 mb-4">Start your fitness journey today</p>
                <Link
                  to="/register"
                  className="block w-full bg-primary-600 text-white text-center px-6 py-4 rounded-xl font-semibold hover:bg-primary-700 transition-colors"
                >
                  Create Free Account
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 sm:py-24 bg-gradient-to-r from-primary-600 to-primary-700">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Ready to Transform Your Fitness?
          </h2>
          <p className="text-primary-100 text-lg mb-8">
            Join thousands of users who are already tracking their way to better health
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/register"
              className="bg-white text-primary-600 px-8 py-4 rounded-xl font-semibold text-lg hover:bg-gray-100 transition-colors"
            >
              Get Started Free
            </Link>
            <Link
              to="/login"
              className="bg-primary-500 text-white px-8 py-4 rounded-xl font-semibold text-lg hover:bg-primary-400 transition-colors border border-primary-400"
            >
              Try Demo
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
