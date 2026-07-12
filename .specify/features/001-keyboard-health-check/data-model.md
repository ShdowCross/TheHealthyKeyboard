# Data Model: Keyboard Health Check

## ContaminationCategory

Allowed values:

- `loose_debris`
- `fibres`
- `surface_residue`
- `sticky_contamination`

Category weights:

| Category | Weight | Default Cleaning Method |
|----------|--------|-------------------------|
| `loose_debris` | 1 | Compressed air or soft brush |
| `fibres` | 2 | Brush or tweezers |
| `surface_residue` | 3 | Microfiber cloth |
| `sticky_contamination` | 4 | Careful cleaning with a lightly dampened alcohol wipe |

## BoundingBox

Normalized coordinates relative to the original image.

| Field | Type | Rules |
|-------|------|-------|
| `x` | number | `0.0 <= x <= 1.0` |
| `y` | number | `0.0 <= y <= 1.0` |
| `width` | number | `0.0 < width <= 1.0` |
| `height` | number | `0.0 < height <= 1.0` |

Validation:

- `x + width <= 1.0`
- `y + height <= 1.0`

## ImageQuality

| Field | Type | Rules |
|-------|------|-------|
| `usable` | boolean | false when focus, lighting, glare, visibility, obstruction, angle, or coverage prevents reliable analysis |
| `flash_detected` | boolean | estimated by AI |
| `notes` | string | human-readable reason or quality summary |

## KeyboardDetection

| Field | Type | Rules |
|-------|------|-------|
| `detected` | boolean | false if keyboard cannot be confidently identified |
| `confidence` | number | `0.0 <= confidence <= 1.0` |
| `orientation` | `landscape` or `portrait` | estimated by AI |
| `coverage_percent` | number | `0 <= coverage_percent <= 100` |
| `bounding_box` | BoundingBox | tightly surrounds visible keyboard |

If `detected` is false, detections must be empty.

## Detection

One distinct contaminated region within the keyboard boundary.

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | unique in response, e.g. `det_001` |
| `category` | ContaminationCategory | exactly one category |
| `confidence` | number | `0.0 <= confidence <= 1.0` |
| `severity` | 1, 2, 3, or 4 | integer severity |
| `cleaning_method` | string | cleaning action for this detection |
| `description` | string | frontend-friendly explanation of the visible contamination |
| `bounding_box` | BoundingBox | tightly surrounds contaminated region and remains inside keyboard boundary |

Rules:

- Do not include uncertain visual patterns, reflections, legends, scratches, shadows, or glare.
- Prefer fewer high-confidence detections over speculative detections.
- Large contamination areas should be split into coherent local regions unless genuinely continuous.

## AnalysisResponse

| Field | Type | Rules |
|-------|------|-------|
| `image_quality` | ImageQuality | required |
| `keyboard` | KeyboardDetection | required |
| `summary` | string[] | short visible contamination summary |
| `detections` | Detection[] | empty when none found, image unusable, or keyboard not detected |

## HealthScore

Frontend-derived only.

```ts
const contaminationPoints = detections.reduce(
  (total, detection) =>
    total + categoryWeights[detection.category] * detection.severity,
  0,
)

const healthScore = Math.max(0, 100 - contaminationPoints * 2)
```

Labels:

- `Excellent`: 90-100
- `Good`: 75-89
- `Needs Cleaning`: 50-74
- `Poor`: 25-49
- `Critical`: 0-24
