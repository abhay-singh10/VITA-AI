const { 
  urgencyContribution, 
  inverseEffort, 
  timeOfDayFactor, 
  scoreTask 
} = require('../services/scoringService');

describe('Scoring Service', () => {
  describe('inverseEffort', () => {
    test('should calculate inverse effort correctly', () => {
      expect(inverseEffort(3)).toBeCloseTo(1 / Math.log2(5), 4);
      expect(inverseEffort(5)).toBeCloseTo(1 / Math.log2(7), 4);
      expect(inverseEffort(10)).toBeCloseTo(1 / Math.log2(12), 4);
      expect(inverseEffort(15)).toBeCloseTo(1 / Math.log2(17), 4);
    });
  });

  describe('urgencyContribution', () => {
    test('should calculate hydration urgency correctly', () => {
      const task = { category: 'hydration' };
      
      expect(urgencyContribution(task, { water_ml: 0 })).toBe(1);
      expect(urgencyContribution(task, { water_ml: 1000 })).toBe(0.5);
      expect(urgencyContribution(task, { water_ml: 2000 })).toBe(0);
      expect(urgencyContribution(task, { water_ml: 2500 })).toBe(0);
    });

    test('should calculate steps urgency correctly', () => {
      const task = { category: 'movement' };
      
      expect(urgencyContribution(task, { steps: 0 })).toBe(1);
      expect(urgencyContribution(task, { steps: 4000 })).toBe(0.5);
      expect(urgencyContribution(task, { steps: 8000 })).toBe(0);
      expect(urgencyContribution(task, { steps: 10000 })).toBe(0);
    });

    test('should calculate sleep urgency correctly', () => {
      const task = { category: 'sleep' };
      
      expect(urgencyContribution(task, { sleep_hours: 0 })).toBe(1);
      expect(urgencyContribution(task, { sleep_hours: 3.5 })).toBe(0.5);
      expect(urgencyContribution(task, { sleep_hours: 7 })).toBe(0);
      expect(urgencyContribution(task, { sleep_hours: 8 })).toBe(0);
    });

    test('should calculate screen urgency correctly', () => {
      const task = { category: 'screen' };
      
      expect(urgencyContribution(task, { screen_time_min: 0 })).toBe(0);
      expect(urgencyContribution(task, { screen_time_min: 60 })).toBe(0.5);
      expect(urgencyContribution(task, { screen_time_min: 120 })).toBe(1);
      expect(urgencyContribution(task, { screen_time_min: 150 })).toBe(1);
    });

    test('should calculate mood urgency correctly', () => {
      const task = { category: 'mood' };
      
      expect(urgencyContribution(task, { mood_1to5: 1 })).toBe(1);
      expect(urgencyContribution(task, { mood_1to5: 2 })).toBe(1);
      expect(urgencyContribution(task, { mood_1to5: 3 })).toBe(0.3);
      expect(urgencyContribution(task, { mood_1to5: 5 })).toBe(0.3);
    });
  });

  describe('timeOfDayFactor', () => {
    test('should return 1 when task has no time gate', () => {
      const task = {};
      expect(timeOfDayFactor(task, 'morning')).toBe(1);
    });

    test('should return 1 when task time gate matches current window', () => {
      const task = { time_gate: 'evening' };
      expect(timeOfDayFactor(task, 'evening')).toBe(1);
    });

    test('should return 0.2 when task time gate does not match', () => {
      const task = { time_gate: 'evening' };
      expect(timeOfDayFactor(task, 'morning')).toBe(0.2);
    });

    test('should return 1 when relaxing time gating', () => {
      const task = { time_gate: 'evening' };
      expect(timeOfDayFactor(task, 'morning', true)).toBe(1);
    });
  });

  describe('scoreTask', () => {
    test('should calculate score and round to 4 decimal places', () => {
      const task = {
        id: 'test',
        category: 'hydration',
        impact_weight: 4,
        effort_min: 5,
        ignores: 0
      };
      
      const metrics = { water_ml: 900 };
      const result = scoreTask(task, metrics, 'day');
      
      expect(typeof result.score).toBe('number');
      expect(result.score.toString().split('.')[1]?.length || 0).toBeLessThanOrEqual(4);
      expect(result.rationale).toContain('urgency');
      expect(result.rationale).toContain('impact');
      expect(result.rationale).toContain('score');
    });
  });
});