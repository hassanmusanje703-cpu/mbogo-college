
- Analytics calculations live in src/lib/analytics.ts (pure, tested); missing marks are never zero, O/A Level never combined, dense ranking on complete records only. Why: results must be trustworthy and match the DB's position logic.
- Portal pages wrap content in src/components/PortalShell (side menu + top bar). Why: one consistent layout.
