import os

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from models import AgentProfile, Base

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL environment variable is required.")

SAMPLE_PROFILES = [
    {
        "slug": "maria-santos",
        "display_name": "Maria Santos",
        "title": "Real Estate Broker",
        "agency": "Sample Realty Manila",
        "location": "Makati, Metro Manila",
        "bio": "Fictional sample profile showcasing residential and condominium guidance.",
        "specialties": ["Residential", "Condominium", "Investment"],
        "experience_years": 9,
        "listing_count": 120,
        "rating": 4.9,
        "review_count": 124,
        "is_featured": True,
        "sort_order": 1,
    },
    {
        "slug": "carlos-reyes",
        "display_name": "Carlos Reyes",
        "title": "Real Estate Salesperson",
        "agency": "Sample Urban Homes",
        "location": "Quezon City, Metro Manila",
        "bio": "Fictional sample profile focused on first-time buyers and city homes.",
        "specialties": ["Residential", "First-time Buyers"],
        "experience_years": 5,
        "listing_count": 85,
        "rating": 4.8,
        "review_count": 89,
        "is_featured": False,
        "sort_order": 2,
    },
    {
        "slug": "angela-cruz",
        "display_name": "Angela Cruz",
        "title": "Real Estate Broker",
        "agency": "Sample Vista Realty",
        "location": "Taguig, Metro Manila",
        "bio": "Fictional sample profile highlighting condominium and family-home services.",
        "specialties": ["Condominium", "Residential"],
        "experience_years": 8,
        "listing_count": 72,
        "rating": 4.7,
        "review_count": 67,
        "is_featured": False,
        "sort_order": 3,
    },
    {
        "slug": "david-garcia",
        "display_name": "David Garcia",
        "title": "Real Estate Agent",
        "agency": "Sample City Homes",
        "location": "Pasig, Metro Manila",
        "bio": "Fictional sample profile showcasing practical home-search support.",
        "specialties": ["Residential", "Townhouse"],
        "experience_years": 6,
        "listing_count": 60,
        "rating": 4.8,
        "review_count": 73,
        "is_featured": False,
        "sort_order": 4,
    },
    {
        "slug": "elena-villanueva",
        "display_name": "Elena Villanueva",
        "title": "Property Consultant",
        "agency": "Sample Key Properties",
        "location": "Cebu City, Cebu",
        "bio": "Fictional sample profile focused on residential properties and relocation.",
        "specialties": ["Residential", "Relocation"],
        "experience_years": 7,
        "listing_count": 54,
        "rating": 4.8,
        "review_count": 58,
        "is_featured": False,
        "sort_order": 5,
    },
    {
        "slug": "miguel-torres",
        "display_name": "Miguel Torres",
        "title": "Real Estate Salesperson",
        "agency": "Sample Harbor Realty",
        "location": "Davao City, Davao del Sur",
        "bio": "Fictional sample profile for city homes and investment-property searches.",
        "specialties": ["Residential", "Investment"],
        "experience_years": 4,
        "listing_count": 43,
        "rating": 4.6,
        "review_count": 41,
        "is_featured": False,
        "sort_order": 6,
    },
    {
        "slug": "sofia-mercado",
        "display_name": "Sofia Mercado",
        "title": "Property Consultant",
        "agency": "Sample Garden Realty",
        "location": "Iloilo City, Iloilo",
        "bio": "Fictional sample profile featuring house-and-lot and condo searches.",
        "specialties": ["House & Lot", "Condominium"],
        "experience_years": 6,
        "listing_count": 49,
        "rating": 4.9,
        "review_count": 52,
        "is_featured": False,
        "sort_order": 7,
    },
    {
        "slug": "rafael-dizon",
        "display_name": "Rafael Dizon",
        "title": "Real Estate Agent",
        "agency": "Sample North Homes",
        "location": "Angeles City, Pampanga",
        "bio": "Fictional sample profile for residential and townhouse listings.",
        "specialties": ["Residential", "Townhouse"],
        "experience_years": 5,
        "listing_count": 38,
        "rating": 4.7,
        "review_count": 36,
        "is_featured": False,
        "sort_order": 8,
    },
    {
        "slug": "camille-navarro",
        "display_name": "Camille Navarro",
        "title": "Property Consultant",
        "agency": "Sample Coastline Realty",
        "location": "Bacolod City, Negros Occidental",
        "bio": "Fictional sample profile highlighting condominium and residential searches.",
        "specialties": ["Condominium", "Residential"],
        "experience_years": 3,
        "listing_count": 31,
        "rating": 4.6,
        "review_count": 29,
        "is_featured": False,
        "sort_order": 9,
    },
    {
        "slug": "gabriel-bautista",
        "display_name": "Gabriel Bautista",
        "title": "Real Estate Salesperson",
        "agency": "Sample Central Properties",
        "location": "Cagayan de Oro, Misamis Oriental",
        "bio": "Fictional sample profile for residential and investment-property searches.",
        "specialties": ["Residential", "Investment"],
        "experience_years": 7,
        "listing_count": 46,
        "rating": 4.8,
        "review_count": 47,
        "is_featured": False,
        "sort_order": 10,
    },
]


def seed_agent_profiles():
    engine = create_engine(DATABASE_URL)
    Base.metadata.create_all(bind=engine)
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()
    try:
        existing_slugs = {
            slug for (slug,) in db.query(AgentProfile.slug).all()
        }
        added = 0
        for data in SAMPLE_PROFILES:
            if data["slug"] in existing_slugs:
                continue
            db.add(AgentProfile(**data, is_demo=True, is_published=True))
            added += 1
        db.commit()
        return added
    finally:
        db.close()
        engine.dispose()


if __name__ == "__main__":
    print(f"Added {seed_agent_profiles()} sample agent profiles.")
