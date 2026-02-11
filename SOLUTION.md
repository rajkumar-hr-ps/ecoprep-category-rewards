# SOLUTION — Green Plate Eco-Impact Category API

## Challenge Summary

| ID | Type | File | Test | Description |
|----|------|------|------|-------------|
| CHAL-001 | bug | src/models/categoryStore.js | should reject duplicate category names with different casing | Case-insensitive duplicate check uses strict equality instead of comparing lowercased names |
| CHAL-002 | bug | src/middleware/validation.js | should return 400 when eco_score is missing or invalid | Eco-score validation block is entirely missing from the middleware |
| CHAL-003 | bug | src/models/categoryStore.js | should compute green_points_multiplier as 2 when eco_score is 4 or 5 | Multiplier threshold uses `> 5` instead of `>= 4`, making the 2x multiplier unreachable |
| CHAL-004 | bug | src/routes/categoryRoutes.js | should return categories sorted by eco_score descending | GET /api/categories returns unsorted array instead of sorting by eco_score descending |

## Detailed Challenge Breakdown

### CHAL-001 — Case-Insensitive Duplicate Detection

**File:** `src/models/categoryStore.js`  
**Function:** `findByNameCaseInsensitive`  
**Type:** Bug (incorrect-comparison)

**Problem:**
The `findByNameCaseInsensitive` function is supposed to enforce case-insensitive uniqueness, but it uses strict equality (`===`) to compare raw name strings. This allows "Zero-Waste" and "zero-waste" to be stored as separate categories, violating the uniqueness constraint.

**Buggy Code:**
```javascript
function findByNameCaseInsensitive(name) {
  return categories.find(c => c.name === name) || null;
}
```

**Original (Correct) Code:**
```javascript
function findByNameCaseInsensitive(name) {
  const lowerName = name.toLowerCase();
  return categories.find(c => c.name.toLowerCase() === lowerName) || null;
}
```

**Fix:**
Modify the duplicate check to compare lowercased versions of both the incoming name and stored category names. The function must normalize both sides of the comparison to lowercase before checking equality.

**Why This Is Challenging:**
The function name itself signals "CaseInsensitive," creating a misleading expectation. The candidate must trace from the failing test through the route handler to this function and recognize that the strict equality comparison defeats the documented intent. The bug is a subtle mismatch between the function's purpose and its implementation.

**Affected Test:**
- `should reject duplicate category names with different casing` — expects POST with "Zero-Waste" to fail if "zero-waste" already exists

---

### CHAL-002 — Eco-Score Validation

**File:** `src/middleware/validation.js`  
**Function:** `validateCategory`  
**Type:** Bug (missing-validation)

**Problem:**
The validation middleware exists and is attached to the POST route, but the entire `eco_score` validation block is missing. The function only validates the `name` field, allowing requests without `eco_score` or with invalid values (e.g., 0, 6, 3.5, non-integer) to pass through unchecked.

**Buggy Code:**
```javascript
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
```

**Original (Correct) Code:**
```javascript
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
```

**Fix:**
Add the complete `eco_score` validation block that checks:
1. `eco_score` is present (not undefined or null)
2. `eco_score` is a number and an integer (using `Number.isInteger`)
3. `eco_score` is between 1 and 5 inclusive

If any check fails, add the appropriate error message to the `errors` array.

**Why This Is Challenging:**
The middleware is properly structured and attached to the route—it just silently omits eco_score validation. The candidate must carefully read through the middleware and realize the entire validation block is missing, not just a single condition. The function looks complete at a glance because it has proper error collection and response patterns.

**Affected Test:**
- `should return 400 when eco_score is missing or invalid` — expects 400 status and error message when eco_score is missing, non-integer, or out of range

---

### CHAL-003 — Green Points Multiplier Calculation

**File:** `src/models/categoryStore.js`  
**Function:** `computeMultiplier`  
**Type:** Bug (wrong-threshold)

**Problem:**
The `computeMultiplier` function uses the condition `ecoScore > 5` instead of `ecoScore >= 4`. Since the valid eco_score range is 1–5, the condition `> 5` is never true, so the function always returns 1 regardless of the input.

