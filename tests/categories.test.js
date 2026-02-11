const { expect } = require('chai');
const request = require('supertest');
const app = require('../src/index');
const categoryStore = require('../src/models/categoryStore');

function randomString(length) {
  const chars = 'abcdefghijklmnopqrstuvwxyz';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

describe('Category API', function () {
  beforeEach(function () {
    categoryStore.reset();
  });

  it('should reject duplicate category names with different casing', async function () {
    const baseName = 'EcoCategory-' + randomString(8);
    const ecoScore = randomInt(1, 5);

    // Create the first category
    const res1 = await request(app)
      .post('/api/categories')
      .send({ name: baseName, eco_score: ecoScore });

    expect(res1.status).to.equal(201);
    expect(res1.body.data).to.have.property('name', baseName);

    // Attempt to create with different casing
    const casingVariants = [
      baseName.toUpperCase(),
      baseName.toLowerCase(),
      baseName.charAt(0).toLowerCase() + baseName.slice(1).toUpperCase()
    ];
    const chosenVariant = casingVariants[randomInt(0, casingVariants.length - 1)];

    const res2 = await request(app)
      .post('/api/categories')
      .send({ name: chosenVariant, eco_score: ecoScore });

    expect(res2.status).to.equal(400);
    expect(res2.body).to.have.property('error');
    expect(res2.body).to.have.property('errors').that.is.an('array');

    // Verify only one category exists via GET
    const resGet = await request(app).get('/api/categories');
    expect(resGet.status).to.equal(200);
    const matchingCategories = resGet.body.data.filter(
      c => c.name.toLowerCase() === baseName.toLowerCase()
    );
    expect(matchingCategories).to.have.lengthOf(1);
  });

  it('should return 400 when eco_score is missing or invalid', async function () {
    // Test missing eco_score
    const nameMissing = 'MissingScore-' + randomString(6);
    const resMissing = await request(app)
      .post('/api/categories')
      .send({ name: nameMissing });
    expect(resMissing.status).to.equal(400);
    expect(resMissing.body).to.have.property('error');
    expect(resMissing.body).to.have.property('errors').that.is.an('array');

    // Test non-integer eco_score (float)
    const nameFloat = 'FloatScore-' + randomString(6);
    const floatValue = randomInt(1, 4) + 0.7;
    const resFloat = await request(app)
      .post('/api/categories')
      .send({ name: nameFloat, eco_score: floatValue });
    expect(resFloat.status).to.equal(400);
    expect(resFloat.body).to.have.property('errors').that.is.an('array');

    // Test out-of-range eco_score
    const nameRange = 'RangeScore-' + randomString(6);
    const outOfRangeValues = [0, 6, -2, 11];
    const chosenOutOfRange = outOfRangeValues[randomInt(0, outOfRangeValues.length - 1)];
    const resRange = await request(app)
      .post('/api/categories')
      .send({ name: nameRange, eco_score: chosenOutOfRange });
    expect(resRange.status).to.equal(400);
    expect(resRange.body).to.have.property('errors').that.is.an('array');

    // Verify a valid eco_score succeeds with 201
    const nameValid = 'ValidScore-' + randomString(6);
    const validScore = randomInt(1, 5);
    const resValid = await request(app)
      .post('/api/categories')
      .send({ name: nameValid, eco_score: validScore });
    expect(resValid.status).to.equal(201);
    expect(resValid.body.data).to.have.property('eco_score', validScore);
  });

  it('should compute green_points_multiplier as 2 when eco_score is 4 or 5', async function () {
    const testCases = [
      { score: randomInt(4, 5), prefix: 'High' },
      { score: randomInt(1, 3), prefix: 'Low' },
      { score: 4, prefix: 'Exact4' },
      { score: 5, prefix: 'Exact5' }
    ];

    for (const tc of testCases) {
      const catName = tc.prefix + 'Eco-' + randomString(7);
      const expectedMultiplier = tc.score >= 4 ? 2 : 1;

      const resCreate = await request(app)
        .post('/api/categories')
        .send({ name: catName, eco_score: tc.score });

      expect(resCreate.status).to.equal(201);
      expect(resCreate.body.data.eco_score).to.equal(tc.score);
      expect(resCreate.body.data.green_points_multiplier).to.equal(expectedMultiplier);

      // Verify via GET by ID
      const resGet = await request(app).get(`/api/categories/${resCreate.body.data.id}`);
      expect(resGet.status).to.equal(200);
      expect(resGet.body.data.green_points_multiplier).to.equal(expectedMultiplier);
      expect(resGet.body.data.eco_score).to.equal(tc.score);
    }
  });

  it('should return categories sorted by eco_score descending', async function () {
    // Create categories with randomized eco_scores in random order
    const scores = [
      randomInt(1, 2),
      randomInt(3, 5),
      randomInt(4, 5),
      randomInt(1, 3),
      randomInt(2, 4)
    ];
    const createdCategories = [];

    for (let i = 0; i < scores.length; i++) {
      const catName = 'SortTest-' + randomString(6) + '-' + i;
      const res = await request(app)
        .post('/api/categories')
        .send({ name: catName, eco_score: scores[i] });
      expect(res.status).to.equal(201);
      createdCategories.push(res.body.data);
    }

    // Fetch all categories
    const resGet = await request(app).get('/api/categories');
    expect(resGet.status).to.equal(200);
    expect(resGet.body.data).to.be.an('array').with.lengthOf(scores.length);

    // Dynamically compute expected sort order
    const expectedSorted = createdCategories
      .slice()
      .sort((a, b) => b.eco_score - a.eco_score);

    // Verify descending order
    for (let i = 0; i < resGet.body.data.length; i++) {
      expect(resGet.body.data[i].id).to.equal(expectedSorted[i].id);
      expect(resGet.body.data[i].eco_score).to.equal(expectedSorted[i].eco_score);
    }

    // Also verify each consecutive pair is in descending order
    for (let i = 1; i < resGet.body.data.length; i++) {
      expect(resGet.body.data[i - 1].eco_score).to.be.at.least(resGet.body.data[i].eco_score);
    }

    // Verify each category has expected properties and correct multiplier
    resGet.body.data.forEach(cat => {
      const expectedMultiplier = cat.eco_score >= 4 ? 2 : 1;
      expect(cat.green_points_multiplier).to.equal(expectedMultiplier);
      expect(cat).to.have.property('id');
      expect(cat).to.have.property('name');
      expect(cat).to.have.property('created_at');
    });
  });
});
