import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import PropertyCard, { Property } from "./PropertyCard";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  CmsProperty,
  PROPERTY_SELECT,
  mapCmsProperty,
} from "@/lib/properties";
import type { AuthSession } from "@/lib/auth";
import type { SearchFilters } from "@/components/SearchBar";

interface FeaturedPropertiesProps {
  session: AuthSession | null;
  onAuthenticated: (session: AuthSession) => void;
  onAuthRequired?: () => void;
  filters?: SearchFilters | null;
}

const FeaturedProperties = ({ session, onAuthenticated, onAuthRequired, filters }: FeaturedPropertiesProps) => {
  const navigate = useNavigate();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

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

    const matchesPrice = (price: number) =>
      price >= (filters.minPrice ?? 0) &&
      (filters.maxPrice >= 100_000_000
        ? true
        : price <= filters.maxPrice);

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
      return listingMatches && typeMatches && locationMatches && matchesPrice(property.price);
    });
  }, [filters, properties]);

  const handleViewDetails = (id: string) => {
    navigate(`/property/${id}`);
  };

  return (
    <section id="property-results" className="scroll-mt-20 py-20 bg-background">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-sm font-semibold text-primary uppercase tracking-wider mb-3">
              Search Listings
            </p>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground">
              Property Results
            </h2>
          </div>
          <Button variant="outline" className="gap-2 self-start md:self-auto">
            View All Properties
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>

        {loading && (
          <div className="rounded-2xl border border-dashed border-border/60 bg-card/30 p-10 text-center text-sm text-muted-foreground">
            Loading properties...
          </div>
        )}

        {!loading && filteredProperties.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border/60 bg-card/30 p-10 text-center text-sm text-muted-foreground">
            No properties are available yet. Add listings in the CMS to populate this section.
          </div>
        )}

        {!loading && filteredProperties.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredProperties.map((property, index) => (
              <div
                key={property.id}
                className="animate-fade-in-up h-full"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <PropertyCard
                  property={property}
                  onViewDetails={handleViewDetails}
                  session={session}
                  onAuthenticated={onAuthenticated}
                  onAuthRequired={onAuthRequired}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default FeaturedProperties;