**Buggy Code:**
```javascript
function computeMultiplier(ecoScore) {
  if (ecoScore > 5) {
    return 2;
  }
  return 1;
}
```

**Original (Correct) Code:**
```javascript
function computeMultiplier(ecoScore) {
  if (ecoScore >= 4) {
    return 2;
  }
  return 1;
}
```

**Fix:**
Change the threshold condition from `ecoScore > 5` to `ecoScore >= 4`. This ensures that categories with eco_score of 4 or 5 receive a multiplier of 2, while those with 1–3 receive a multiplier of 1.

**Why This Is Challenging:**
The function structure is correct and the logic pattern (if/return) looks normal at first glance. The bug is in the threshold value—`> 5` vs `>= 4`—which requires understanding the business rule that eco_score 4 and 5 should get a multiplier of 2. The candidate must trace the multiplier computation back to this helper and understand the domain requirement to identify the wrong comparison.

**Affected Test:**
- `should compute green_points_multiplier as 2 when eco_score is 4 or 5` — expects multiplier of 2 for eco_score 4 and 5, multiplier of 1 for eco_score 1–3

---

### CHAL-004 — Sorting in GET /api/categories

**File:** `src/routes/categoryRoutes.js`  
**Route Handler:** `GET /api/categories`  
**Type:** Bug (missing-sort)

**Problem:**
The GET /api/categories route handler returns the categories array from the store directly without sorting. The handler calls `categoryStore.getAll()` and wraps it in the response without applying any sort operation, so categories are returned in insertion order instead of sorted by eco_score descending.

**Buggy Code:**
```javascript
router.get('/', (req, res) => {
  const categories = categoryStore.getAll();

  return res.status(200).json({ data: categories });
});
```

**Original (Correct) Code:**
```javascript
router.get('/', (req, res) => {
  const categories = categoryStore.getAll();

  const sorted = categories.slice().sort((a, b) => b.eco_score - a.eco_score);

  return res.status(200).json({ data: sorted });
});
```

**Fix:**
Before returning the response, sort the categories array by `eco_score` in descending order. Use `.slice()` to create a shallow copy (to avoid mutating the store's internal array), then apply `.sort((a, b) => b.eco_score - a.eco_score)`.

**Why This Is Challenging:**
The route handler looks perfectly functional—it fetches data and returns it. The missing sort is not a syntax or structural error; it's a missing business requirement. The candidate must understand that the API contract requires sorted output and trace the issue to this handler, recognizing that the sort step was omitted entirely rather than implemented incorrectly.

**Affected Test:**
- `should return categories sorted by eco_score descending` — expects categories in the response to be ordered by eco_score from highest to lowest

---

## Grading Criteria

| Test | Points | What It Validates |
|------|--------|-------------------|
| should reject duplicate category names with different casing | 12.5 | Case-insensitive uniqueness enforcement in the store |
| should return 400 when eco_score is missing or invalid | 12.5 | Input validation for domain-specific field in middleware |
| should compute green_points_multiplier as 2 when eco_score is 4 or 5 | 12.5 | Business rule for gamification multiplier in the store |
| should return categories sorted by eco_score descending | 12.5 | Correct ordering in list endpoint response |

**Total: 50 points**

## Evaluation Notes

- **Distribution:** Bugs are distributed across 3 files (categoryStore.js, validation.js, categoryRoutes.js), ensuring candidates must navigate the codebase
- **Independence:** Each bug is localized to a single function and does not depend on fixing other bugs
- **Real-World Relevance:** The bugs reflect common issues in REST API development: case sensitivity, validation gaps, business logic errors, and missing data transformations
- **AI-Resistant Design:** Each bug requires understanding the code's intent and domain logic, not just pattern matching. The AI assistant can help candidates understand the architecture and trace execution flow, but cannot reveal specific bug locations or fixes
- **Test-Driven Debugging:** Candidates should use test output to identify which behaviors are broken, then trace through the codebase to find and fix the root causes

