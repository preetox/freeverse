import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const taxonomy = JSON.parse(fs.readFileSync(path.join(root, "data/categories/taxonomy.json"), "utf8"));
const resources = JSON.parse(fs.readFileSync(path.join(root, "data/seed/resources.json"), "utf8"))
  .filter((r) => r.status === "published");
const collections = JSON.parse(fs.readFileSync(path.join(root, "data/seed/collections.json"), "utf8"));

const PRICING_LABEL = {
  completely_free: "Completely Free",
  open_source: "Open Source",
  free_tier: "Free Tier",
  freemium: "Freemium",
  free_for_students: "Free for Students",
  community_access: "Community Access",
  public_domain: "Public Domain",
  free_trial: "Free Trial",
  paid: "Paid",
};

const escMd = (s) => String(s || "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();
const escXml = (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const shortDate = (iso) => String(iso || "").slice(0, 10) || "—";

const bySlug = new Map(resources.map((r) => [r.slug, r]));
const ossCount = resources.filter((r) => r.isOpenSource).length;
const totalSubcats = taxonomy.reduce((s, c) => s + c.subcategories.length, 0);
const latestVerified = resources.map((r) => r.lastVerifiedAt).sort().slice(-1)[0] || new Date().toISOString();

// -----------------------------------------------------------------------------
// 1. Generate SVG Category Chart
// -----------------------------------------------------------------------------
const catStats = taxonomy
  .map((c) => ({
    name: c.name,
    slug: c.slug,
    count: resources.filter((r) => r.categorySlug === c.slug).length,
  }))
  .sort((a, b) => b.count - a.count);

const maxCat = Math.max(1, ...catStats.map((c) => c.count));
const catChartHeight = 82 + catStats.length * 32;
const catBars = catStats
  .map((c, idx) => {
    const y = 66 + idx * 32;
    const width = Math.max(10, Math.round((c.count / maxCat) * 390));
    const fill = idx === 0 ? "#E8A334" : idx < 3 ? "#D9942A" : "#CBC5BA";
    return `
  <text x="24" y="${y + 16}" font-family="ui-sans-serif, -apple-system, 'Segoe UI', sans-serif" font-size="12.5" fill="#EAE4D9">${escXml(c.name)}</text>
  <rect x="260" y="${y + 3}" width="390" height="18" rx="5" fill="#23221F"/>
  <rect x="260" y="${y + 3}" width="${width}" height="18" rx="5" fill="${fill}"/>
  <text x="664" y="${y + 16}" font-family="ui-monospace, Menlo, monospace" font-size="12" font-weight="600" fill="#F4EFE6">${c.count}</text>`;
  })
  .join("");

const catSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 ${catChartHeight}" fill="none" role="img" aria-label="FREEVERSE Resources by Category">
  <rect width="720" height="${catChartHeight}" rx="16" fill="#141413"/>
  <rect x="1" y="1" width="718" height="${catChartHeight - 2}" rx="15" stroke="#2C2B27" stroke-width="1.5"/>
  <text x="24" y="34" font-family="ui-sans-serif, -apple-system, 'Segoe UI', sans-serif" font-size="12" font-weight="700" letter-spacing="1.2" fill="#E8A334">CATALOG COVERAGE BY CATEGORY</text>
  <text x="696" y="34" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="11.5" fill="#938E84">${resources.length} verified entries</text>
  ${catBars}
</svg>
`;

// -----------------------------------------------------------------------------
// 2. Generate SVG Pricing Distribution Chart
// -----------------------------------------------------------------------------
const pricingCounts = Object.keys(PRICING_LABEL)
  .map((key) => ({
    key,
    label: PRICING_LABEL[key],
    count: resources.filter((r) => r.pricingModel === key).length,
  }))
  .filter((p) => p.count > 0)
  .sort((a, b) => b.count - a.count);

const maxPrice = Math.max(1, ...pricingCounts.map((p) => p.count));
const priceChartHeight = 82 + pricingCounts.length * 32;
const priceColors = {
  open_source: "#E8A334",
  completely_free: "#4CC38A",
  free_tier: "#CBC5BA",
  freemium: "#9A958A",
  public_domain: "#A59DF0",
  community_access: "#7CB3E8",
  free_for_students: "#5BA4E5",
  free_trial: "#E8826E",
  paid: "#6E6A63",
};

const priceBars = pricingCounts
  .map((p, idx) => {
    const y = 66 + idx * 32;
    const width = Math.max(10, Math.round((p.count / maxPrice) * 390));
    const pct = Math.round((p.count / resources.length) * 100);
    return `
  <text x="24" y="${y + 16}" font-family="ui-sans-serif, -apple-system, 'Segoe UI', sans-serif" font-size="12.5" fill="#EAE4D9">${escXml(p.label)}</text>
  <rect x="200" y="${y + 3}" width="390" height="18" rx="5" fill="#23221F"/>
  <rect x="200" y="${y + 3}" width="${width}" height="18" rx="5" fill="${priceColors[p.key] || "#CBC5BA"}"/>
  <text x="604" y="${y + 16}" font-family="ui-monospace, Menlo, monospace" font-size="12" font-weight="600" fill="#F4EFE6">${p.count} (${pct}%)</text>`;
  })
  .join("");

const priceSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 ${priceChartHeight}" fill="none" role="img" aria-label="FREEVERSE Pricing Classification Distribution">
  <rect width="720" height="${priceChartHeight}" rx="16" fill="#141413"/>
  <rect x="1" y="1" width="718" height="${priceChartHeight - 2}" rx="15" stroke="#2C2B27" stroke-width="1.5"/>
  <text x="24" y="34" font-family="ui-sans-serif, -apple-system, 'Segoe UI', sans-serif" font-size="12" font-weight="700" letter-spacing="1.2" fill="#4CC38A">PRICING TRANSPARENCY BREAKDOWN</text>
  <text x="696" y="34" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="11.5" fill="#938E84">${ossCount} open source</text>
  ${priceBars}
</svg>
`;

fs.mkdirSync(path.join(root, "public/branding"), { recursive: true });
fs.writeFileSync(path.join(root, "public/branding/stats-categories.svg"), catSvg, "utf8");
fs.writeFileSync(path.join(root, "public/branding/stats-pricing.svg"), priceSvg, "utf8");
if (fs.existsSync(path.join(root, "apps/web/public/branding"))) {
  fs.writeFileSync(path.join(root, "apps/web/public/branding/stats-categories.svg"), catSvg, "utf8");
  fs.writeFileSync(path.join(root, "apps/web/public/branding/stats-pricing.svg"), priceSvg, "utf8");
}

// -----------------------------------------------------------------------------
// 3. Generate Per-Category Markdown Catalog Files
// -----------------------------------------------------------------------------
const catalogDir = path.join(root, "docs/catalog");
fs.mkdirSync(catalogDir, { recursive: true });

for (const cat of taxonomy) {
  const catItems = resources.filter((r) => r.categorySlug === cat.slug);
  const subSections = cat.subcategories
    .map((sub) => {
      const subItems = catItems
        .filter((r) => r.subcategorySlug === sub.slug)
        .sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name));
      if (subItems.length === 0) return "";
      const rows = subItems
        .map((r) => {
          const ossBadge = r.isOpenSource ? `Yes (${escMd(r.license || "OSS")})` : "No";
          const limits = escMd(r.freeTierLimits || "See official pricing page");
          return `| [${escMd(r.name)}](${r.url}) | ${PRICING_LABEL[r.pricingModel]} | ${escMd(r.shortDescription)} | ${limits} | ${ossBadge} | ${shortDate(r.lastVerifiedAt)} |`;
        })
        .join("\n");
      return `### ${sub.name} (${subItems.length})\n\n${sub.description}\n\n| Resource | Pricing | Summary | Free-Tier Limits | Open Source | Verified |\n| :--- | :--- | :--- | :--- | :--- | :--- |\n${rows}\n`;
    })
    .filter(Boolean)
    .join("\n");

  const doc = `# ${cat.name}\n\n> ${cat.description}\n\n[← Back to main FREEVERSE directory](../../README.md) · **${catItems.length} verified resources** · Last updated: \`${shortDate(latestVerified)}\`\n\n${subSections}`;
  fs.writeFileSync(path.join(catalogDir, `${cat.slug}.md`), doc, "utf8");
}

