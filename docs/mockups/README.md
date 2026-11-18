# Mockups

Three design directions for the dashboard and the pipeline, following `docs/spec.md` and the `brand` skill. Static HTML with the same sample data (`shared/data.js`), screenshots at 1440 × 900 beside each file. Fonts load from Google Fonts here; the real app bundles them.

| Direction | Navigation | Dashboard | Pipeline |
|---|---|---|---|
| **A, Ledger** (closest to the spec) | White sidebar with labels | Four tiles, line chart beside the stage bars, deals-won bars beside follow-ups, activity in two columns | Board totals bar, tinted columns, a card shown mid-drag into Negotiation |
| **B, Horizon** | Top bar with tabs | Large revenue panel with the year total, pipeline as one segmented bar with stage figures, follow-ups in two columns, activity as cards | Filter chips (Late, Closing this month), column headers as panels with a share bar, contact initials and probability on cards, toast after a move |
| **C, Cockpit** | Icon rail | Four figures in one panel with small visuals (sparkline, stage strip, meter, ring), funnel with centred bars, follow-ups and activity in a column on the right | White column panels, value first on each card, late cards tinted, the add-deal form open in Qualified with a field error |

**Chosen (2026-11-18):** dashboard B (`b-dashboard.html`), and `final-pipeline.html` for the pipeline: layout B with the card content of C (value first, organization · contact, tinted late cards).

Chart colours are the deeper steps from `docs/spec.md` (Dashboard design), so they read on white.
