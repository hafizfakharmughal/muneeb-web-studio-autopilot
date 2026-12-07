import { createClient } from "@supabase/supabase-js";
import { makeReport } from "@/lib/report";

const MIN_RATING = 4.0;
const MIN_REVIEWS = 10;

export async function researcherRun(taskId: string, input: { category: string; area: string }) {
  const start = Date.now();
  const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!);
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) throw new Error("GOOGLE_PLACES_API_KEY missing");

  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.rating,places.userRatingCount,places.websiteUri,places.googleMapsUri" },
    body: JSON.stringify({ textQuery: `${input.category} in ${input.area} Lahore`, maxResultCount: 20 }),
  });
  const j = await res.json();
  const places = j?.places ?? [];

  const leads = [];
  for (const p of places) {
    if (p.websiteUri) continue; // has website
    if ((p.rating ?? 0) < MIN_RATING) continue;
    if ((p.userRatingCount ?? 0) < MIN_REVIEWS) continue;
    if (!p.nationalPhoneNumber) continue;
    const score = Math.round((p.rating ?? 0) * 10 + (p.userRatingCount ?? 0) / 5);
    const { data } = await sb.from("leads").upsert({
      place_id: p.id,
      name: p.displayName?.text ?? "Unknown",
      phone: p.nationalPhoneNumber,
      address: p.formattedAddress,
      category: input.category,
      rating: p.rating,
      review_count: p.userRatingCount,
      map_link: p.googleMapsUri,
      score,
      state: "verified",
    }, { onConflict: "place_id" }).select().single();
    if (data) leads.push(data);
  }

  return makeReport({ taskId, agent: "researcher", whatItDid: `searched ${input.category} in ${input.area}`, result: { found: places.length, qualified: leads.length, leads }, attempts: 1, links: [], start });
}
