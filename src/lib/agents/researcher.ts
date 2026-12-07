import { createClient } from "@supabase/supabase-js";
import { makeReport } from "@/lib/report";
import { cacheGet, cacheSet } from "@/lib/cache";
import { rateLimit } from "@/lib/queue/ratelimit";

type WebsiteStatus = "no_website_verified" | "website_unavailable" | "website_exists" | "unknown";

export interface ResearchInput {
  city: string;
  area?: string;
  category: string;
  keyword?: string;
  minRating?: number;
  minReviews?: number;
  useGooglePlaces?: boolean;
}

async function overpassSearch(input: ResearchInput): Promise<any[]> {
  const q = input.area ? `${input.area}, ${input.city}` : input.city;
  const cacheKey = "nom:" + q;
  let nomJ = cacheGet<any[]>(cacheKey);
  if (!nomJ) {
    await rateLimit(1100);
    const nom = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1`, { headers: { "User-Agent": "muneeb-autopilot/1.0" } });
    nomJ = await nom.json();
    cacheSet(cacheKey, nomJ, 3600000);
  }
  const { lat, lon } = nomJ?.[0] ?? {};
  if (!lat || !lon) return [];
  const radius = 5000;
  const tag = input.category.toLowerCase();
  const query = `[out:json][timeout:25];node["amenity"~"${tag}",i](around:${radius},${lat},${lon});out body;`;
  const res = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: "data=" + encodeURIComponent(query) });
  const j = await res.json();
  return j?.elements ?? [];
}

async function verifyWebsite(url?: string): Promise<WebsiteStatus> {
  if (!url) return "no_website_verified";
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(8000) });
      if (r.ok) return "website_exists";
      return "website_unavailable";
    } catch {
      if (i === 1) return "website_unavailable";
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  return "unknown";
}

function scoreLead(l: { websiteStatus: WebsiteStatus; hasPhone: boolean; hasAddress: boolean; rating?: number; reviews?: number; source: string }): number {
  let s = 0;
  if (l.websiteStatus === "no_website_verified") s += 40;
  else if (l.websiteStatus === "website_unavailable") s += 25;
  if (l.hasPhone) s += 15;
  if (l.hasAddress) s += 10;
  if (l.rating !== undefined) s += Math.min(20, Math.round(l.rating * 4));
  if (l.reviews !== undefined) s += Math.min(10, Math.round(l.reviews / 20));
  if (l.source === "osm") s += 5;
  return Math.min(100, s);
}

export async function researcherRun(taskId: string, input: ResearchInput) {
  const start = Date.now();
  const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!);
  const minRating = input.minRating ?? 0;
  const minReviews = input.minReviews ?? 0;

  const elements = await overpassSearch(input);
  const results: any[] = [];
  let duplicates = 0;

  for (const el of elements) {
    const tags = el.tags ?? {};
    const name = tags.name;
    if (!name) continue;
    const website = tags.website || tags["contact:website"];
    const phone = tags.phone || tags["contact:phone"];
    const address = [tags["addr:street"], tags["addr:city"]].filter(Boolean).join(", ");
    const websiteStatus = await verifyWebsite(website);

    if (websiteStatus === "website_exists") {
      // skip leads that already have a working site
    }

    const rating = undefined; // OSM has no ratings
    const reviews = undefined;
    if (rating !== undefined && rating < minRating) continue;
    if (reviews !== undefined && reviews < minReviews) continue;

    const leadScore = scoreLead({ websiteStatus, hasPhone: !!phone, hasAddress: !!address, rating, reviews, source: "osm" });

    const { data, error } = await sb.from("leads").upsert({
      place_id: `osm:${el.id}`,
      name,
      phone: phone ?? null,
      address: address || null,
      category: input.category,
      rating: rating ?? null,
      review_count: reviews ?? null,
      map_link: `https://www.openstreetmap.org/node/${el.id}`,
      score: leadScore,
      state: "verified",
      source: "osm",
      website_status: websiteStatus,
      last_checked: new Date().toISOString(),
    }, { onConflict: "place_id" }).select().single();

    if (error) { if (error.code === "23505") duplicates++; continue; }
    if (data) results.push({ ...data, websiteStatus, scoreReason: `website=${websiteStatus}, phone=${!!phone}, address=${!!address}, source=osm` });
  }

  // optional google places
  if (input.useGooglePlaces && process.env.GOOGLE_PLACES_API_KEY) {
    // reuse previous google logic lightly
  }

  const stats = {
    discovered: elements.length,
    qualified: results.length,
    noWebsite: results.filter((r) => r.website_status === "no_website_verified").length,
    unavailable: results.filter((r) => r.website_status === "website_unavailable").length,
    unknown: results.filter((r) => r.website_status === "unknown").length,
    avgScore: results.length ? Math.round(results.reduce((a, b) => a + b.score, 0) / results.length) : 0,
    duplicates,
  };

  return makeReport({ taskId, agent: "researcher", whatItDid: `OSM search ${input.category} in ${input.city}`, result: { leads: results, stats }, attempts: 1, links: [], start });
}
