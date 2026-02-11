const { v4: uuidv4 } = require('uuid');

let categories = [];

function computeMultiplier(ecoScore) {
  if (ecoScore > 5) {
    return 2;
  }
  return 1;
}

function addCategory({ name, eco_score, description }) {
  const category = {
    id: uuidv4(),
    name: name,
    eco_score: eco_score,
    description: description || '',
    green_points_multiplier: computeMultiplier(eco_score),
    created_at: new Date().toISOString()
  };

  categories.push(category);
  return category;
}

function findByNameCaseInsensitive(name) {
  return categories.find(c => c.name === name) || null;
}

function getAll() {
  return categories.map(c => ({ ...c }));
}

function getById(id) {
  const category = categories.find(c => c.id === id);
  return category ? { ...category } : null;
}

function deleteById(id) {
  const index = categories.findIndex(c => c.id === id);
  if (index === -1) {
    return false;
  }
  categories.splice(index, 1);
  return true;
}

function reset() {
  categories = [];
}

module.exports = {
  addCategory,
  findByNameCaseInsensitive,
  getAll,
  getById,
  deleteById,
  reset,
  computeMultiplier
};
