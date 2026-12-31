import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
  Star,
  Users,
} from "lucide-react";
import { Helmet } from "react-helmet-async";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AuthSession } from "@/lib/auth";
import { listPublishedAgentProfiles, type AgentProfile } from "@/lib/agentProfiles";
import heroBg from "@/assets/hero-bg.jpg";

interface AgentsProps {
  session: AuthSession | null;
  onAuthenticated: (session: AuthSession) => void;
  onSignOut: () => void;
}

const CONTACT_EMAIL = "hello@casafind.ph";
const PAGE_SIZE = 6;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0] ?? "")
    .slice(0, 2)
    .join("")
    .toUpperCase();

const AgentAvatar = ({ profile, large = false }: { profile: AgentProfile; large?: boolean }) => (
  profile.avatar_url ? (
    <img
      src={profile.avatar_url}
      alt=""
      className={`shrink-0 rounded-full object-cover ${large ? "h-28 w-28" : "h-20 w-20"}`}
    />
  ) : (
    <div
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-teal-100 to-cyan-200 font-bold text-teal-800 ring-4 ring-white ${
        large ? "h-28 w-28 text-3xl" : "h-20 w-20 text-2xl"
      }`}
    >
      {initials(profile.display_name)}
    </div>
  )
);

const SampleBadge = () => (
  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-800">
    Fictional sample
  </span>
);

const AgentCard = ({
  profile,
  onView,
}: {
  profile: AgentProfile;
  onView: (profile: AgentProfile) => void;
}) => (
  <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
    <div className="flex items-start gap-3">
      <AgentAvatar profile={profile} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-base font-bold text-slate-900">{profile.display_name}</h3>
          {profile.is_demo && <SampleBadge />}
        </div>
        <p className="mt-1 text-sm text-slate-600">{profile.title}</p>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
          <BriefcaseBusiness className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{profile.agency}</span>
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{profile.location}</span>
        </p>
      </div>
    </div>
    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
      <span className="flex items-center gap-1">
        <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
        {profile.rating.toFixed(1)}{" "}
        <span className="text-slate-400">
          ({profile.review_count}{profile.is_demo ? " sample" : ""} reviews)
        </span>
      </span>
      <span>{profile.listing_count}+ {profile.is_demo ? "sample " : ""}listings</span>
    </div>
    <div className="mt-3 flex items-center justify-between gap-3">
      <span className="text-xs text-slate-500">
        {profile.experience_years}+ years{profile.is_demo ? " sample" : ""} experience
      </span>
      <Button variant="outline" size="sm" onClick={() => onView(profile)}>
        View Profile <ArrowRight className="ml-1 h-3.5 w-3.5" />
      </Button>
    </div>
  </article>
);

const Agents = ({ session, onAuthenticated, onSignOut }: AgentsProps) => {
  const [searchDraft, setSearchDraft] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [locationFilter, setLocationFilter] = useState("all");
  const [specialtyFilter, setSpecialtyFilter] = useState("all");
  const [sortBy, setSortBy] = useState("relevant");
  const [page, setPage] = useState(1);
  const [selectedProfile, setSelectedProfile] = useState<AgentProfile | null>(null);

  const {
    data: profiles = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["agent-profiles"],
    queryFn: listPublishedAgentProfiles,
  });

  const locations = useMemo(
    () => [...new Set(profiles.map((profile) => profile.location))].sort(),
    [profiles],
  );
  const specialties = useMemo(
    () => [...new Set(profiles.flatMap((profile) => profile.specialties))].sort(),
    [profiles],
  );

  const matchingProfiles = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    const filtered = profiles.filter((profile) => {
      const matchesText =
        !query ||
        [
          profile.display_name,
          profile.title,
          profile.agency,
          profile.location,
          profile.bio,
          ...profile.specialties,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query);
      return (
        matchesText &&
        (locationFilter === "all" || profile.location === locationFilter) &&
        (specialtyFilter === "all" || profile.specialties.includes(specialtyFilter))
      );
    });

    return filtered.sort((a, b) => {
      if (sortBy === "rating") return b.rating - a.rating;
      if (sortBy === "experience") return b.experience_years - a.experience_years;
      return a.sort_order - b.sort_order || a.display_name.localeCompare(b.display_name);
    });
  }, [locationFilter, profiles, searchTerm, sortBy, specialtyFilter]);

  const featuredProfile = matchingProfiles.find((profile) => profile.is_featured) ?? null;
  const hasDemoProfiles = profiles.some((profile) => profile.is_demo);
  const regularProfiles = matchingProfiles.filter(
    (profile) => profile.id !== featuredProfile?.id,
  );
  const pageCount = Math.max(1, Math.ceil(regularProfiles.length / PAGE_SIZE));
  const pagedProfiles = regularProfiles.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const applySearch = () => {
    setSearchTerm(searchDraft);
    setPage(1);
  };

  const contactHref = (profile: AgentProfile) =>
    `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
      `Question about ${profile.is_demo ? "sample " : ""}agent profile: ${profile.display_name}`,
    )}`;

  return (
    <>
      <Helmet>
        <title>Sample Agent Directory | CasaFindPH</title>
        <meta
          name="description"
          content="Preview the CasaFindPH agent directory using clearly labeled fictional sample profiles."
        />
      </Helmet>
      <div className="min-h-screen bg-slate-50">
        <Header session={session} onAuthenticated={onAuthenticated} onSignOut={onSignOut} />

        <main className="pt-20">
          <section className="relative overflow-visible bg-slate-800">
            <div className="absolute inset-0">
              <img src={heroBg} alt="" className="h-full w-full object-cover opacity-60" />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-900/80 to-slate-800/35" />
            </div>
            <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-10 text-white sm:px-6 lg:px-8 lg:pb-24 lg:pt-14">
              <div className="max-w-2xl">
                <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
                  <Users className="h-4 w-4" /> Agent directory preview
                </p>
                <h1 className="text-3xl font-bold leading-tight sm:text-5xl">
                  Find trusted real estate agents in the Philippines
                </h1>
                <p className="mt-4 max-w-xl text-sm text-white/85 sm:text-lg">
                  Browse sample profiles by location and specialty.
                </p>
              </div>
            </div>
            <div className="relative mx-auto -mb-9 -mt-14 max-w-6xl px-4 sm:px-6 lg:px-8">
              <div className="grid gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl md:grid-cols-[minmax(220px,1.5fr)_1fr_1fr_1fr_auto] md:items-center">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={searchDraft}
                    onChange={(event) => setSearchDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") applySearch();
                    }}
                    placeholder="Search name, location or agency..."
                    aria-label="Search agents"
                    className="h-11 border-slate-200 pl-9"
                  />
                </div>
                <Select
                  value={locationFilter}
                  onValueChange={(value) => {
                    setLocationFilter(value);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="h-11 border-slate-200">
                    <SelectValue placeholder="All locations" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All locations</SelectItem>
                    {locations.map((location) => (
                      <SelectItem key={location} value={location}>{location}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={specialtyFilter}
                  onValueChange={(value) => {
                    setSpecialtyFilter(value);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="h-11 border-slate-200">
                    <SelectValue placeholder="All specialties" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All specialties</SelectItem>
                    {specialties.map((specialty) => (
                      <SelectItem key={specialty} value={specialty}>{specialty}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="h-11 border-slate-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="relevant">Sort: Most relevant</SelectItem>
                    <SelectItem value="rating">Sort: Sample rating</SelectItem>
                    <SelectItem value="experience">Sort: Experience</SelectItem>
                  </SelectContent>
                </Select>
                <Button className="h-11 gap-2" onClick={applySearch}>
                  <Search className="h-4 w-4" /> Search
                </Button>
              </div>
            </div>
          </section>

          <section className="mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 lg:px-8">
            {hasDemoProfiles && (
              <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                <strong>Sample directory:</strong> profiles marked “Fictional sample,” including their agencies, ratings, reviews, and listing counts, are demo content—not verified real-agent information.
              </div>
            )}

            {isLoading && (
              <div className="rounded-2xl border bg-white p-10 text-center text-slate-600">
                Loading agent profiles...
              </div>
            )}

            {isError && (
              <div className="rounded-2xl border border-red-200 bg-white p-10 text-center">
                <p className="font-semibold text-red-700">
                  {error instanceof Error ? error.message : "Could not load agent profiles."}
                </p>
                <Button variant="outline" className="mt-4" onClick={() => void refetch()}>
                  Retry
                </Button>
              </div>
            )}

            {!isLoading && !isError && matchingProfiles.length === 0 && (
              <div className="rounded-2xl border border-dashed bg-white p-10 text-center">
                <h2 className="text-xl font-semibold text-slate-900">No matching profiles</h2>
                <p className="mt-2 text-sm text-slate-600">Try another name, location, or specialty.</p>
              </div>
            )}

            {!isLoading && !isError && featuredProfile && (
              <article className="mb-6 grid gap-5 rounded-2xl border border-teal-100 bg-gradient-to-r from-teal-50 to-cyan-50 p-5 shadow-sm md:grid-cols-[auto_1fr_auto] md:items-center md:p-7">
                <div className="flex flex-col items-center gap-3">
                  <span className="inline-flex items-center gap-1 rounded-full bg-teal-700 px-3 py-1 text-xs font-semibold text-white">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    Featured{featuredProfile.is_demo ? " sample" : ""}
                  </span>
                  <AgentAvatar profile={featuredProfile} large />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-2xl font-bold text-slate-900">{featuredProfile.display_name}</h2>
                    {featuredProfile.is_demo && <SampleBadge />}
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{featuredProfile.title}</p>
                  <p className="mt-3 flex items-center gap-2 text-sm text-slate-700">
                    <BriefcaseBusiness className="h-4 w-4" /> {featuredProfile.agency}
                    <span className="text-slate-300">|</span>
                    <MapPin className="h-4 w-4" /> {featuredProfile.location}
                  </p>
                  <p className="mt-2 max-w-2xl text-sm italic text-slate-600">{featuredProfile.bio}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {featuredProfile.specialties.map((specialty) => (
                      <span key={specialty} className="rounded-full bg-white px-3 py-1 text-xs text-slate-700">
                        {specialty}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-3 border-t border-teal-200 pt-4 md:min-w-48 md:border-l md:border-t-0 md:pl-5 md:pt-0">
                  <p className="flex items-center gap-2 font-semibold text-slate-900">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    {featuredProfile.rating.toFixed(1)}
                    <span className="text-xs font-normal text-slate-500">
                      ({featuredProfile.review_count}{featuredProfile.is_demo ? " sample" : ""} reviews)
                    </span>
                  </p>
                  <p className="text-sm text-slate-700">
                    {featuredProfile.listing_count}+ {featuredProfile.is_demo ? "sample " : ""}listings
                  </p>
                  <a
                    href={contactHref(featuredProfile)}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
                  >
                    Contact CasaFind <ArrowRight className="h-4 w-4" />
                  </a>
                </div>
              </article>
            )}

            {!isLoading && !isError && pagedProfiles.length > 0 && (
              <>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-xl font-bold text-slate-900">Agent profiles</h2>
                  <span className="text-sm text-slate-500">
                    {matchingProfiles.length} profiles
                  </span>
                </div>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {pagedProfiles.map((profile) => (
                    <AgentCard
                      key={profile.id}
                      profile={profile}
                      onView={setSelectedProfile}
                    />
                  ))}
                </div>
                {pageCount > 1 && (
                  <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Agent profile pages">
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label="Previous page"
                      disabled={page === 1}
                      onClick={() => setPage((current) => current - 1)}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    {Array.from({ length: pageCount }, (_, index) => index + 1).map((pageNumber) => (
                      <Button
                        key={pageNumber}
                        variant={pageNumber === page ? "default" : "outline"}
                        size="icon"
                        aria-label={`Page ${pageNumber}`}
                        aria-current={pageNumber === page ? "page" : undefined}
                        onClick={() => setPage(pageNumber)}
                      >
                        {pageNumber}
                      </Button>
                    ))}
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label="Next page"
                      disabled={page === pageCount}
                      onClick={() => setPage((current) => current + 1)}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </nav>
                )}
              </>
            )}
          </section>
        </main>
        <Footer />
      </div>

      <Dialog
        open={!!selectedProfile}
        onOpenChange={(open) => {
          if (!open) setSelectedProfile(null);
        }}
      >
        {selectedProfile && (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{selectedProfile.display_name}</DialogTitle>
              <DialogDescription>
                {selectedProfile.is_demo ? "Fictional sample profile · " : ""}
                {selectedProfile.title} at {selectedProfile.agency}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <AgentAvatar profile={selectedProfile} />
                <div>
                  <p className="text-sm text-slate-700">{selectedProfile.location}</p>
                  <p className="mt-1 text-sm text-slate-600">
                    {selectedProfile.experience_years}{selectedProfile.is_demo ? " sample" : ""} years · {selectedProfile.listing_count}{selectedProfile.is_demo ? " sample" : ""} listings
                  </p>
                </div>
              </div>
              <p className="text-sm leading-6 text-slate-700">{selectedProfile.bio}</p>
              <div className="flex flex-wrap gap-2">
                {selectedProfile.specialties.map((specialty) => (
                  <span key={specialty} className="rounded-full bg-teal-50 px-3 py-1 text-xs text-teal-800">
                    {specialty}
                  </span>
                ))}
              </div>
              <a
                href={contactHref(selectedProfile)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
              >
                Contact CasaFind <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
};

export default Agents;
