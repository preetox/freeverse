import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const taxonomyPath = path.join(root, "data", "categories", "taxonomy.json");
const resourcesPath = path.join(root, "data", "seed", "resources.json");
const collectionsPath = path.join(root, "data", "seed", "collections.json");

const taxonomy = JSON.parse(fs.readFileSync(taxonomyPath, "utf8"));
const resources = JSON.parse(fs.readFileSync(resourcesPath, "utf8"));
const collections = JSON.parse(fs.readFileSync(collectionsPath, "utf8"));

const PRICING = new Set([
  "completely_free",
  "open_source",
  "free_tier",
  "freemium",
  "free_trial",
  "free_for_students",
  "public_domain",
  "community_access",
]);

const BANNED = ["cracked", "warez", "pirated", "keygen", "nulled", "stolen account", "paywall bypass"];

const errors = [];
const catMap = new Map();

for (const c of taxonomy) {
  if (catMap.has(c.slug)) errors.push(`Duplicate category slug: ${c.slug}`);
  const subSet = new Set();
  for (const s of c.subcategories || []) {
    if (subSet.has(s.slug)) errors.push(`Duplicate subcategory slug: ${c.slug}/${s.slug}`);
    subSet.add(s.slug);
  }
  catMap.set(c.slug, subSet);
}

const slugs = new Set();
const urls = new Set();

for (const r of resources) {
  if (!r.id || !r.name || !r.slug || !r.url) {
    errors.push(`Missing required fields on resource: ${r.name || r.id}`);
    continue;
  }
  if (slugs.has(r.slug)) errors.push(`Duplicate resource slug: ${r.slug}`);
  slugs.add(r.slug);

  const normUrl = r.url.replace(/\/$/, "").toLowerCase();
  if (urls.has(normUrl)) errors.push(`Duplicate resource URL: ${r.url}`);
  urls.add(normUrl);

  try {
    const parsed = new URL(r.url);
    if (!["https:", "http:"].includes(parsed.protocol)) {
      errors.push(`Invalid protocol on ${r.slug}: ${r.url}`);
    }
  } catch {
    errors.push(`Invalid URL on ${r.slug}: ${r.url}`);
  }

  const subSet = catMap.get(r.categorySlug);
  if (!subSet) {
    errors.push(`Unknown categorySlug "${r.categorySlug}" on ${r.slug}`);
  } else if (!subSet.has(r.subcategorySlug)) {
    errors.push(`Unknown subcategorySlug "${r.categorySlug}/${r.subcategorySlug}" on ${r.slug}`);
  }

  if (!PRICING.has(r.pricingModel)) {
    errors.push(`Invalid pricingModel "${r.pricingModel}" on ${r.slug}`);
  }

  const haystack = `${r.name} ${r.shortDescription} ${r.detailedDescription}`.toLowerCase();
  for (const term of BANNED) {
    if (haystack.includes(term)) {
      errors.push(`Prohibited term "${term}" found in ${r.slug}`);
    }
  }
}

for (const col of collections) {
  for (const rs of col.resourceSlugs || []) {
    if (!slugs.has(rs)) {
      errors.push(`Collection "${col.slug}" references missing resource slug "${rs}"`);
    }
  }
}

if (errors.length > 0) {
  console.error("Data validation FAILED:");
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(
  `✓ Data validation passed: ${taxonomy.length} categories, ${resources.length} resources, ${collections.length} collections.`
);
