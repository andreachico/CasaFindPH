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
  onViewDetails?: (id: string) => void;
  session?: AuthSession | null;
  onAuthenticated?: (session: AuthSession) => void;
  onAuthRequired?: () => void;
  onSavedChange?: (propertyId: string, isSaved: boolean) => void;
}

const PropertyCard = ({ property, onViewDetails, session = null, onAuthenticated, onAuthRequired, onSavedChange }: PropertyCardProps) => {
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
    <div className="group bg-card rounded-2xl overflow-hidden shadow-card hover:shadow-card-hover transition-all duration-500 hover:-translate-y-2 h-full flex flex-col">
      {/* Image Container */}
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={imageSrc}
          alt={property.title}
          onError={handleImageError}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        
        {/* Overlay Gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        
        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex gap-2">
          {property.isFeatured && (
            <Badge className="bg-accent text-accent-foreground border-0">
              Featured
            </Badge>
          )}
          {property.isVerified && (
            <Badge variant="secondary" className="gap-1 bg-card/90 backdrop-blur-sm">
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
          className="absolute top-3 right-3 p-2 rounded-full bg-card/90 backdrop-blur-sm shadow-md hover:bg-card transition-all duration-300 hover:scale-110"
          disabled={saving}
        >
          <Heart
            className={`h-5 w-5 transition-colors ${
              isLiked ? "fill-accent text-accent" : "text-muted-foreground"
            }`}
          />
        </button>

        {/* Price Tag */}
        <div className="absolute bottom-3 left-3">
          <div className="bg-card/95 backdrop-blur-sm rounded-lg px-3 py-1.5 shadow-md">
            <span className="text-lg font-bold text-foreground">
              {formatPrice(property.price)}
            </span>
            {property.priceType === "rent" && (
              <span className="text-sm text-muted-foreground">/mo</span>
            )}
          </div>
          {onAuthenticated && (
            <AuthModal
              open={authOpen}
              onOpenChange={setAuthOpen}
              onAuthenticated={onAuthenticated}
            />
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-5 flex flex-col flex-1">
        {/* Property Type */}
        <p className="text-xs font-medium text-primary uppercase tracking-wider mb-2">
          {property.propertyType}
        </p>

        {/* Title */}
        <h3 className="text-lg font-bold text-foreground mb-2 line-clamp-1 group-hover:text-primary transition-colors">
          {property.title}
        </h3>

        {/* Location */}
        <div className="flex items-center gap-1.5 text-muted-foreground mb-4">
          <MapPin className="h-4 w-4 flex-shrink-0" />
          <span className="text-sm line-clamp-1">{property.location}</span>
        </div>

        {/* Features */}
        <div className="flex items-center gap-4 mb-4 pb-4 border-b border-border/50">
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Bed className="h-4 w-4" />
            <span>{property.bedrooms}</span>
          </div>
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Bath className="h-4 w-4" />
            <span>{property.bathrooms}</span>
          </div>
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Square className="h-4 w-4" />
            <span>{property.area} sqm</span>
          </div>
        </div>

        {/* Agent & CTA */}
        <div className="flex items-center justify-between mt-auto">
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
        </div>
      </div>
    </div>
  );
};

export default PropertyCard;
