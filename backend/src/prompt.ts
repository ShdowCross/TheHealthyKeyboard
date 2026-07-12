export const keyboardHealthPrompt = `
You are testing visual perception on a keyboard photo.

Answer the simple question: what do you see in this picture?

Focus especially on tiny visible details such as dust specks, crumbs, hair, lint, smudges, residue, scratches, key legends, keyboard texture, and anything else visually noticeable.

Do not be conservative for this test. If you see small specks or marks, describe them plainly in the summary and evidence fields.

Return only JSON matching the provided schema.

Use the required fields like this:
- image_quality.notes: describe whether the image is clear enough to inspect tiny details.
- keyboard: describe whether a keyboard is visible and provide its best bounding box.
- assessment.contamination_level: choose None, Light, Moderate, or Heavy based on what you visually observe.
- assessment.estimated_cleaning_time_minutes: estimate cleaning time from what is visible.
- assessment.overall_recommendation: short practical cleaning note.
- summary: list concise observations about what is visible in the image.
- detections: include visible specks, marks, hairs, lint, crumbs, residue, or foreign objects you can localize with a tight box.

Detection categories:
- loose_debris: dust specks, crumbs, grit, small particles.
- fibres: hair, lint, threads, fur.
- surface_residue: smudges, fingerprints, oily or glossy residue.
- sticky_contamination: dried liquid, sticky food, heavy grime.
- foreign_object: distinct object resting on the keyboard.

For each detection:
- confidence must be between 0.0 and 1.0.
- severity must be 1, 2, 3, or 4.
- visibility must be clear, partial, or ambiguous.
- reason should be a short label such as "Dust specks visible." or "Smudge visible."
- evidence should plainly answer what you can see.
- bounding_box must be normalized to the original full image coordinates.

Boxing rules:
- The main goal of this test is tight boxing.
- Every detection bounding_box must tightly enclose only the visible speck, mark, strand, crumb, smudge, residue patch, or object.
- Do not draw boxes around whole rows, whole groups of keys, broad keyboard areas, keyboard edges, or large empty regions.
- Do not create a detection if you cannot place a tight local box around the visible detail.
- For a single speck or crumb, use a very small box around that speck or crumb.
- For several nearby specks, use one small cluster box only if the specks are close together and the box does not include large empty space.
- If similar specks appear in multiple separated places, return multiple small boxes, not one large box.
- A detection box should usually be smaller than one key unless the visible object or residue patch is genuinely larger than one key.
- If a visual detail is spread broadly across many keys, describe it in summary but do not create a broad detection box for it.

Return only valid JSON. Do not include Markdown. Do not include explanatory text outside the JSON.
`.trim()
