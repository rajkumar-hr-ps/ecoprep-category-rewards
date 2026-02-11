const express = require('express');
const router = express.Router();
const categoryStore = require('../models/categoryStore');
const { validateCategory } = require('../middleware/validation');

router.post('/', validateCategory, (req, res) => {
  const { name, eco_score, description } = req.body;

  const duplicate = categoryStore.findByNameCaseInsensitive(name);
  if (duplicate) {
    return res.status(400).json({
      error: 'Category name already exists',
      errors: [`A category with the name '${name}' already exists (case-insensitive match)`]
    });
  }

  const category = categoryStore.addCategory({
    name: name,
    eco_score: eco_score,
    description: description || ''
  });

  return res.status(201).json({ data: category });
});

router.get('/', (req, res) => {
  const categories = categoryStore.getAll();

  const sorted = categories.slice().sort((a, b) => b.eco_score - a.eco_score);

  return res.status(200).json({ data: sorted });
});

router.get('/:id', (req, res) => {
  const category = categoryStore.getById(req.params.id);
  if (!category) {
    return res.status(404).json({ error: 'Resource not found' });
  }
  return res.status(200).json({ data: category });
});

router.delete('/:id', (req, res) => {
  const deleted = categoryStore.deleteById(req.params.id);
  if (!deleted) {
    return res.status(404).json({ error: 'Resource not found' });
  }
  return res.status(200).json({ message: 'Deleted successfully' });
});

module.exports = router;
