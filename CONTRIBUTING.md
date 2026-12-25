# Contributing to the FREEVERSE Public Catalog

Thank you for helping keep the internet's best free resources accurate, discoverable, and trustworthy!

## How to Contribute
1. **Submit a Resource** using the [Resource Submission issue template](.github/ISSUE_TEMPLATE/resource-submission.yml).
2. **Report Outdated Info or Broken Links** using the [Verification issue template](.github/ISSUE_TEMPLATE/broken-link.yml).
3. **Open a Pull Request**:
   - Edit `data/seed/resources.json` (or `data/categories/taxonomy.json` / `data/seed/collections.json`).
   - Run `node scripts/validate-data.mjs` and `node scripts/generate-readme.mjs`.
   - Submit a PR with your evidence links.

## Standards
- **Official canonical HTTPS URLs only** (no shorteners or affiliate redirects).
- **Honest pricing classifications**: never tag a free trial as permanently free.
- **Explicit free-tier limits** documented clearly.
- **Zero piracy**: cracked software, stolen accounts, warez, and paywall bypasses are strictly rejected.
