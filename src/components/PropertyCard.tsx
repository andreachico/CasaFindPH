import { MapPin, Bed, Bath, Square, Heart, BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";

import { toast } from "sonner";
import { AuthModal } from "@/components/AuthModal";
import type { AuthSession } from "@/lib/auth";
import { getSavedProperties, saveProperty, unsaveProperty } from "@/lib/auth";

const fallbackImages = [
  "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1448630360428-65456885c650?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1555617117-08d6f4b4d9f4?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1200&q=80",
];

export interface Property {
  id: string;
  title: string;
  price: number;
  priceType: "sale" | "rent";
  location: string;
  bedrooms: number;
  bathrooms: number;
  area: number;
  livingArea: number | null;
  image: string;
  propertyType: string;
  isVerified: boolean;
  isFeatured?: boolean;
  agent: {
    name: string;
    role: string;
  };
}

interface PropertyCardProps {
  property: Property;
  compact?: boolean;
  onViewDetails?: (id: string) => void;
  session?: AuthSession | null;
  onAuthenticated?: (session: AuthSession) => void;
  onAuthRequired?: () => void;
  onSavedChange?: (propertyId: string, isSaved: boolean) => void;
}

const PropertyCard = ({ property, compact = false, onViewDetails, session = null, onAuthenticated, onAuthRequired, onSavedChange }: PropertyCardProps) => {
  const [isLiked, setIsLiked] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [imageSrc, setImageSrc] = useState(property.image || fallbackImages[0]);
  const [fallbackAttempt, setFallbackAttempt] = useState(0);

  useEffect(() => {
    setImageSrc(property.image || fallbackImages[0]);
    setFallbackAttempt(0);
  }, [property.id, property.image]);

  useEffect(() => {
    if (!session) {
      setIsLiked(false);
      return;
    }

    let active = true;
    getSavedProperties(session)
      .then((items) => {
        if (active) setIsLiked(items.some((item) => String(item.id) === String(property.id)));
      })
      .catch(() => {
        if (active) setIsLiked(false);
      });
    return () => {
      active = false;
    };
  }, [session, property.id]);

  const handleSavedToggle = async () => {
    if (!session) {
      toast.warning("Sign in to save homes");
      onAuthRequired?.();
      setAuthOpen(true);
      return;
    }
    if (saving) return;

    const previous = isLiked;
    setSaving(true);
    setIsLiked(!previous);
    try {
      if (previous) {
        await unsaveProperty(property.id, session);
      } else {
        await saveProperty(property.id, session);
      }
      onSavedChange?.(property.id, !previous);
    } catch (error) {
      setIsLiked(previous);
      toast.error(error instanceof Error ? error.message : "Unable to update saved homes.");
    } finally {
      setSaving(false);
    }
  };

  const handleImageError = () => {
    setFallbackAttempt((previous) => {
      const nextAttempt = previous + 1;
      const nextImage =
        nextAttempt < fallbackImages.length
          ? fallbackImages[nextAttempt]
          : fallbackImages[fallbackImages.length - 1];

      setImageSrc(nextImage);
      return nextAttempt;
    });
  };

  const formatPrice = (price: number) => {
    if (price >= 1000000) {
      return `₱${(price / 1000000).toFixed(1)}M`;
    }
    return `₱${price.toLocaleString()}`;
  };

  return (
    <div className={`group flex h-full flex-col overflow-hidden bg-card transition-all duration-300 ${
      compact
        ? "rounded-xl border border-border/70 hover:shadow-card"
        : "rounded-2xl shadow-card hover:shadow-card-hover hover:-translate-y-2"
    }`}>
      {/* Image Container */}
      <div className={`relative overflow-hidden ${compact ? "aspect-[8/5]" : "aspect-[4/3]"}`}>
        <img
          src={imageSrc}
          alt={property.title}
          onError={handleImageError}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        
        {/* Overlay Gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        
        {/* Top Badges */}
        <div className="absolute left-3 top-3 flex gap-2">
          {property.isFeatured && (
            <Badge className="bg-accent text-accent-foreground border-0">
              Featured
            </Badge>
          )}
          {property.isVerified && (
            <Badge variant="secondary" className={`gap-1 bg-card/90 backdrop-blur-sm ${compact ? "px-2 py-0.5 text-[10px]" : ""}`}>
              <BadgeCheck className="h-3 w-3 text-primary" />
              Verified
            </Badge>
          )}
        </div>

        {/* Like Button */}
        <button
          type="button"
          onClick={handleSavedToggle}
          aria-pressed={isLiked}
          title={isLiked ? "Remove from saved homes" : "Save home"}
          aria-label={isLiked ? "Remove from saved homes" : "Save home"}
          className={`absolute right-3 rounded-full bg-card/90 backdrop-blur-sm shadow-md transition-all duration-300 hover:scale-110 hover:bg-card ${
            compact ? "top-3 p-1.5" : "top-3 p-2"
          }`}
          disabled={saving}
        >
          <Heart
            className={`${compact ? "h-4 w-4" : "h-5 w-5"} transition-colors ${
              isLiked ? "fill-accent text-accent" : "text-muted-foreground"
            }`}
          />
        </button>

        {/* Price Tag */}
        {!compact && <div className="absolute bottom-3 left-3">
          <div className="bg-card/95 backdrop-blur-sm rounded-lg px-3 py-1.5 shadow-md">
            <span className="text-lg font-bold text-foreground">
              {formatPrice(property.price)}
            </span>
            {property.priceType === "rent" && (
              <span className="text-sm text-muted-foreground">/mo</span>
            )}
          </div>
        </div>}
      </div>

      {/* Content */}
      <div className={`flex flex-1 flex-col ${compact ? "p-3" : "p-5"}`}>
        {/* Property Type */}
        {!compact && (
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-primary">
            {property.propertyType}
          </p>
        )}

        {/* Title */}
        {compact ? (
          <button
            type="button"
            onClick={() => onViewDetails?.(property.id)}
            className="mb-1 truncate text-left text-sm font-semibold text-foreground transition-colors hover:text-primary"
          >
            {property.title}
          </button>
        ) : (
          <h3 className="mb-2 line-clamp-1 text-lg font-bold text-foreground transition-colors group-hover:text-primary">
            {property.title}
          </h3>
        )}

        {compact && (
          <p className="mb-1 text-sm font-bold text-foreground">
            {formatPrice(property.price)}
            {property.priceType === "rent" && (
              <span className="ml-1 text-xs font-normal text-muted-foreground">
                /month
              </span>
            )}
          </p>
        )}

        {/* Location */}
        <div className={`flex items-center gap-1.5 text-muted-foreground ${compact ? "mb-3" : "mb-4"}`}>
          <MapPin className="h-4 w-4 flex-shrink-0" />
          <span className={`line-clamp-1 ${compact ? "text-xs" : "text-sm"}`}>{property.location}</span>
        </div>

        {/* Features */}
        <div className={`flex items-center gap-3 text-muted-foreground ${
          compact ? "mt-auto text-[11px]" : "mb-4 border-b border-border/50 pb-4"
        }`}>
          <div className="flex items-center gap-1">
            <Bed className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
            <span>{compact ? `${property.bedrooms} beds` : property.bedrooms}</span>
          </div>
          <div className="flex items-center gap-1">
            <Bath className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
            <span>{compact ? `${property.bathrooms} baths` : property.bathrooms}</span>
          </div>
          <div className="flex items-center gap-1">
            <Square className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
            <span>{property.area} sqm</span>
          </div>
        </div>

        {/* Agent & CTA */}
        {!compact && <div className="mt-auto flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-foreground">{property.agent.name}</p>
            <p className="text-xs text-muted-foreground">{property.agent.role}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onViewDetails?.(property.id)}
          >
            View Details
          </Button>
        </div>}
      </div>
      {onAuthenticated && (
        <AuthModal
          open={authOpen}
          onOpenChange={setAuthOpen}
          onAuthenticated={onAuthenticated}
        />
      )}
    </div>
  );
};

export default PropertyCard;
