# Vita AI Smart Task Manager - Backend

A Node.js Express backend for the Vita AI Smart Task Manager Feature V1. This system implements a sophisticated task prioritization engine with anti-nag substitution logic, time-of-day gating, and daily reset behavior.

## Features

- **Intelligent Task Scoring**: Uses a multi-factor scoring algorithm considering urgency, impact, effort, time-of-day, and penalty factors
- **Anti-nag Substitution**: Automatically substitutes tasks with micro-alternatives after 3 dismissals
- **Time-of-day Gating**: Soft gating that reduces task priority outside optimal time windows
- **Daily Reset**: Automatically resets task counters at midnight
- **No Immediate Repeats**: Prevents recently dismissed tasks from appearing in the next recommendation cycle
- **Deterministic Sorting**: Ensures consistent task ordering for the same input conditions

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run tests
npm test

# Start production server
npm start
```

The server will run on `http://localhost:3000`

## API Endpoints

### Health Check
```bash
GET /
```
Returns server status.

### Admin Endpoints

#### Seed Database
```bash
POST /admin/seed
```
Loads the initial task catalog into memory.

#### Set Metrics (Testing)
```bash
POST /admin/setMetrics
Content-Type: application/json

{
  "metrics": {
    "water_ml": 900,
    "steps": 4000,
    "sleep_hours": 6,
    "screen_time_min": 150,
    "mood_1to5": 2
  }
}
```

#### Get State (Development)
```bash
GET /admin/state
```
Returns current in-memory state for debugging.

### Core Endpoints

#### Get Recommendations
```bash
GET /recommendations?time=2025-09-28T15:00:00
```
Returns up to 4 prioritized task recommendations. The `time` parameter is optional for testing.

#### Dismiss Task
```bash
POST /actions/dismiss
Content-Type: application/json

{
  "taskId": "water-500"
}
```

#### Complete Task
```bash
POST /actions/complete
Content-Type: application/json

{
  "taskId": "screen-break-10"
}
```

## Scoring Algorithm

The scoring system uses a weighted combination of factors:

```
score = W_urgency * urgencyContribution
      + W_impact * (impact_weight / 5)
      + W_effort * inverseEffort(effort_min)
      + W_tod * timeOfDayFactor
      - W_penalty * ignores
```

### Weights
- `W_urgency = 0.5` - How urgent the task is based on current metrics
- `W_impact = 0.3` - Task's impact weight (normalized to 0-1)
- `W_effort = 0.15` - Inverse effort factor (easier tasks score higher)
- `W_tod = 0.15` - Time-of-day factor
- `W_penalty = 0.2` - Penalty for dismissed tasks

### Urgency Calculation by Category

- **Hydration**: `(2000 - water_ml) / 2000` (0 if >= 2000ml)
- **Movement**: `(8000 - steps) / 8000` (0 if >= 8000 steps)
- **Sleep**: `(7 - sleep_hours) / 7` (0 if >= 7 hours)
- **Screen**: `screen_time_min / 120` (1 if >= 120 minutes)
- **Mood**: `1` if mood <= 2, otherwise `0.3`

### Time Windows
- **Morning**: 05:00 — 11:59
- **Day**: 12:00 — 17:59
- **Evening**: 18:00 — 23:59

Tasks outside their time gate get `timeFactor = 0.2` instead of `1.0`.

## Example Usage Scenarios

### Scenario A: Reference Scores
```bash
# Seed database
curl -X POST http://localhost:3000/admin/seed

# Set metrics
curl -X POST -H "Content-Type: application/json" \
  -d '{"metrics":{"water_ml":900,"steps":4000,"sleep_hours":6,"screen_time_min":150,"mood_1to5":2}}' \
  http://localhost:3000/admin/setMetrics

# Get recommendations
curl "http://localhost:3000/recommendations?time=2025-09-28T15:00:00"
```

Expected top 4 tasks with scores:
1. `screen-break-10`: 1.8918
2. `water-500`: 1.6784
3. `steps-1k`: 1.6418
4. `mood-check-quick`: 1.3146

### Scenario B: Substitution After 3 Dismissals
```bash
# Dismiss water-500 three times
curl -X POST -H "Content-Type: application/json" \
  -d '{"taskId":"water-500"}' \
  http://localhost:3000/actions/dismiss

# Repeat 2 more times...

# Get recommendations - should show water-250 instead
curl "http://localhost:3000/recommendations?time=2025-09-28T15:00:00"
```

### Scenario C: Task Completion
```bash
# Complete a task
curl -X POST -H "Content-Type: application/json" \
  -d '{"taskId":"screen-break-10"}' \
  http://localhost:3000/actions/complete

# Task will be hidden from recommendations for the rest of the day
curl "http://localhost:3000/recommendations?time=2025-09-28T15:00:00"
```

## Task Catalog

The system uses 7 predefined tasks:

1. **water-500**: Drink 500 ml water (micro: water-250)
2. **water-250**: Drink 250 ml water
3. **steps-1k**: Walk 1,000 steps (micro: steps-300)
4. **steps-300**: Walk 300 steps
5. **screen-break-10**: Take a 10-min screen break
6. **sleep-winddown-15**: 15-min wind-down routine (evening only)
7. **mood-check-quick**: Quick mood check-in

## Architecture

```
src/
├── index.js              # Express app entry point
├── routes/               # API route definitions
├── controllers/          # Request handlers
├── services/             # Business logic
├── data/                 # In-memory state and seed data
├── utils/                # Utility functions
└── tests/                # Unit and integration tests
```

## Key Behaviors

### Daily Reset
- Automatically resets `ignores` and `completedToday` at midnight
- Implemented lazily on first request after date change
- No background cron jobs required

### Anti-nag Substitution
- After 3 dismissals, tasks with `micro_alt` are replaced by their micro version
- Substitution applies only to recommendation generation, not permanent state
- Original task state remains unchanged

### No Immediate Repeats
- Recently dismissed tasks are excluded from the immediate next recommendation cycle
- `recentlyDismissed` set is cleared after each recommendation response
- Prevents user frustration from seeing the same dismissed task immediately

### Time Gating Relaxation
- If fewer than 4 tasks are eligible due to time gates, system relaxes gating
- Re-scores all tasks with `timeFactor = 1` to ensure 4 unique recommendations
- Never returns duplicate task IDs

## Testing

The test suite includes:

- **Unit tests**: Scoring functions, substitution logic
- **Integration tests**: Full API workflows
- **Scenario tests**: All reference scenarios with exact score validation

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch
```

## Development Notes

- Single-user, in-memory system (no database required)
- All scores rounded to 4 decimal places for consistency
- Deterministic sorting ensures reproducible results
- Comprehensive rationale strings for debugging score calculations

## Dependencies

- **express**: Web framework
- **cors**: Cross-origin resource sharing
- **jest**: Testing framework
- **supertest**: HTTP assertion library
- **nodemon**: Development auto-restart