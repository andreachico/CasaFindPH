import { Button } from "@/components/ui/button";
import Header from "@/components/Header";
import PropertyCard, { Property } from "@/components/PropertyCard";
import { getSavedProperties } from "@/lib/auth";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { AuthSession } from "@/lib/auth";

const propertyTypeLabels: Record<
  "condo" | "house" | "townhouse" | "apartment" | "commercial" | "land",
  string
> = {
  condo: "Condominium",
  house: "House & Lot",
  townhouse: "Townhouse",
  apartment: "Apartment",
  commercial: "Commercial",
  land: "Land",
};

interface AccountPageProps {
  session: AuthSession | null;
  onAuthenticated: (session: AuthSession) => void;
  onSignOut: () => void;
}

const AccountPage = ({ session, onAuthenticated, onSignOut }: AccountPageProps) => {
  const navigate = useNavigate();
  const [savedProperties, setSavedProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!session) return;
    let active = true;
    setLoading(true);
    getSavedProperties(session)
      .then((items) => {
        if (!active) return;
        setSavedProperties(items.map((item) => ({
          id: String(item.id),
          title: item.title,
          price: Number(item.price ?? 0),
          priceType: item.listingType,
          location: item.address || "Philippines",
          bedrooms: Number(item.roomCount ?? 0),
          bathrooms: Number(item.bathroomCount ?? 0),
          area: Number(item.propertySize ?? item.lotSize ?? 0),
          image: item.imageUrl || item.detailImageUrl || "",
          propertyType: propertyTypeLabels[item.propertyType] ?? "House & Lot",
          isVerified: false,
          isFeatured: false,
          agent: { name: "CasaFind", role: "Listing" },
        })));
      })
      .catch(() => {
        if (active) setSavedProperties([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [session]);

  if (!session) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header session={session} onAuthenticated={onAuthenticated} onSignOut={onSignOut} />
      <div className="px-4 pb-16 pt-28 md:pt-32">
        <div className="relative mx-auto max-w-3xl overflow-hidden rounded-2xl border border-primary-foreground/10 bg-gradient-hero p-8 text-primary-foreground shadow-lg">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary-foreground/80">Account</p>
            <h1 className="mt-2 text-3xl font-bold text-primary-foreground">
              {session.user.firstName} {session.user.lastName}
            </h1>
          </div>
          <Button
            variant="outline"
            onClick={onSignOut}
            className="border-primary-foreground/30 bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20 hover:text-primary-foreground"
          >
            Sign Out
          </Button>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-primary-foreground/10 bg-primary-foreground/5 p-4">
            <p className="text-sm text-primary-foreground/70">Email</p>
            <p className="mt-2 text-base font-medium text-primary-foreground">{session.user.email}</p>
          </div>
          <div className="rounded-xl border border-primary-foreground/10 bg-primary-foreground/5 p-4">
            <p className="text-sm text-primary-foreground/70">Role</p>
            <p className="mt-2 text-base font-medium text-primary-foreground">{session.user.role}</p>
          </div>
        </div>

        <section className="mt-8">
          <h2 className="mb-4 text-xl font-bold text-primary-foreground">Saved homes</h2>
          {loading && (
            <div className="rounded-xl border border-dashed border-primary-foreground/20 bg-primary-foreground/5 p-6 text-sm text-primary-foreground/70">
              Loading saved homes...
            </div>
          )}
          {!loading && savedProperties.length === 0 && (
            <div className="rounded-xl border border-dashed border-primary-foreground/20 bg-primary-foreground/5 p-6 text-sm text-primary-foreground/70">
              You haven&apos;t saved any homes yet.
            </div>
          )}
          {!loading && savedProperties.length > 0 && (
            <div className="grid gap-6 md:grid-cols-2">
              {savedProperties.map((property) => (
                <PropertyCard
                  key={property.id}
                  property={property}
                  session={session}
                  onAuthenticated={onAuthenticated}
                  onViewDetails={(id) => navigate(`/property/${id}`)}
                  onSavedChange={(propertyId, isSaved) => {
                    if (!isSaved) {
                      setSavedProperties((items) => items.filter((item) => item.id !== propertyId));
                    }
                  }}
                />
              ))}
            </div>
          )}
        </section>
        </div>
      </div>
    </div>
  );
};

export default AccountPage;