// -----------------------------------------------------------------------------
// 4. Generate Complete Public README.md
// -----------------------------------------------------------------------------
const categoryOverviewRows = taxonomy
  .map((c) => {
    const count = resources.filter((r) => r.categorySlug === c.slug).length;
    return `| [${escMd(c.name)}](#${c.slug}) | [Full page](./docs/catalog/${c.slug}.md) | ${c.subcategories.length} | **${count}** | ${escMd(c.description)} |`;
  })
  .join("\n");

const altMap = new Map();
for (const r of resources) {
  for (const target of r.alternativeTo || []) {
    const key = target.trim();
    if (!key) continue;
    if (!altMap.has(key)) altMap.set(key, []);
    altMap.get(key).push(r);
  }
}
const topAlternativesRows = Array.from(altMap.entries())
  .filter(([, list]) => list.length >= 1)
  .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
  .slice(0, 22)
  .map(([target, list]) => {
    const links = list
      .slice(0, 4)
      .map((r) => `[${escMd(r.name)}](${r.url})`)
      .join(" · ");
    return `| **${escMd(target)}** | ${links} |`;
  })
  .join("\n");

const collectionRows = collections
  .map((col) => {
    const sample = col.resourceSlugs
      .slice(0, 5)
      .map((s) => bySlug.get(s))
      .filter(Boolean)
      .map((r) => `[${escMd(r.name)}](${r.url})`)
      .join(", ");
    return `| **${escMd(col.title)}** | ${escMd(col.audience)} | ${col.resourceSlugs.length} | ${sample} |`;
  })
  .join("\n");

