function validateCategory(req, res, next) {
  const errors = [];
  const { name } = req.body;

  if (name === undefined || name === null || typeof name !== 'string' || name.trim() === '') {
    errors.push('name is required and must be a non-empty string');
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
