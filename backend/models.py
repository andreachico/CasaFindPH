from sqlalchemy import Column, Integer, String, Text, Enum, Date, Numeric, DateTime, Boolean, ForeignKey, Float, JSON, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
import enum
import uuid

Base = declarative_base()

class UserRoleEnum(enum.Enum):
    ADMIN = "ADMIN"
    LISTER = "LISTER"
    AGENT = "AGENT"
    OWNER = "OWNER"
    SEEKER = "SEEKER"

class User(Base):
    __tablename__ = "users"
    # The physical public.users table uses an auto-increment integer primary key
    # (nextval('users_id_seq')); the frontend/GraphQL layer treats user ids as
    # integers accordingly.
    id = Column(Integer, primary_key=True, autoincrement=True)
    first_name = Column(String(100), nullable=True)
    last_name = Column(String(100), nullable=True)
    birthday = Column(Date, nullable=True)
    address = Column(Text, nullable=True)
    contact_number = Column(String(20), nullable=True)
    email = Column(String(150), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(30), nullable=False, default="SEEKER")
    verified = Column(Boolean, nullable=False, default=False)
    verification_token = Column(String(64), nullable=True)

# `listing_type` is stored as a plain varchar in the existing casafind_db
# `properties` table (values: 'sale' / 'rent').

class Property(Base):
    """Shared properties table in the local casafind_db.

    Only the columns the website needs are mapped here. The physical table has
    additional nullable columns (address_id, status_id, etc.) which are left to
    their defaults so inserts still succeed.
    """
    __tablename__ = "properties"
    __table_args__ = {"extend_existing": True}
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    listing_type = Column(String(20), nullable=False, default="sale")
    property_type = Column(String(30), nullable=False, default="house")
    price = Column(Numeric(12, 2), nullable=False, default=0)
    room_count = Column(Integer, nullable=False, default=0)
    bathroom_count = Column(Integer, nullable=False, default=0)
    parking_count = Column(Integer, nullable=False, default=0)
    property_size = Column(Numeric(10, 2), nullable=True)
    lot_size = Column(Numeric(10, 2), nullable=True)
    image_url = Column(String(500), nullable=True)
    detail_image_url = Column(String(500), nullable=True)
    address = Column(Text, nullable=True)
    year_built = Column(Integer, nullable=True)
    furnishing = Column(String(30), nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now())


class SavedProperty(Base):
    __tablename__ = "saved_properties"

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        primary_key=True,
        nullable=False,
    )
    property_id = Column(
        UUID(as_uuid=True),
        ForeignKey("properties.id", ondelete="CASCADE"),
        primary_key=True,
        nullable=False,
    )
    created_at = Column(DateTime, nullable=False, server_default=func.now())

    user = relationship("User")
    property = relationship("Property")


class AgentProfile(Base):
    __tablename__ = "agent_profiles"

    id = Column(Integer, primary_key=True, autoincrement=True)
    slug = Column(String(140), nullable=False, unique=True, index=True)
    display_name = Column(String(100), nullable=False)
    title = Column(String(120), nullable=False)
    agency = Column(String(120), nullable=False)
    location = Column(String(120), nullable=False)
    bio = Column(Text, nullable=False)
    specialties = Column(JSON, nullable=False, default=list)
    experience_years = Column(Integer, nullable=False, default=0)
    listing_count = Column(Integer, nullable=False, default=0)
    rating = Column(Float, nullable=False, default=0)
    review_count = Column(Integer, nullable=False, default=0)
    avatar_url = Column(String(500), nullable=True)
    is_featured = Column(Boolean, nullable=False, default=False)
    is_published = Column(Boolean, nullable=False, default=True)
    is_demo = Column(Boolean, nullable=False, default=True)
    sort_order = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now())