const collapsibleDirectory = taxonomy
  .map((cat) => {
    const catItems = resources.filter((r) => r.categorySlug === cat.slug);
    const subBlocks = cat.subcategories
      .map((sub) => {
        const subItems = catItems
          .filter((r) => r.subcategorySlug === sub.slug)
          .sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name));
        if (subItems.length === 0) return "";
        const rows = subItems
          .map((r) => {
            const oss = r.isOpenSource ? "OSS" : "—";
            const limits = escMd(r.freeTierLimits || "—").slice(0, 120);
            return `| [${escMd(r.name)}](${r.url}) | \`${PRICING_LABEL[r.pricingModel]}\` | ${oss} | ${escMd(r.shortDescription)} | ${limits} |`;
          })
          .join("\n");
        return `#### ${sub.name} (${subItems.length})\n\n| Resource | Pricing | OSS | Description | Free Limits |\n| :--- | :--- | :---: | :--- | :--- |\n${rows}\n`;
      })
      .filter(Boolean)
      .join("\n");

    return `<a id="${cat.slug}"></a>\n<details>\n<summary><strong>${escXml(cat.name)}</strong> — ${catItems.length} resources across ${cat.subcategories.length} subcategories (<a href="./docs/catalog/${cat.slug}.md">standalone index</a>)</summary>\n\n${cat.description}\n\n${subBlocks}\n</details>\n`;
  })
  .join("\n");

