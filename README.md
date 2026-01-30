# FitTrack - Fitness Tracking Application

Full-stack fitness tracking application for logging workouts, tracking nutrition, setting goals, and monitoring progress.

## Features

- **User Authentication**: Secure registration and login with JWT tokens
- **Workout Logging**: Create and track workouts with exercises, sets, and reps
- **Progress Tracking**: Monitor weight, body measurements, and personal records
- **Nutrition Planning**: Log meals and track calories/macros (KBJU)
- **Goal Setting**: Set and track fitness goals with progress visualization
- **Dashboard**: Overview of your fitness journey with key metrics
- **Data Export**: Export your data in JSON or CSV format
- **Responsive Design**: Works on mobile and desktop

## Tech Stack

### Backend
- Node.js + Express + TypeScript
- Prisma ORM with SQLite (easily migrated to PostgreSQL)
- JWT authentication with refresh tokens
- Rate limiting and security middleware

### Frontend
- React 18 + TypeScript + Vite
- TanStack Query for data fetching
- Tailwind CSS for styling
- Recharts for data visualization
- React Router for navigation

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

1. Clone the repository and navigate to the project:
```bash
cd fitness-tracking
```

2. Install all dependencies:
```bash
npm install
npm run install:all
```

3. Set up the database:
```bash
npm run db:setup
```

This will:
- Generate Prisma client
- Create SQLite database
- Run seed data (exercises, foods, demo users)

4. Start development servers:
```bash
npm run dev
```

This starts:
- Backend API at http://localhost:3001
- Frontend at http://localhost:5173

### Demo Credentials

After running the seed, you can log in with:

**Demo User:**
- Email: `demo@fitness.local`
- Password: `User123!`

**Admin:**
- Email: `admin@fitness.local`
- Password: `Admin123!`

## Project Structure

```
fitness-tracking/
├── client/                 # React frontend
│   ├── src/
│   │   ├── api/           # API client and types
│   │   ├── components/    # Reusable components
│   │   ├── contexts/      # React contexts (Auth)
│   │   ├── pages/         # Page components
│   │   └── App.tsx        # Main app with routing
│   └── package.json
├── server/                 # Express backend
│   ├── src/
│   │   ├── routes/        # API routes
│   │   ├── middleware/    # Express middleware
│   │   ├── utils/         # Utility functions
│   │   └── index.ts       # Server entry point
│   ├── prisma/
│   │   ├── schema.prisma  # Database schema
│   │   └── seed.ts        # Seed data
│   └── package.json
├── package.json            # Root package.json
└── README.md
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout
- `POST /api/auth/change-password` - Change password

### User
- `GET /api/user/profile` - Get profile
- `PUT /api/user/profile` - Update profile
- `GET /api/user/export` - Export user data
- `DELETE /api/user/account` - Delete account

### Workouts
- `GET /api/workouts` - List workouts
- `POST /api/workouts` - Create workout
- `GET /api/workouts/:id` - Get workout
- `PUT /api/workouts/:id` - Update workout
- `DELETE /api/workouts/:id` - Delete workout
- `POST /api/workouts/:id/copy` - Copy workout

### Exercises
- `GET /api/exercises` - List exercises
- `POST /api/exercises` - Create custom exercise
- `GET /api/exercises/:id/history` - Get exercise history/PRs

### Progress
- `GET /api/progress/metrics` - Get body metrics
- `POST /api/progress/metrics` - Add body metric
- `GET /api/progress/charts` - Get chart data
- `GET /api/progress/summary` - Get summary stats

### Nutrition
- `GET /api/nutrition/days/:date` - Get meal day
- `POST /api/nutrition/entries` - Add meal entry
- `GET /api/nutrition/foods` - List foods
- `POST /api/nutrition/foods` - Create custom food

### Goals
- `GET /api/goals` - List goals
- `POST /api/goals` - Create goal
- `PUT /api/goals/:id` - Update goal
- `PATCH /api/goals/:id/progress` - Update goal progress
- `DELETE /api/goals/:id` - Delete goal

### Dashboard
- `GET /api/dashboard` - Get dashboard data
- `GET /api/dashboard/recommendations` - Get recommendations

## Environment Variables

### Server (.env)
```
PORT=3001
DATABASE_URL="file:./dev.db"
JWT_SECRET=your-secret-key
CORS_ORIGIN=http://localhost:5173
```

### Client (.env)
```
VITE_API_URL=http://localhost:3001/api
```

## Building for Production

```bash
npm run build
```

This builds both client and server. The client build goes to `client/dist/`.

## License

MIT
