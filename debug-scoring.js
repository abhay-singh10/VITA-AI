const { scoreTask, urgencyContribution, inverseEffort, timeOfDayFactor } = require('./src/services/scoringService');

// Test data from Scenario A
const metrics = {
  water_ml: 900,
  steps: 4000,
  sleep_hours: 6,
  screen_time_min: 150,
  mood_1to5: 2
};

const screenBreakTask = {
  id: "screen-break-10",
  title: "Take a 10-min screen break",
  category: "screen",
  impact_weight: 4,
  effort_min: 10,
  ignores: 0,
  completedToday: false
};

console.log('=== Debugging screen-break-10 Score ===\n');

// Manual calculation
console.log('1. Urgency Calculation:');
const urgency = urgencyContribution(screenBreakTask, metrics);
console.log(`   screen_time_min: ${metrics.screen_time_min}`);
console.log(`   Formula: min(1, 150/120) = min(1, 1.25) = 1.0`);
console.log(`   Result: ${urgency}`);

console.log('\n2. Impact Calculation:');
const impactNormalized = screenBreakTask.impact_weight / 5;
console.log(`   impact_weight: ${screenBreakTask.impact_weight}`);
console.log(`   Formula: 4/5 = 0.8`);
console.log(`   Result: ${impactNormalized}`);

console.log('\n3. Effort Calculation:');
const effort = inverseEffort(screenBreakTask.effort_min);
console.log(`   effort_min: ${screenBreakTask.effort_min}`);
console.log(`   Formula: 1/log2(10+2) = 1/log2(12) = 1/3.5849`);
console.log(`   Expected: ~0.2789`);
console.log(`   Result: ${effort}`);

console.log('\n4. Time Factor:');
const timeFactor = timeOfDayFactor(screenBreakTask, 'day');
console.log(`   time_gate: ${screenBreakTask.time_gate || 'none'}`);
console.log(`   nowWindow: day`);
console.log(`   Result: ${timeFactor} (should be 1 for no time gate)`);

console.log('\n5. Penalty:');
const penalty = screenBreakTask.ignores || 0;
console.log(`   ignores: ${penalty}`);

// Constants
const W_URGENCY = 1.0;
const W_IMPACT = 0.6;
const W_EFFORT = 0.3;
const W_TOD = 0.3;
const W_PENALTY = 0.4;

console.log('\n=== Score Calculation ===');
console.log(`W_URGENCY * urgency = ${W_URGENCY} * ${urgency} = ${W_URGENCY * urgency}`);
console.log(`W_IMPACT * impact = ${W_IMPACT} * ${impactNormalized} = ${W_IMPACT * impactNormalized}`);
console.log(`W_EFFORT * effort = ${W_EFFORT} * ${effort} = ${W_EFFORT * effort}`);
console.log(`W_TOD * timeFactor = ${W_TOD} * ${timeFactor} = ${W_TOD * timeFactor}`);
console.log(`W_PENALTY * penalty = ${W_PENALTY} * ${penalty} = ${W_PENALTY * penalty}`);

const manualScore = 
  W_URGENCY * urgency +
  W_IMPACT * impactNormalized +
  W_EFFORT * effort +
  W_TOD * timeFactor -
  W_PENALTY * penalty;

console.log(`\nManual Total: ${manualScore}`);
console.log(`Manual Rounded: ${Number(manualScore.toFixed(4))}`);

// Test the actual function
console.log('\n=== Function Test ===');
const result = scoreTask(screenBreakTask, metrics, 'day');
console.log(`Function Score: ${result.score}`);
console.log(`Expected Score: 1.8918`);
console.log(`Difference: ${Math.abs(result.score - 1.8918)}`);
console.log(`\nRationale: ${result.rationale}`);

console.log('\n=== Analysis ===');
if (Math.abs(result.score - 1.8918) > 0.01) {
  console.log('❌ Score mismatch detected!');
  console.log('Possible issues:');
  console.log('1. Wrong formula weights');
  console.log('2. Incorrect reference scores in test');
  console.log('3. Different calculation method expected');
  
  // Check what weights would give us 1.8918
  console.log('\n🔍 Reverse Engineering:');
  console.log('If we need 1.8918 and we have:');
  console.log(`urgency=${urgency}, impact=${impactNormalized}, effort=${effort}, timeFactor=${timeFactor}`);
  
  // Try different weight combinations
  const targetScore = 1.8918;
  const possibleWeights = [
    [1.0, 0.6, 0.3, 0.3, 0.4], // Double all weights
    [0.8, 0.5, 0.25, 0.25, 0.3], // Increase slightly
    [0.7, 0.4, 0.2, 0.2, 0.25] // Different proportions
  ];
  
  possibleWeights.forEach((weights, i) => {
    const [wu, wi, we, wt, wp] = weights;
    const testScore = wu * urgency + wi * impactNormalized + we * effort + wt * timeFactor - wp * penalty;
    console.log(`Option ${i+1}: [${weights.join(', ')}] = ${testScore.toFixed(4)}`);
  });
  
} else {
  console.log('✅ Score matches expected value!');
}