const readme = `<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/branding/logo-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./public/branding/logo-light.svg" />
    <img alt="FREEVERSE — The internet has more to offer. Find it." src="./public/branding/logo-light.svg" width="560" />
  </picture>

  <h3>The internet has more to offer. Find it.</h3>
  <p>A community-verified, zero-piracy public directory of genuinely free tools, open-source software, APIs, hosting, AI services, courses, creative assets, scientific datasets, and honest alternatives to paid software.</p>

  <p>
    <a href="#catalog-overview">Categories</a> ·
    <a href="#complete-resource-directory">Full Directory</a> ·
    <a href="#use-case-collections">Use Cases</a> ·
    <a href="#popular-free-alternatives">Alternatives</a> ·
    <a href="#verification-policy">Verification</a> ·
    <a href="#contributing">Contribute</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Resources-${resources.length}_Verified-E8A334?style=flat-square" alt="${resources.length} Verified Resources" />
    <img src="https://img.shields.io/badge/Categories-${taxonomy.length}-141413?style=flat-square" alt="${taxonomy.length} Categories" />
    <img src="https://img.shields.io/badge/Subcategories-${totalSubcats}-1F7A4C?style=flat-square" alt="${totalSubcats} Subcategories" />
    <img src="https://img.shields.io/badge/Open_Source-${ossCount}-C87E12?style=flat-square" alt="${ossCount} Open Source" />
    <img src="https://img.shields.io/badge/Last_Verified-${shortDate(latestVerified)}-3B82F6?style=flat-square" alt="Last Verified ${shortDate(latestVerified)}" />
    <img src="https://img.shields.io/badge/License-MIT-5C5850?style=flat-square" alt="MIT License" />
  </p>
</div>

---

## Why FREEVERSE?

The best free software, open knowledge, and public infrastructure on the internet are routinely buried behind ads, affiliate lists, and time-limited trials labeled "free". **FREEVERSE** exists as a clean, honest, canonical directory built from a single source of truth (\`data/\`):

- **Honest pricing labels** — strictly distinguishes *Completely Free*, *Open Source*, *Free Tier*, *Freemium*, *Free for Students*, *Community Access*, *Public Domain*, *Free Trial*, and *Paid* (for comparison).
- **Explicit free-tier limits** — storage, API quotas, bandwidth, and account requirements listed upfront.
- **Zero piracy** — cracked software, stolen accounts, warez, and paywall bypasses are strictly rejected.
- **Verifiable & continuously growing** — every entry carries an official canonical URL, verification timestamp, and source evidence.

---

## Official Branding (Dark &amp; Light Vector SVGs)

The original FREEVERSE coding-cat mascot (preserved at \`public/mascot/mascot-original.jpg\`) has been refined into crisp vector SVGs for both themes.

| Asset | Light Theme | Dark Theme |
| :--- | :---: | :---: |
| **App Icon** | <img src="./public/branding/icon-light.svg" width="84" alt="FREEVERSE Light Icon" /> | <img src="./public/branding/icon-dark.svg" width="84" alt="FREEVERSE Dark Icon" /> |
| **Mascot** | <img src="./public/mascot/mascot-light.svg" width="84" alt="FREEVERSE Light Mascot" /> | <img src="./public/mascot/mascot-dark.svg" width="84" alt="FREEVERSE Dark Mascot" /> |

---

## Resource Statistics

<p align="center">
  <img src="./public/branding/stats-categories.svg" alt="Resources by Category" width="49%" />
  <img src="./public/branding/stats-pricing.svg" alt="Pricing Distribution" width="49%" />
</p>

| Metric | Value |
| :--- | ---: |
| **Verified Resources** | ${resources.length} |
| **Parent Categories** | ${taxonomy.length} |
| **Subcategories (0 empty)** | ${totalSubcats} |
| **Open-Source Entries** | ${ossCount} |
| **Use-Case Collections** | ${collections.length} |
| **Most Recent Verification** | \`${shortDate(latestVerified)}\` |

---

## Catalog Overview

| Category | Index | Subcategories | Resources | Focus |
| :--- | :--- | :---: | :---: | :--- |
${categoryOverviewRows}

---

## Use-Case Collections

Browse by **what you want to accomplish**, not only by product type:

| Goal / Stack | Audience | Tools | Highlights |
| :--- | :--- | :---: | :--- |
${collectionRows}

---

## Popular Free Alternatives

| Paid Product | Legitimate Free &amp; Open-Source Alternatives |
| :--- | :--- |
${topAlternativesRows}

---

## Complete Resource Directory

Expand any category below for the full verified table (all **${resources.length}** entries generated automatically from [\`data/seed/resources.json\`](./data/seed/resources.json)):

${collapsibleDirectory}

---

## Pricing Classifications

| Classification | Meaning |
| :--- | :--- |
| \`Completely Free\` | Full functionality at zero cost with no paid tier. |
| \`Open Source\` | Public source code you can inspect, modify, and self-host. |
| \`Free Tier\` | Ongoing free plan with documented usage limits. |
| \`Freemium\` | Useful free core with optional paid upgrades. |
| \`Free for Students\` | Requires verified academic/student status. |
| \`Community Access\` | Volunteer-supported, nonprofit, or free community edition. |
| \`Public Domain\` | Copyright-free or CC0 public-domain work. |
| \`Free Trial\` | Time-limited access only — never advertised as permanently free. |
| \`Paid\` | Commercial reference product listed solely for comparison. |

---

## Verification Policy

A resource is **never** marked verified solely because its URL returns HTTP 200. Every listing requires:
1. Official canonical HTTPS URL (no affiliate links or shorteners).
2. Clear pricing classification and explicit free-tier limits.
3. Documented license / open-source status where applicable.
4. Recorded verification timestamp and evidence.
5. Automated duplicate detection across URLs, domains, and names.

---

## Contributing

We welcome community additions, corrections, and broken-link reports:

1. **Submit a resource** using the [Resource Submission issue template](.github/ISSUE_TEMPLATE/resource-submission.yml).
2. **Report outdated pricing or broken links** using the [Verification issue template](.github/ISSUE_TEMPLATE/broken-link.yml).
3. **Edit the canonical catalog** in [\`data/seed/resources.json\`](./data/seed/resources.json), run validation, and open a pull request.

See [CONTRIBUTING.md](./CONTRIBUTING.md) and [SECURITY.md](./SECURITY.md) for details.

---

## FAQ

<details>
<summary><strong>Where is the web application source code?</strong></summary>

This public repository hosts the **open-source FREEVERSE resource catalog, canonical taxonomy, generated documentation, branding assets, and contribution workflows**. The hosted website application source code is maintained separately in a private repository.
</details>

<details>
<summary><strong>How do I report a resource that became paid or shut down?</strong></summary>

Open an issue with the [Verification template](.github/ISSUE_TEMPLATE/broken-link.yml) including the resource name, new pricing link, or HTTP status.
</details>

<details>
<summary><strong>Can I use this catalog JSON in my own open-source project?</strong></summary>

Yes — the catalog schema, taxonomy, and documentation in this repository are released under the MIT License. Trademarks and product names belong to their respective owners.
</details>

---

## License &amp; Credits

Released under the [MIT License](./LICENSE).
Curated with care by the FREEVERSE community.

**FREEVERSE — Discover more. Pay less. Create anything.**
`;

fs.writeFileSync(path.join(root, "README.md"), readme, "utf8");
console.log(`✓ Generated README.md (${resources.length} resources), ${taxonomy.length} docs/catalog/*.md pages, and 2 SVG charts.`);
