# Green Plate — Eco-Impact Category API

## Task

Fix the bugs in an existing REST API for managing eco-impact meal categories so that all four test cases pass. The application must correctly enforce validation rules, compute gamification multipliers, and handle data integrity across endpoints.

## Context

Green Plate is a sustainable meal prep startup that tags meals by eco-impact tiers such as "zero-waste", "low-carbon", and "plant-forward". Users earn **green points** when ordering from higher-tier categories, and a gamification leaderboard tracks weekly streaks.

The category management API has been built but contains several bugs affecting core functionality. Category names should be unique regardless of casing, eco-scores must be validated, the bonus green points multiplier must be computed correctly, and categories should be retrievable in the proper order. Your job is to find and fix these bugs so the API works as specified.

## Functionality Requirements

1. **Case-Insensitive Duplicate Detection** — When creating a category via `POST /api/categories`, the API must reject duplicate category names regardless of casing. For example, if "Zero-Waste" already exists, attempting to create "zero-waste" or "ZERO-WASTE" must return a `400` error. The original casing of the first entry is preserved.

2. **Eco-Score Validation** — The `eco_score` field is required and must be an integer between 1 and 5 (inclusive). Requests missing `eco_score` or providing values outside this range (including non-integers like `3.5`) must be rejected with a `400` error and a meaningful error message.

3. **Green Points Multiplier Calculation** — Each category has a computed `green_points_multiplier` field. Categories with an `eco_score` of 4 or 5 should have a multiplier of `2`, while categories with an `eco_score` of 1, 2, or 3 should have a multiplier of `1`. This multiplier must be correctly included in all responses that return category data.

4. **Category Listing Sorted by Eco-Score** — `GET /api/categories` must return all categories sorted by `eco_score` in descending order (highest eco-score first). Each category in the response must include all computed fields.

## Data Model

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | auto-generated | Unique identifier assigned on creation |
| `name` | string | yes | Eco-impact tier name (case-insensitive uniqueness) |
| `eco_score` | integer | yes | Sustainability impact, 1–5 inclusive |
| `description` | string | no | Optional description (defaults to `""`) |
| `green_points_multiplier` | number | auto-computed | `2` if eco_score ≥ 4, otherwise `1` |
| `created_at` | string | auto-generated | ISO 8601 creation timestamp |

## API Endpoints

- `POST /api/categories` — Create a new category
- `GET /api/categories` — List all categories (sorted by eco_score descending)
- `GET /api/categories/:id` — Retrieve a single category by ID
- `DELETE /api/categories/:id` — Remove a category by ID

## Examples

```
POST /api/categories
Body: { "name": "zero-waste", "eco_score": 5, "description": "Meals producing no landfill waste" }

Response (201):
{
  "data": {
    "id": "1",
    "name": "zero-waste",
    "eco_score": 5,
    "description": "Meals producing no landfill waste",
    "green_points_multiplier": 2,
    "created_at": "2024-01-15T10:30:00.000Z"
  }
}
```

```
POST /api/categories
Body: { "name": "Zero-Waste", "eco_score": 3 }

Response (400):
{
  "error": "Duplicate category name"
}
```

```
POST /api/categories
Body: { "name": "low-carbon" }

Response (400):
{
  "error": "Validation failed",
  "errors": ["eco_score is required and must be an integer between 1 and 5"]
}
```

```
GET /api/categories

Response (200):
{
  "data": [
    { "id": "2", "name": "plant-forward", "eco_score": 4, "green_points_multiplier": 2, ... },
    { "id": "1", "name": "low-carbon", "eco_score": 2, "green_points_multiplier": 1, ... }
  ]
}
```

```
GET /api/categories/999

Response (404):
{
  "error": "Resource not found"
}
```

```
DELETE /api/categories/1

Response (200):
{
  "message": "Deleted successfully"
}
```

## Setup

```
npm install && npm test
```

## Notes

- Handle all edge cases covered in `tests/categories.test.js`
- All data is stored in-memory; no database is required
- The application uses Express.js with CommonJS modules
- Focus on logical correctness — examine how data flows through each layer
