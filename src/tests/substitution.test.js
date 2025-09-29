const { applySubstitutions } = require('../services/substitutionService');

describe('Substitution Service', () => {
  test('should substitute task when ignores >= 3 and micro_alt exists', () => {
    const tasks = [
      { id: 'water-500', ignores: 3, micro_alt: 'water-250' },
      { id: 'steps-1k', ignores: 1, micro_alt: 'steps-300' }
    ];

    const state = {
      tasks: [
        { id: 'water-500', ignores: 3, micro_alt: 'water-250' },
        { id: 'water-250', ignores: 0, micro_alt: null },
        { id: 'steps-1k', ignores: 1, micro_alt: 'steps-300' },
        { id: 'steps-300', ignores: 0, micro_alt: null }
      ]
    };

    const result = applySubstitutions(tasks, state);

    expect(result).toHaveLength(2);
    expect(result[0].id).toBe('water-250'); // Substituted
    expect(result[1].id).toBe('steps-1k');  // Not substituted (ignores < 3)
  });

  test('should keep original task if micro_alt not found', () => {
    const tasks = [
      { id: 'water-500', ignores: 3, micro_alt: 'non-existent' }
    ];

    const state = {
      tasks: [
        { id: 'water-500', ignores: 3, micro_alt: 'non-existent' }
      ]
    };

    const result = applySubstitutions(tasks, state);

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('water-500'); // Original kept
  });

  test('should not substitute if ignores < 3', () => {
    const tasks = [
      { id: 'water-500', ignores: 2, micro_alt: 'water-250' }
    ];

    const state = {
      tasks: [
        { id: 'water-500', ignores: 2, micro_alt: 'water-250' },
        { id: 'water-250', ignores: 0, micro_alt: null }
      ]
    };

    const result = applySubstitutions(tasks, state);

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('water-500'); // Not substituted
  });

  test('should not substitute if no micro_alt', () => {
    const tasks = [
      { id: 'screen-break-10', ignores: 5, micro_alt: null }
    ];

    const state = {
      tasks: [
        { id: 'screen-break-10', ignores: 5, micro_alt: null }
      ]
    };

    const result = applySubstitutions(tasks, state);

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('screen-break-10'); // Not substituted
  });
});