import { useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Helmet } from "react-helmet-async";
import { useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import FeaturedProperties from "@/components/FeaturedProperties";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PropertySearchFilters } from "@/components/SearchBar";
import type { AuthSession } from "@/lib/auth";

interface PropertySearchProps {
  session: AuthSession | null;
  onAuthenticated: (session: AuthSession) => void;
  onSignOut: () => void;
}

type RangeKey =
  | "minPrice"
  | "maxPrice"
  | "minSize"
  | "maxSize"
  | "minRooms"
  | "maxRooms";

const parseRangeValue = (value: string) => {
  if (!value) return null;
  const parsedValue = Number(value);
  return Number.isFinite(parsedValue) ? parsedValue : null;
};

const PropertySearch = ({
  session,
  onAuthenticated,
  onSignOut,
}: PropertySearchProps) => {
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState<PropertySearchFilters>(() => ({
    location: searchParams.get("q") ?? "",
    propertyType: searchParams.get("propertyType") ?? "",
    listingType: searchParams.get("listingType") === "rent" ? "rent" : "buy",
    minPrice: null,
    maxPrice: null,
    minSize: null,
    maxSize: null,
    minRooms: null,
    maxRooms: null,
  }));
  const [filtersOpen, setFiltersOpen] = useState(false);

  const updateRange = (key: RangeKey, value: string) => {
    setFilters((current) => ({ ...current, [key]: parseRangeValue(value) }));
  };

  const renderRange = (
    title: string,
    fromKey: RangeKey,
    toKey: RangeKey,
    step = "1",
  ) => (
    <fieldset className="space-y-3">
      <legend className="font-semibold text-foreground">{title}</legend>
      <div className="grid grid-cols-2 gap-3">
        <label className="space-y-1.5 text-sm text-muted-foreground">
          From
          <Input
            type="number"
            min="0"
            step={step}
            inputMode="decimal"
            aria-label={`${title} from`}
            value={filters[fromKey] ?? ""}
            onChange={(event) => updateRange(fromKey, event.target.value)}
            className="h-11"
          />
        </label>
        <label className="space-y-1.5 text-sm text-muted-foreground">
          To
          <Input
            type="number"
            min="0"
            step={step}
            inputMode="decimal"
            aria-label={`${title} to`}
            value={filters[toKey] ?? ""}
            onChange={(event) => updateRange(toKey, event.target.value)}
            className="h-11"
          />
        </label>
      </div>
    </fieldset>
  );

  return (
    <>
      <Helmet>
        <title>Property Search | CasaFindPH</title>
        <meta
          name="description"
          content="Search properties for sale and rent across the Philippines."
        />
      </Helmet>
      <div className="min-h-screen bg-background">
        <Header
          session={session}
          onAuthenticated={onAuthenticated}
          onSignOut={onSignOut}
        />
        <main className="container mx-auto px-4 pb-16 pt-24 md:pt-28">
          <div className="mx-auto max-w-5xl">
            <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-primary">
              {filters.listingType === "rent" ? "Rent" : "Buy"} properties
            </p>
            <h1 className="mb-6 text-3xl font-bold text-foreground md:text-4xl">
              Property search results
            </h1>

            <div className="mb-6 rounded-2xl bg-card p-4 shadow-card md:p-6">
              <label className="relative block">
                <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  aria-label="Search by location or property"
                  placeholder="Search by location or property"
                  value={filters.location}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      location: event.target.value,
                    }))
                  }
                  className="h-12 pl-10"
                />
              </label>

              <div className="mt-4">
                <Button
                  type="button"
                  variant="outline"
                  aria-expanded={filtersOpen}
                  aria-controls="property-search-filters"
                  onClick={() => setFiltersOpen((open) => !open)}
                  className="gap-2"
                >
                  Filters
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${filtersOpen ? "rotate-180" : ""}`}
                  />
                </Button>

                {filtersOpen && (
                  <div
                    id="property-search-filters"
                    className="mt-4 grid gap-6 rounded-xl border border-border/60 bg-background p-4 md:grid-cols-3 md:p-5"
                  >
                    {renderRange("Price", "minPrice", "maxPrice")}
                    {renderRange("Living area (sqm)", "minSize", "maxSize", "any")}
                    {renderRange("Rooms", "minRooms", "maxRooms")}
                  </div>
                )}
              </div>
            </div>

            <FeaturedProperties
              session={session}
              onAuthenticated={onAuthenticated}
              filters={filters}
            />
          </div>
        </main>
        <Footer />
      </div>
    </>
  );
};

export default PropertySearch;
