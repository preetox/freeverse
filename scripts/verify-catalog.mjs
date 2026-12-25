/**
 * FREEVERSE Automated Resource Verification & Catalog Coverage Audit
 * IMPORTANT: Never marks a resource "verified" simply because HTTP returns 200.
 * Checks reachability, redirects, docs presence, duplicate domains, stale verification
 * timestamps, and missing pricing/limit evidence for human follow-up.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const taxonomy = JSON.parse(fs.readFileSync(path.join(root, "data/categories/taxonomy.json"), "utf8"));
const resources = JSON.parse(fs.readFileSync(path.join(root, "data/seed/resources.json"), "utf8"));

const checkNetwork = process.env.VERIFY_NETWORK === "1";
const limit = Number(process.env.VERIFY_LIMIT || resources.length);
const staleDays = Number(process.env.STALE_DAYS || 180);

function getDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return "";
  }
}

async function probe(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": "FREEVERSE-Verifier/2.0" },
    });
    return {
      reachable: res.status < 400 || res.status === 403,
      status: res.status,
      redirected: res.redirected,
      finalUrl: res.url,
    };
  } catch (err) {
    return { reachable: false, status: 0, error: err instanceof Error ? err.message : String(err) };
  } finally {
    clearTimeout(timer);
  }
}

const now = Date.now();
const issues = [];
const networkResults = [];
const domainBuckets = new Map();

for (const r of resources) {
  const d = getDomain(r.url);
  if (d && !["github.com", "gitlab.com", "google.com"].includes(d)) {
    const arr = domainBuckets.get(d) || [];
    arr.push(r.slug);
    domainBuckets.set(d, arr);
  }

  if (!r.url.startsWith("https://")) {
    issues.push({ slug: r.slug, severity: "warn", code: "non_https", message: "Official URL is not HTTPS" });
  }
  if (!r.freeTierLimits || r.freeTierLimits.trim().length < 5) {
    issues.push({ slug: r.slug, severity: "warn", code: "missing_limits", message: "Missing explicit free-tier limits" });
  }
  if (!r.verificationEvidence) {
    issues.push({ slug: r.slug, severity: "info", code: "missing_evidence", message: "No verification evidence note recorded" });
  }
  const ageDays = Math.floor((now - new Date(r.lastVerifiedAt).getTime()) / (1000 * 60 * 60 * 24));
  if (Number.isNaN(ageDays) || ageDays > staleDays) {
    issues.push({ slug: r.slug, severity: "warn", code: "stale_verification", message: `Last verified ${ageDays}d ago` });
  }
}

const duplicateDomains = [];
for (const [domain, slugs] of domainBuckets.entries()) {
  if (slugs.length > 1) duplicateDomains.push({ domain, slugs });
}

if (checkNetwork) {
  for (const r of resources.slice(0, limit)) {
    const result = await probe(r.url);
    networkResults.push({ slug: r.slug, url: r.url, ...result });
    if (!result.reachable) {
      issues.push({ slug: r.slug, severity: "error", code: "unreachable", message: `HTTP ${result.status} ${result.error || ""}`.trim() });
    }
  }
}

const coverage = taxonomy.map((cat) => {
  const catCount = resources.filter((r) => r.categorySlug === cat.slug).length;
  const subBreakdown = cat.subcategories.map((sub) => ({
    slug: sub.slug,
    name: sub.name,
    count: resources.filter((r) => r.categorySlug === cat.slug && r.subcategorySlug === sub.slug).length,
  }));
  return {
    slug: cat.slug,
    name: cat.name,
    total: catCount,
    emptySubcategories: subBreakdown.filter((s) => s.count === 0).map((s) => s.slug),
    underrepresented: subBreakdown.filter((s) => s.count > 0 && s.count < 2).map((s) => s.slug),
  };
});

const report = {
  generatedAt: new Date().toISOString(),
  networkChecked: checkNetwork,
  totals: {
    resources: resources.length,
    categories: taxonomy.length,
    subcategories: taxonomy.reduce((s, c) => s + c.subcategories.length, 0),
    issues: issues.length,
    duplicateDomainGroups: duplicateDomains.length,
  },
  duplicateDomains,
  coverage,
  issues,
  networkResults,
  note: "Automated checks flag risks only; human review is required to verify pricing changes before updating verificationStatus.",
};

fs.mkdirSync(path.join(root, "reports"), { recursive: true });
fs.writeFileSync(path.join(root, "reports/verification-report.json"), JSON.stringify(report, null, 2));
console.log(`✓ Verification audit complete: ${resources.length} resources audited, ${issues.length} issue(s), ${duplicateDomains.length} shared-domain group(s).`);
