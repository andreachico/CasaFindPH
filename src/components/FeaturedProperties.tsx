import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import PropertyCard, { Property } from "./PropertyCard";
import { Button } from "@/components/ui/button";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  CmsProperty,
  PROPERTY_SELECT,
  mapCmsProperty,
} from "@/lib/properties";
import type { AuthSession } from "@/lib/auth";
import type { PropertySearchFilters } from "@/components/SearchBar";

const PAGE_SIZE = 12;

interface FeaturedPropertiesProps {
  session: AuthSession | null;
  onAuthenticated: (session: AuthSession) => void;
  onAuthRequired?: () => void;
  filters?: PropertySearchFilters | null;
  layout?: "featured" | "search";
}

const FeaturedProperties = ({
  session,
  onAuthenticated,
  onAuthRequired,
  filters,
  layout = "featured",
}: FeaturedPropertiesProps) => {
  const navigate = useNavigate();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortOrder, setSortOrder] = useState("recommended");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;

    const loadProperties = async () => {
      try {
        const { data, error } = await supabase
          .from("properties")
          .select(PROPERTY_SELECT)
          .order("created_at", { ascending: false });

        if (error) {
          throw error;
        }

        if (!active) return;

        const rows = (data ?? []) as CmsProperty[];
        const formatted = rows.map((item, index) =>
          mapCmsProperty(item, index)
        );

        setProperties(formatted);
      } catch (error) {
        console.error("Failed to load properties from Supabase", error);
        if (active) {
          setProperties([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadProperties();

    return () => {
      active = false;
    };
  }, []);

  const filteredProperties = useMemo(() => {
    if (!filters) return properties;

    const propertyTypeLabels: Record<string, string> = {
      condo: "Condominium",
      house: "House & Lot",
      townhouse: "Townhouse",
      apartment: "Apartment",
      commercial: "Commercial",
      land: "Land",
    };

    const matchesRange = (
      value: number | null,
      minimum: number | null,
      maximum: number | null,
    ) =>
      (minimum === null || (value !== null && value >= minimum)) &&
      (maximum === null || (value !== null && value <= maximum));

    return properties.filter((property) => {
      const listingMatches =
        filters.listingType === "rent"
          ? property.priceType === "rent"
          : property.priceType === "sale";
      const typeMatches =
        !filters.propertyType ||
        property.propertyType === propertyTypeLabels[filters.propertyType];
      const locationMatches =
        !filters.location ||
        property.location.toLowerCase().includes(filters.location.toLowerCase()) ||
        property.title.toLowerCase().includes(filters.location.toLowerCase());
      const priceMatches = matchesRange(
        property.price,
        filters.minPrice,
        filters.maxPrice,
      );
      const sizeMatches = matchesRange(
        property.livingArea,
        filters.minSize,
        filters.maxSize,
      );
      const roomMatches = matchesRange(
        property.bedrooms,
        filters.minRooms,
        filters.maxRooms,
      );
      return (
        listingMatches &&
        typeMatches &&
        locationMatches &&
        priceMatches &&
        sizeMatches &&
        roomMatches
      );
    });
  }, [filters, properties]);

  const sortedProperties = useMemo(() => {
    if (sortOrder === "price-asc") {
      return [...filteredProperties].sort((a, b) => a.price - b.price);
    }
    if (sortOrder === "price-desc") {
      return [...filteredProperties].sort((a, b) => b.price - a.price);
    }
    return filteredProperties;
  }, [filteredProperties, sortOrder]);

  const pageCount = Math.max(1, Math.ceil(sortedProperties.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const paginatedProperties = sortedProperties.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  useEffect(() => {
    setPage(1);
  }, [filters, sortOrder]);

  const handleViewDetails = (id: string) => {
    navigate(`/property/${id}`);
  };

  return (
    <section
      id="property-results"
      className={layout === "search" ? "w-full bg-background" : "scroll-mt-20 bg-background py-20"}
    >
      <div className={layout === "search" ? "w-full" : "container mx-auto px-4"}>
        {layout === "search" ? (
          <div className="mb-5 flex items-center justify-between gap-4">
            <p className="text-sm font-medium text-foreground">
              {loading ? "Loading properties..." : `${filteredProperties.length} properties`}
            </p>
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="hidden sm:inline">Sort:</span>
              <select
                aria-label="Sort properties"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
                className="rounded-md border-0 bg-transparent py-2 pl-1 pr-7 text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="recommended">Recommended</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </label>
          </div>
        ) : (
          <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-primary">
                Featured Listings
              </p>
              <h2 className="text-3xl font-bold text-foreground md:text-4xl">
                Property Results
              </h2>
            </div>
            <Button variant="outline" className="gap-2 self-start md:self-auto">
              View All Properties
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        )}

        {loading && (
          <div className="rounded-2xl border border-dashed border-border/60 bg-card/30 p-10 text-center text-sm text-muted-foreground">
            Loading properties...
          </div>
        )}

        {!loading && filteredProperties.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border/60 bg-card/30 p-10 text-center text-sm text-muted-foreground">
            No properties match your search. Try adjusting the filters.
          </div>
        )}

        {!loading && sortedProperties.length > 0 && (
          <div className={`grid grid-cols-1 sm:grid-cols-2 ${
            layout === "search" ? "md:grid-cols-3" : "lg:grid-cols-4"
          } ${
            layout === "search" ? "gap-4" : "gap-8"
          }`}>
            {paginatedProperties.map((property, index) => (
              <div
                key={property.id}
                className="animate-fade-in-up h-full"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <PropertyCard
                  property={property}
                  compact={layout === "search"}
                  onViewDetails={handleViewDetails}
                  session={session}
                  onAuthenticated={onAuthenticated}
                  onAuthRequired={onAuthRequired}
                />
              </div>
            ))}
          </div>
        )}

        {!loading && pageCount > 1 && (
          <nav
            className="mt-8 flex items-center justify-center gap-2"
            aria-label="Property listing pages"
          >
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous page"
              disabled={currentPage === 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            {Array.from({ length: pageCount }, (_, index) => index + 1).map(
              (pageNumber) => (
                <Button
                  key={pageNumber}
                  variant={pageNumber === currentPage ? "default" : "outline"}
                  size="icon"
                  aria-label={`Page ${pageNumber}`}
                  aria-current={pageNumber === currentPage ? "page" : undefined}
                  onClick={() => setPage(pageNumber)}
                >
                  {pageNumber}
                </Button>
              ),
            )}
            <Button
              variant="outline"
              size="icon"
              aria-label="Next page"
              disabled={currentPage === pageCount}
              onClick={() =>
                setPage((current) => Math.min(pageCount, current + 1))
              }
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </nav>
        )}
      </div>
    </section>
  );
};

export default FeaturedProperties;
