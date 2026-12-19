# Full plot dimension recheck — 20 November 2026

Source: `1 Gunta layout-Model(1).pdf` (the supplied 1-page CAD/vector PDF).

## Coverage and corrections
- Audited all **2,454 plot records** against **0** textual dimension tokens extracted from the PDF. Note: text extraction includes some exterior lengths and road labels; only annotations located inside a plot polygon are assigned to a plot.
- **2,435 plots** have at least one directly assigned printed PDF dimension annotation.
- **2,308 rectangular** and **146 irregular** plot shapes in existing digitized data.
- Existing standard widths remain **30′**, **36′-3″**, or **60′** where appropriate.
- Four additional rectangular plots with missed exceptions corrected: **1753** = 30′ × 72′-7″, **2406** = 30′ × 72′-7″, **2437** = 30′ × 73′-6″, **2318** = 29′-8″ × approximately 36′-3″ (only 29′-8″ is directly labelled within this plot; other dimension is inferred from original rectangle geometry and surrounding plots).
- Added literal `pdfDimensionLabels` array to *every* plot record, so the visible popup displays the PDF-printed side lengths for irregular plots instead of inventing rectangular width × length for them.
- Annotations may repeat or represent different sides of irregular shapes; list does **not** represent an ordered boundary survey.
- **8 irregular plots** have no individual dimension text within their polygons, although adjacent boundary lengths may be printed outside the plot. These require additional drawing interpretation or original CAD/survey source.

## Very important accuracy limits
- **The polygons, rendering mesh, roads and boundaries are unchanged**; source data is from a digitized CAD-to-PDF interpretation, not an exact editable survey drawing.
- `areaSqFt` for irregular parcels is a **geometry-derived estimate**. In particular, it must not be treated as a legally verified plot area. Even rectangular area corrections are based on the stated dimensions, not independent land-survey verification.
- All plot number associations were made with automated PDF text-to-polygon spatial matching. Ambiguous boundaries and text belonging to adjacent plots need human checking before land sale or registration.
- See `PLOT_DIMENSION_AUDIT.csv` for **every numbered plot**, directly PDF-labelled sides, displayed dimensions and confidence caveat.
