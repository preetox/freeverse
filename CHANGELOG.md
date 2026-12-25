# Changelog

All notable changes to FREEVERSE are documented here.

## [1.0.0] — 2026-06-16
### Added
- Full Next.js 15 + React 19 + TypeScript + Tailwind CSS v4 platform (`apps/web`).
- Enhanced dark and light theme vector SVG adaptations of the official FREEVERSE coding-cat mascot (`public/mascot/`, `public/branding/`).
- Modular npm workspace packages: `@freeverse/resource-schema`, `@freeverse/shared`, `@freeverse/search`, `@freeverse/database`.
- Fuzzy, typo-tolerant, intent-aware search engine supporting queries like `"Free alternative to Photoshop"`, `"Free backend hosting with PostgreSQL"`, and `"Free APIs for weather"`.
- Complete 9-category taxonomy (90 subcategories) and 106 verified, curated resources with honest pricing classifications and explicit free-tier limits.
- Supabase PostgreSQL migration with full-text search vectors, GIN/trgm indexes, RBAC, RLS policies, and `security_invoker` views — plus zero-config standalone local JSON mode.
- Private Admin Console (`/admin`) with HMAC-signed HTTP-only session auth, CRUD, moderation queue, reports, bulk import/export, audit logs, and site settings.
- Automated verification scripts (`validate-data.mjs`, `check-links.mjs`, `discover-resources.mjs`, `build-seed-sql.mjs`).
- GitHub Actions CI, weekly link check, and discovery adapter workflows.
