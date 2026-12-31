export interface AgentProfile {
  id: number;
  slug: string;
  display_name: string;
  title: string;
  agency: string;
  location: string;
  bio: string;
  specialties: string[];
  experience_years: number;
  listing_count: number;
  rating: number;
  review_count: number;
  avatar_url: string | null;
  is_featured: boolean;
  is_published: boolean;
  is_demo: boolean;
  sort_order: number;
}

const API_URL =
  import.meta.env?.VITE_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

export async function listPublishedAgentProfiles(): Promise<AgentProfile[]> {
  const response = await fetch(`${API_URL}/graphql`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: `query {
        agentProfiles {
          id
          slug
          displayName
          title
          agency
          location
          bio
          specialties
          experienceYears
          listingCount
          rating
          reviewCount
          avatarUrl
          isFeatured
          isPublished
          isDemo
          sortOrder
        }
      }`,
    }),
  });
  if (!response.ok) throw new Error(`Could not load agents (${response.status}).`);
  const payload = await response.json();
  if (payload.errors?.length) throw new Error(payload.errors[0].message);

  return (payload.data?.agentProfiles ?? []).map((raw: Record<string, unknown>) => ({
    id: Number(raw.id),
    slug: String(raw.slug ?? ""),
    display_name: String(raw.displayName ?? ""),
    title: String(raw.title ?? ""),
    agency: String(raw.agency ?? ""),
    location: String(raw.location ?? ""),
    bio: String(raw.bio ?? ""),
    specialties: Array.isArray(raw.specialties) ? raw.specialties.map(String) : [],
    experience_years: Number(raw.experienceYears ?? 0),
    listing_count: Number(raw.listingCount ?? 0),
    rating: Number(raw.rating ?? 0),
    review_count: Number(raw.reviewCount ?? 0),
    avatar_url: (raw.avatarUrl as string | null) ?? null,
    is_featured: Boolean(raw.isFeatured),
    is_published: Boolean(raw.isPublished),
    is_demo: Boolean(raw.isDemo),
    sort_order: Number(raw.sortOrder ?? 0),
  }));
}
