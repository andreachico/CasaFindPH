import { useState } from "react";
import {
  ChevronDown,
  MapPin,
  X,
} from "lucide-react";
import { Helmet } from "react-helmet-async";
import { useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import FeaturedProperties from "@/components/FeaturedProperties";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
type OpenFilter = "price" | "beds" | "area" | null;

const propertyTypeLabels: Record<string, string> = {
  condo: "Condos",
  house: "Houses",
  townhouse: "Townhouses",
  apartment: "Apartments",
  commercial: "Commercial properties",
  land: "Land",
};

const parseRangeValue = (value: string) => {
  if (!value) return null;
  const parsedValue = Number(value);
  return Number.isFinite(parsedValue) ? parsedValue : null;
};

const formatPrice = (price: number) =>
  price >= 1000 ? `₱${Math.round(price / 1000)}K` : `₱${price}`;

const formatRange = (
  minimum: number | null,
  maximum: number | null,
  formatValue: (value: number) => string,
) => {
  if (minimum !== null && maximum !== null) {
    if (minimum === maximum) return formatValue(minimum);
    return `${formatValue(minimum)}–${formatValue(maximum)}`;
  }
  if (minimum !== null) return `${formatValue(minimum)}+`;
  if (maximum !== null) return `Up to ${formatValue(maximum)}`;
  return null;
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
  const [openFilter, setOpenFilter] = useState<OpenFilter>(null);

  const updateRange = (key: RangeKey, value: string) => {
    setFilters((current) => ({ ...current, [key]: parseRangeValue(value) }));
  };

  const clearRange = (minimum: RangeKey, maximum: RangeKey) => {
    setFilters((current) => ({ ...current, [minimum]: null, [maximum]: null }));
  };

  const renderRangePopover = (
    title: string,
    minimum: RangeKey,
    maximum: RangeKey,
    step = "1",
    placeholderUnit = "",
  ) => (
    <div className="absolute left-0 top-full z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-card p-4 shadow-xl">
      <fieldset>
        <legend className="mb-3 text-sm font-semibold text-foreground">
          {title}
        </legend>
        <div className="grid grid-cols-2 gap-2">
          <label>
            <span className="sr-only">{title} minimum</span>
            <Input
              type="number"
              min="0"
              step={step}
              placeholder={`Min${placeholderUnit}`}
              value={filters[minimum] ?? ""}
              onChange={(event) => updateRange(minimum, event.target.value)}
              className="h-10 text-sm"
            />
          </label>
          <label>
            <span className="sr-only">{title} maximum</span>
            <Input
              type="number"
              min="0"
              step={step}
              placeholder={`Max${placeholderUnit}`}
              value={filters[maximum] ?? ""}
              onChange={(event) => updateRange(maximum, event.target.value)}
              className="h-10 text-sm"
            />
          </label>
        </div>
      </fieldset>
      <div className="mt-4 flex justify-between gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => clearRange(minimum, maximum)}
        >
          Reset
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={() => setOpenFilter(null)}
        >
          Apply
        </Button>
      </div>
    </div>
  );

  const activeChips = [
    formatRange(filters.minPrice, filters.maxPrice, formatPrice)
      ? {
          key: "price",
          label: formatRange(filters.minPrice, filters.maxPrice, formatPrice)!,
          clear: () => clearRange("minPrice", "maxPrice"),
        }
      : null,
    formatRange(
      filters.minRooms,
      filters.maxRooms,
      (rooms) => String(rooms),
    )
      ? {
          key: "beds",
          label: `${formatRange(filters.minRooms, filters.maxRooms, (rooms) => String(rooms))} ${
            filters.minRooms === filters.maxRooms ? "bedrooms" : "beds"
          }`,
          clear: () => clearRange("minRooms", "maxRooms"),
        }
      : null,
    formatRange(filters.minSize, filters.maxSize, (size) => `${size}`)
      ? {
          key: "size",
          label: `${formatRange(filters.minSize, filters.maxSize, (size) => `${size}`)} sqm`,
          clear: () => clearRange("minSize", "maxSize"),
        }
      : null,
  ].filter((chip): chip is NonNullable<typeof chip> => chip !== null);

  const heading = `${propertyTypeLabels[filters.propertyType] ?? "Properties"} for ${
    filters.listingType === "rent" ? "rent" : "sale"
  }${filters.location.trim() ? ` in ${filters.location.trim()}` : ""}`;

  return (
    <>
      <Helmet>
        <title>{heading} | CasaFindPH</title>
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
        <main className="container mx-auto max-w-7xl px-4 pb-16 pt-24 md:pt-28">
          <h1 className="mb-5 text-2xl font-bold text-foreground md:text-3xl">
            {heading}
          </h1>

          <div className="rounded-xl border border-border/70 bg-card p-3 shadow-sm">
            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-[minmax(140px,200px)_80px_130px_85px_85px_115px]">
              <label className="relative block min-w-0">
                <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  aria-label="Search by location or property"
                  placeholder="City, neighborhood, or building"
                  value={filters.location}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      location: event.target.value,
                    }))
                  }
                  className="h-11 border-border/70 pl-9 text-sm"
                />
              </label>

              <Select
                value={filters.listingType}
                onValueChange={(listingType) =>
                  setFilters((current) => ({ ...current, listingType }))
                }
              >
                <SelectTrigger
                  aria-label="Listing type"
                  className="h-12 text-foreground [&>svg]:h-5 [&>svg]:w-5"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="rent">Rent</SelectItem>
                  <SelectItem value="buy">Buy</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={filters.propertyType || "any"}
                onValueChange={(propertyType) =>
                  setFilters((current) => ({
                    ...current,
                    propertyType: propertyType === "any" ? "" : propertyType,
                  }))
                }
              >
                <SelectTrigger
                  aria-label="Property type"
                  className="h-12 text-foreground [&>svg]:h-5 [&>svg]:w-5"
                >
                  <SelectValue placeholder="Property type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any type</SelectItem>
                  <SelectItem value="condo">Condominium</SelectItem>
                  <SelectItem value="house">House &amp; Lot</SelectItem>
                  <SelectItem value="townhouse">Townhouse</SelectItem>
                  <SelectItem value="apartment">Apartment</SelectItem>
                  <SelectItem value="commercial">Commercial</SelectItem>
                  <SelectItem value="land">Land</SelectItem>
                </SelectContent>
              </Select>

              <div className="relative">
                <Button
                  type="button"
                  variant="outline"
                  aria-expanded={openFilter === "price"}
                  onClick={() =>
                    setOpenFilter((open) => (open === "price" ? null : "price"))
                  }
                  className="h-12 w-full justify-between gap-2 border-border/70 font-normal text-foreground"
                >
                  Price <ChevronDown className="h-5 w-5 opacity-60" />
                </Button>
                {openFilter === "price" &&
                  renderRangePopover("Price (₱)", "minPrice", "maxPrice", "1", " ₱")}
              </div>

              <div className="relative">
                <Button
                  type="button"
                  variant="outline"
                  aria-expanded={openFilter === "beds"}
                  onClick={() =>
                    setOpenFilter((open) => (open === "beds" ? null : "beds"))
                  }
                  className="h-12 w-full justify-between gap-2 border-border/70 font-normal text-foreground"
                >
                  Beds <ChevronDown className="h-5 w-5 opacity-60" />
                </Button>
                {openFilter === "beds" &&
                  renderRangePopover("Bedrooms", "minRooms", "maxRooms")}
              </div>

              <div className="relative">
                <Button
                  type="button"
                  variant="outline"
                  aria-expanded={openFilter === "area"}
                  onClick={() =>
                    setOpenFilter((open) => (open === "area" ? null : "area"))
                  }
                  className="h-12 w-full justify-between gap-2 border-border/70 font-normal text-foreground"
                >
                  Living area
                  <ChevronDown className="h-5 w-5 opacity-60" />
                </Button>
                {openFilter === "area" &&
                  renderRangePopover(
                    "Living area (sqm)",
                    "minSize",
                    "maxSize",
                    "any",
                    " sqm",
                  )}
              </div>
            </div>

            {activeChips.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {activeChips.map((chip) => (
                  <span
                    key={chip.key}
                    className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
                  >
                    {chip.label}
                    <button
                      type="button"
                      aria-label={`Remove ${chip.label} filter`}
                      onClick={chip.clear}
                      className="rounded-full hover:bg-primary/10"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6">
            <FeaturedProperties
              session={session}
              onAuthenticated={onAuthenticated}
              filters={filters}
              layout="search"
            />
          </div>
        </main>
        <Footer />
      </div>
    </>
  );
};

export default PropertySearch;
