# Club and school identities

Canonical scope: 98 overseas clubs (30/30/12/6/20 across the five internal league keys) and 83 schools (58 high schools, 25 universities). `catalog.json` follows the existing game lists without changing the engine or save schema.

- `redesign/`: individual transparent PNG originals. Twelve approved school originals use `hs-single-*`; other schools use their catalog index `SCH-*`. Club filenames use internal league/id keys.
- `generation-plan.json`: prompts for the final 127-asset continuation; `school-traditional-12.json`: approved initial school references/prompts.
- `manifest.json`: generated source mapping, alpha bounds, dimensions and sampled team palettes.
- `SCHOOL_REFERENCES.md`: per-school reference mapping, limits of the comparison and saved-name compatibility notes.
- `reserve-next/`: eight future-club original identity sheets; deliberately excluded from the game bundle.

Art was generated using the built-in image-generation tool. The owner requested classic professional baseball typography, varied silhouettes and close traditional-school references. No single procedural badge template is used for the final collection. Superseded procedural drafts and rejected images were moved to uncommitted `artifacts/rejected-v24/`.

Run `node tools/gen-badges-v24.cjs` to trim transparent margins and export 64/128px WebP data URLs into `00t_badges_ov_data.js` and `00u_badges_school_data.js`. The script rejects missing/opaque sources and data exceeding 1.5 MB. Large crests are not embedded. Team palettes are sampled from each actual logo, excluding near-white background; school photograph uniform colors retain the separate existing kit table.

Review: `node tools/preview-logo-catalog-v24.cjs`, `node tools/preview-logo-catalog-v24.cjs --photos`, `node tools/preview-reserve-v24.cjs`. Outputs stay under `artifacts/` and are not committed. The reference comparison tool additionally needs the publicly sourced chart at `artifacts/school-ref-tournament.jpg`; its URL is recorded in the twelve-school manifest.

UI helpers are display-only. Club/school lookup failures return an empty badge; overseas portrait kit changes keep the same face slot; retired/unknown affiliations keep their existing portrait address. No engine randomness is added.
