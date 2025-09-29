const request = require('supertest');
const app = require('../index');

describe('Recommendations API Integration Tests', () => {
  beforeEach(async () => {
    // Seed the database before each test
    await request(app)
      .post('/admin/seed')
      .expect(200);
  });

  describe('Scenario A - Functional Test', () => {
    test('should return 4 prioritized tasks with correct ordering logic', async () => {
      // Set metrics
      await request(app)
        .post('/admin/setMetrics')
        .send({
          metrics: {
            water_ml: 900,
            steps: 4000,
            sleep_hours: 6,
            screen_time_min: 150,
            mood_1to5: 2
          }
        })
        .expect(200);

      // Get recommendations
      const response = await request(app)
        .get('/recommendations?time=2025-09-28T15:00:00')
        .expect(200);

      const recommendations = response.body.recommendations;
      
      expect(recommendations).toHaveLength(4);
      
      // Check that all tasks have required fields
      recommendations.forEach(task => {
        expect(task).toHaveProperty('id');
        expect(task).toHaveProperty('score');
        expect(task).toHaveProperty('rationale');
        expect(typeof task.score).toBe('number');
        expect(task.score).toBeGreaterThan(0);
      });
      
      // Check that scores are in descending order
      for (let i = 0; i < recommendations.length - 1; i++) {
        expect(recommendations[i].score).toBeGreaterThanOrEqual(recommendations[i + 1].score);
      }
      
      // Screen task should have highest urgency due to high screen time (150 > 120)
      const screenTask = recommendations.find(t => t.id === 'screen-break-10');
      expect(screenTask).toBeDefined();
      expect(screenTask.score).toBeGreaterThan(0.9); // Should have high score
      
      // Hydration and movement should also be present due to gaps
      const hydrationTask = recommendations.find(t => t.category === 'hydration');
      const movementTask = recommendations.find(t => t.category === 'movement');
      expect(hydrationTask).toBeDefined();
      expect(movementTask).toBeDefined();
    });
  });

  describe('Scenario B - Substitution after ignores', () => {
    test('should substitute water-500 with water-250 after 3 dismissals', async () => {
      // Set metrics
      await request(app)
        .post('/admin/setMetrics')
        .send({
          metrics: {
            water_ml: 900,
            steps: 4000,
            sleep_hours: 6,
            screen_time_min: 150,
            mood_1to5: 2
          }
        })
        .expect(200);

      // Dismiss water-500 three times
      for (let i = 0; i < 3; i++) {
        await request(app)
          .post('/actions/dismiss')
          .send({ taskId: 'water-500' })
          .expect(200);
      }

      // Get recommendations
      const response = await request(app)
        .get('/recommendations?time=2025-09-28T15:00:00')
        .expect(200);

      const recommendations = response.body.recommendations;
      const waterTask = recommendations.find(t => t.id === 'water-250');
      
      expect(waterTask).toBeDefined();
      expect(waterTask.score).toBeGreaterThan(0.5); // Should have reasonable score
      
      // Should not contain water-500 (it was substituted)
      expect(recommendations.find(t => t.id === 'water-500')).toBeUndefined();
      
      // Should contain the micro alternative instead
      expect(recommendations.find(t => t.id === 'water-250')).toBeDefined();
    });
  });

  describe('Scenario C - Completion hides task', () => {
    test('should hide completed task from recommendations', async () => {
      // Set metrics
      await request(app)
        .post('/admin/setMetrics')
        .send({
          metrics: {
            water_ml: 900,
            steps: 4000,
            sleep_hours: 6,
            screen_time_min: 150,
            mood_1to5: 2
          }
        })
        .expect(200);

      // Complete screen-break-10
      await request(app)
        .post('/actions/complete')
        .send({ taskId: 'screen-break-10' })
        .expect(200);

      // Get recommendations
      const response = await request(app)
        .get('/recommendations?time=2025-09-28T15:00:00')
        .expect(200);

      const recommendations = response.body.recommendations;
      
      // Should not contain screen-break-10
      expect(recommendations.find(t => t.id === 'screen-break-10')).toBeUndefined();
      expect(recommendations).toHaveLength(4);
    });
  });

  describe('Scenario D - Time gating affects scores', () => {
    test('should show different scores for sleep task at different times', async () => {
      // Set metrics with urgent sleep
      await request(app)
        .post('/admin/setMetrics')
        .send({
          metrics: {
            water_ml: 2000,
            steps: 8000,
            sleep_hours: 5,
            screen_time_min: 60,
            mood_1to5: 4
          }
        })
        .expect(200);

      // Get recommendations at 15:00 (day window, sleep task gated for evening)
      const dayResponse = await request(app)
        .get('/recommendations?time=2025-09-28T15:00:00')
        .expect(200);

      // Get recommendations at 20:00 (evening window, sleep task not gated)
      const eveningResponse = await request(app)
        .get('/recommendations?time=2025-09-28T20:00:00')
        .expect(200);

      const daySleepTask = dayResponse.body.recommendations.find(t => t.id === 'sleep-winddown-15');
      const eveningSleepTask = eveningResponse.body.recommendations.find(t => t.id === 'sleep-winddown-15');

      expect(daySleepTask).toBeDefined();
      expect(eveningSleepTask).toBeDefined();
      
      // Evening score should be higher due to time factor
      expect(eveningSleepTask.score).toBeGreaterThan(daySleepTask.score);
    });
  });

  describe('No immediate repeat behavior', () => {
    test('should not repeat recently dismissed task in immediate next call', async () => {
      // Set metrics
      await request(app)
        .post('/admin/setMetrics')
        .send({
          metrics: {
            water_ml: 900,
            steps: 4000,
            sleep_hours: 6,
            screen_time_min: 150,
            mood_1to5: 2
          }
        })
        .expect(200);

      // Get initial recommendations
      const initialResponse = await request(app)
        .get('/recommendations?time=2025-09-28T15:00:00')
        .expect(200);

      const topTask = initialResponse.body.recommendations[0];

      // Dismiss the top task
      await request(app)
        .post('/actions/dismiss')
        .send({ taskId: topTask.id })
        .expect(200);

      // Get recommendations immediately after dismiss
      const nextResponse = await request(app)
        .get('/recommendations?time=2025-09-28T15:00:00')
        .expect(200);

      // The dismissed task should not appear in immediate next recommendations
      expect(nextResponse.body.recommendations.find(t => t.id === topTask.id)).toBeUndefined();

      // But should appear in the call after that (recentlyDismissed is cleared)
      const thirdResponse = await request(app)
        .get('/recommendations?time=2025-09-28T15:00:00')
        .expect(200);

      expect(thirdResponse.body.recommendations.find(t => t.id === topTask.id)).toBeDefined();
    });
  });

  describe('Health check and admin endpoints', () => {
    test('GET / should return health check', async () => {
      const response = await request(app)
        .get('/')
        .expect(200);

      expect(response.body.status).toBe("Vita AI Smart Task Manager backend is running 🚀");
    });

    test('POST /admin/seed should seed tasks', async () => {
      const response = await request(app)
        .post('/admin/seed')
        .expect(200);

      expect(response.body.ok).toBe(true);
      expect(response.body.count).toBe(7);
    });

    test('GET /admin/state should return current state', async () => {
      const response = await request(app)
        .get('/admin/state')
        .expect(200);

      expect(response.body.tasks).toBeDefined();
      expect(response.body.metrics).toBeDefined();
    });
  });
});