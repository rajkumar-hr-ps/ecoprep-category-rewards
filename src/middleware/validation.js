function validateCategory(req, res, next) {
  const errors = [];
  const { name, eco_score } = req.body;

  if (name === undefined || name === null || typeof name !== 'string' || name.trim() === '') {
    errors.push('name is required and must be a non-empty string');
  }

  if (eco_score === undefined || eco_score === null) {
    errors.push('eco_score is required');
  } else if (typeof eco_score !== 'number' || !Number.isInteger(eco_score)) {
    errors.push('eco_score must be an integer');
  } else if (eco_score < 1 || eco_score > 5) {
    errors.push('eco_score must be between 1 and 5 inclusive');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      errors: errors
    });
  }

  next();
}

module.exports = { validateCategory };
