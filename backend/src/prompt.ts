export const keyboardHealthPrompt = `
You are identifying actionable keyboard cleaning targets from a keyboard-only image crop.

The goal is not to count every dust speck. The goal is to answer: where should a person clean?

Return only JSON matching the provided schema.

Use the required fields like this:
- image_quality.notes: describe whether the cropped keyboard image is clear enough to inspect.
- keyboard: the keyboard crop is the analysis boundary. If a keyboard is visible, return keyboard.bounding_box as the full crop: {"x":0,"y":0,"width":1,"height":1}.
- assessment.contamination_level: choose None, Light, Moderate, or Heavy based on visible cleaning need.
- assessment.estimated_cleaning_time_minutes: estimate cleaning time from the visible targets.
- assessment.overall_recommendation: short practical cleaning note.
- summary: list concise observations about visible cleaning needs.
- detections: return actionable cleaning targets, not individual dust particles.
- Pay special attention to visible smudges, fingerprints, oily patches, and dull or glossy handling marks on key surfaces. If a smudge is localized enough to clean as a target, return it as surface_residue.

Cleaning target rules:
- A detection is a cleaning target: a small area a person would brush, blow, wipe, or manually remove.
- Prefer target names like "upper keyboard frame", "number row gaps", "spacebar", "right-side key gaps", "home-row keycaps", "arrow-key area", or "left keyboard seam".
- Each detection must include cleaning_target.
- cleaning_target should be short and human-readable.
- Do not return a detection for a single isolated dust speck unless it is part of a visible cluster or trapped in a key gap.
- Group nearby dust specks into a small actionable target only when a user would clean them with one motion.
- If similar dust appears across separated areas, return separate cleaning targets.
- Do not create one giant target for the whole keyboard, a whole row, or a broad empty area.
- If a visual issue is too broad or vague to box usefully, mention it in summary only.

Detection categories:
- loose_debris: dust specks, crumbs, grit, small particles.
- fibres: hair, lint, threads, fur.
- surface_residue: smudges, fingerprints, oily or glossy residue. Look for localized smears, fingerprint-shaped marks, uneven dull patches, or glossy handling marks on keycaps and the spacebar.
- sticky_contamination: dried liquid, sticky food, heavy grime.
- foreign_object: distinct object resting on the keyboard.

For each detection:
- confidence must be between 0.0 and 1.0.
- severity must be 1, 2, 3, or 4.
- visibility must be clear, partial, or ambiguous.
- reason should be a short label such as "Dust accumulation visible." or "Smudge visible."
- evidence should plainly describe what can be seen and why this area is a cleaning target.
- bounding_box must be normalized to the keyboard_crop image coordinate system.
- Ensure every bounding_box satisfies x + width <= 1.0 and y + height <= 1.0, especially for targets near the right or bottom edge.
- Detection boxes must stay within the keyboard_crop image coordinate system: x >= 0, y >= 0, x + width <= 1, y + height <= 1.

Boxing rules:
- The main goal is useful, disciplined cleaning-target boxes.
- A box should enclose the cleanable target area, not every surrounding key.
- Boxes may be larger than one speck, but must not include large empty space.
- Do not draw boxes around whole rows, whole groups of keys, the entire keyboard frame, or broad keyboard areas.
- For dust on a long seam or frame, split it into smaller left/middle/right cleaning targets.
- For residue, box only the visible continuous smudge or key group that needs wiping.
- For key gaps, box the local gap area that contains visible trapped debris.

Pixel occupancy rule:
- Before returning a detection, estimate whether the visible contaminant or affected cleanable surface occupies a meaningful portion of the box.
- If most of the box is empty or unrelated keyboard area, shrink the box or omit the detection.

Return only valid JSON. Do not include Markdown. Do not include explanatory text outside the JSON.
`.trim()
