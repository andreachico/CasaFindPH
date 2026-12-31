import { useState } from "react";
import { Search, MapPin, Building2, Banknote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface SearchBarProps {
  onSearch?: (filters: SearchFilters) => void;
}

export interface SearchFilters {
  location: string;
  propertyType: string;
  minPrice: number;
  maxPrice: number;
  listingType: string;
}

const MIN_PRICE = 0;
const MAX_PRICE = 100_000_000;

const SearchBar = ({ onSearch }: SearchBarProps) => {
  const [filters, setFilters] = useState<SearchFilters>({
    location: "",
    propertyType: "",
    minPrice: MIN_PRICE,
    maxPrice: MAX_PRICE,
    listingType: "buy",
  });
  const [fromDraft, setFromDraft] = useState("0");
  const [toDraft, setToDraft] = useState("");

  const handleSearch = () => {
    const minPrice = Math.min(
      MAX_PRICE,
      Math.max(MIN_PRICE, Number(fromDraft) || MIN_PRICE),
    );
    const maxPrice = toDraft.trim()
      ? Math.min(
          MAX_PRICE,
          Math.max(MIN_PRICE, Number(toDraft)),
        )
      : MAX_PRICE;
    const normalizedMax = Math.max(minPrice, maxPrice);
    const normalizedFilters = {
      ...filters,
      minPrice,
      maxPrice: normalizedMax,
    };

    setFromDraft(String(minPrice));
    setToDraft(normalizedMax === MAX_PRICE ? "" : String(normalizedMax));
    setFilters(normalizedFilters);
    onSearch?.(normalizedFilters);
  };

  return (
    <div className="w-full max-w-5xl mx-auto">
      {/* Listing Type Tabs */}
      <div className="flex gap-1 mb-4">
        {["buy", "rent"].map((type) => (
          <button
            key={type}
            onClick={() => setFilters({ ...filters, listingType: type })}
            className={`px-6 py-2 rounded-t-lg font-semibold text-sm transition-all duration-300 ${
              filters.listingType === type
                ? "bg-card text-foreground shadow-card"
                : "bg-card/50 text-muted-foreground hover:bg-card/80"
            }`}
          >
            {type === "buy" ? "Buy" : "Rent"}
          </button>
        ))}
      </div>

      {/* Search Form */}
      <div className="bg-card rounded-2xl shadow-card-hover p-4 md:p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Location */}
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Location (e.g., Makati, BGC)"
              value={filters.location}
              onChange={(e) => setFilters({ ...filters, location: e.target.value })}
              className="pl-10 h-12 border-border/50 focus:border-primary"
            />
          </div>

          {/* Property Type */}
          <div className="relative">
            <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground z-10" />
            <Select
              value={filters.propertyType}
              onValueChange={(value) => setFilters({ ...filters, propertyType: value })}
            >
              <SelectTrigger className="pl-10 h-12 border-border/50">
                <SelectValue placeholder="Property Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="condo">Condominium</SelectItem>
                <SelectItem value="house">House & Lot</SelectItem>
                <SelectItem value="townhouse">Townhouse</SelectItem>
                <SelectItem value="apartment">Apartment</SelectItem>
                <SelectItem value="commercial">Commercial</SelectItem>
                <SelectItem value="land">Land</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Price Range */}
          <div className="grid grid-cols-2 gap-2">
            <div className="relative">
              <Banknote className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <span className="absolute left-9 top-1.5 text-[10px] font-medium text-muted-foreground">
                From
              </span>
              <Input
                aria-label="Minimum price"
                type="text"
                inputMode="numeric"
                value={fromDraft}
                onChange={(event) => {
                  const rawValue = event.target.value.replace(/[^\d]/g, "");
                  setFromDraft(rawValue);
                  if (!rawValue) return;

                  const value = Math.min(MAX_PRICE, Number(rawValue));
                  setFilters((current) => ({
                    ...current,
                    minPrice: value,
                    maxPrice: Math.max(value, current.maxPrice),
                  }));
                }}
                onBlur={() => {
                  const value = Math.min(
                    MAX_PRICE,
                    Math.max(MIN_PRICE, Number(fromDraft) || MIN_PRICE),
                  );
                  setFromDraft(String(value));
                  setFilters((current) => {
                    const maxPrice = Math.max(value, current.maxPrice);
                    return { ...current, minPrice: value, maxPrice };
                  });
                }}
                className="h-12 pl-9 pt-4 border-border/50 focus:border-primary"
              />
            </div>
            <div className="relative">
              <span className="absolute left-3 top-1.5 text-[10px] font-medium text-muted-foreground">
                To
              </span>
              <Input
                aria-label="Maximum price"
                type="text"
                inputMode="numeric"
                value={toDraft}
                placeholder="Any"
                onChange={(event) => {
                  const rawValue = event.target.value.replace(/[^\d]/g, "");
                  setToDraft(rawValue);
                  if (!rawValue) {
                    setFilters((current) => ({
                      ...current,
                      maxPrice: MAX_PRICE,
                    }));
                    return;
                  }

                  const value = Math.min(MAX_PRICE, Number(rawValue));
                  setFilters((current) => ({
                    ...current,
                    maxPrice: value,
                    minPrice: Math.min(current.minPrice, value),
                  }));
                }}
                onBlur={() => {
                  if (!toDraft.trim()) {
                    setFilters((current) => ({
                      ...current,
                      maxPrice: MAX_PRICE,
                    }));
                    return;
                  }

                  const value = Math.min(
                    MAX_PRICE,
                    Math.max(MIN_PRICE, Number(toDraft)),
                  );
                  const normalizedValue = Math.max(value, filters.minPrice);
                  setToDraft(normalizedValue === MAX_PRICE ? "" : String(normalizedValue));
                  setFilters((current) => ({
                    ...current,
                    maxPrice: normalizedValue,
                  }));
                }}
                className="h-12 px-3 pt-4 border-border/50 focus:border-primary"
              />
            </div>
          </div>

          {/* Search Button */}
          <Button
            onClick={handleSearch}
            size="lg"
            className="h-12 gap-2"
          >
            <Search className="h-5 w-5" />
            Search
          </Button>
        </div>
      </div>
    </div>
  );
};

export default SearchBar;
