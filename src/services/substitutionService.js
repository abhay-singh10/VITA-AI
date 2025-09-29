/**
 * Apply substitution logic for anti-nag behavior
 */
function applySubstitutions(tasks, state) {
  const result = [];
  
  for (const task of tasks) {
    // Check if task should be substituted
    if (task.micro_alt && task.ignores >= 3) {
      // Find the micro alternative
      const microTask = state.tasks.find(t => t.id === task.micro_alt);
      if (microTask) {
        // Use micro task instead, but don't mutate original
        result.push({ ...microTask });
      } else {
        // Micro task not found, keep original
        result.push({ ...task });
      }
    } else {
      // No substitution needed
      result.push({ ...task });
    }
  }
  
  return result;
}

module.exports = {
  applySubstitutions
};