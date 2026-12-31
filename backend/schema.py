import re
import strawberry
import uuid
from typing import List, Optional
from models import AgentProfile, Property, SavedProperty, User, UserRoleEnum
from sqlalchemy.orm import sessionmaker
from sqlalchemy import create_engine
import bcrypt as _bcrypt
import jwt
import os
import smtplib
import secrets
from email.message import EmailMessage
from dotenv import load_dotenv

load_dotenv()

SUPERADMIN_EMAILS = {
    "casafind.admin@gmail.com",
    "casafind-admin@gmail.com",
}


def _is_super_admin_email(email: str) -> bool:
    return email.strip().lower() in SUPERADMIN_EMAILS


APP_BASE_URL = os.getenv("APP_BASE_URL", "http://127.0.0.1:8000").rstrip("/")


def _generate_verification_token() -> str:
    return secrets.token_urlsafe(32)[:64]


def _send_verification_email(to_email: str, token: str) -> None:
    link = f"{APP_BASE_URL}/verify-email?token={token}"
    smtp_host = os.getenv("SMTP_HOST")
    if not smtp_host:
        print(f"[verification] SMTP not configured. Verification link for {to_email}: {link}")
        return
    try:
        msg = EmailMessage()
        msg["Subject"] = "Verify your CasaFind account"
        msg["From"] = os.getenv("SMTP_FROM", os.getenv("SMTP_USER", "no-reply@casafind.ph"))
        msg["To"] = to_email
        msg.set_content(
            f"Welcome to CasaFind!\n\nPlease verify your account by clicking the link below:\n{link}\n\nIf you did not sign up, you can ignore this email."
        )
        port = int(os.getenv("SMTP_PORT", "587"))
        with smtplib.SMTP(smtp_host, port) as server:
            server.starttls()
            smtp_user = os.getenv("SMTP_USER")
            smtp_password = os.getenv("SMTP_PASSWORD")
            if smtp_user and smtp_password:
                server.login(smtp_user, smtp_password)
            server.send_message(msg)
    except Exception as exc:  # pragma: no cover - email failures must not break signup
        print(f"[verification] Failed to send email to {to_email}: {exc}. Link: {link}")


# Database
DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL environment variable is required.")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine)

# JWT secret
JWT_SECRET = os.getenv("JWT_SECRET")


def validate_jwt_config() -> str:
    secret = os.getenv("JWT_SECRET")
    if not secret:
        raise RuntimeError("Server configuration error: JWT_SECRET environment variable is required.")
    return secret


def _authenticated_user_id(info: strawberry.Info) -> int:
    jwt_secret = validate_jwt_config()
    context = getattr(info, "context", {}) or {}
    request = context.get("request")
    authorization = request.headers.get("Authorization") if request is not None else None
    if not authorization:
        raise Exception("Authentication required.")

    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise Exception("Authentication required.")

    try:
        payload = jwt.decode(token.strip(), jwt_secret, algorithms=["HS256"])
        user_id = int(payload["user_id"])
    except Exception:
        raise Exception("Authentication required.")

    db = SessionLocal()
    try:
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise Exception("Authentication required.")
    finally:
        db.close()
    return user_id


def _require_cms_admin(info: strawberry.Info) -> None:
    user_id = _authenticated_user_id(info)
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise Exception("Administrator access required.")

        role = getattr(user.role, "value", user.role)
        if str(role or "").upper() != UserRoleEnum.ADMIN.value:
            raise Exception("Administrator access required.")
        if not user.verified and not _is_super_admin_email(user.email):
            raise Exception("Administrator access required.")
    finally:
        db.close()

# -----------------------------
# GraphQL Types
# -----------------------------
@strawberry.type
class UserType:
    id: str
    first_name: str
    last_name: str
    email: str
    role: str
    verified: bool
    contact_number: Optional[str] = None


def _validate_password(password: str) -> None:
    if len(password) < 8:
        raise Exception("Password must be at least 8 characters long.")
    if not re.search(r"[A-Z]", password):
        raise Exception("Password must contain at least one uppercase letter.")
    if not re.search(r"[0-9]", password):
        raise Exception("Password must contain at least one number.")
    if not re.search(r"[!@#$%^&*(),.?\":{}|<>]", password):
        raise Exception("Password must contain at least one special character (!@#$%^&* etc).")


def _hash_password(password: str) -> str:
    password_bytes = password.encode("utf-8")[:72]
    return _bcrypt.hashpw(password_bytes, _bcrypt.gensalt()).decode("utf-8")


APPROVED_PROPERTY_TYPES = ("condo", "house", "townhouse", "apartment", "commercial", "land")


def _validate_property_type(property_type: str) -> str:
    if property_type not in APPROVED_PROPERTY_TYPES:
        raise Exception(
            "property_type must be one of: condo, house, townhouse, apartment, commercial, land."
        )
    return property_type


def _validate_agent_profile(
    display_name: str,
    title: str,
    agency: str,
    location: str,
    bio: str,
    specialties: List[str],
    experience_years: int,
    listing_count: int,
    rating: float,
    review_count: int,
    sort_order: int,
) -> dict:
    required_fields = {
        "display name": display_name,
        "title": title,
        "agency": agency,
        "location": location,
        "bio": bio,
    }
    for label, value in required_fields.items():
        if not value or not value.strip():
            raise Exception(f"{label} is required.")
    if len(display_name.strip()) > 100 or len(title.strip()) > 120:
        raise Exception("Agent name or title is too long.")
    if len(agency.strip()) > 120 or len(location.strip()) > 120:
        raise Exception("Agency or location is too long.")
    if len(bio.strip()) > 800:
        raise Exception("Bio must be 800 characters or fewer.")
    normalized_specialties = list(
        dict.fromkeys(item.strip() for item in specialties if item and item.strip())
    )
    if len(normalized_specialties) > 8 or any(len(item) > 50 for item in normalized_specialties):
        raise Exception("Provide up to eight specialties, each 50 characters or fewer.")
    if not 0 <= experience_years <= 80:
        raise Exception("Experience years must be between 0 and 80.")
    if listing_count < 0 or review_count < 0 or sort_order < 0:
        raise Exception("Listing, review, and sort counts cannot be negative.")
    if not 0 <= rating <= 5:
        raise Exception("Rating must be between 0 and 5.")

    return {
        "display_name": display_name.strip(),
        "title": title.strip(),
        "agency": agency.strip(),
        "location": location.strip(),
        "bio": bio.strip(),
        "specialties": normalized_specialties,
        "experience_years": experience_years,
        "listing_count": listing_count,
        "rating": rating,
        "review_count": review_count,
        "sort_order": sort_order,
    }


def _agent_profile_slug(display_name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", display_name.lower()).strip("-") or "sample-agent"


def _unique_agent_profile_slug(db, display_name: str, exclude_id: Optional[int] = None) -> str:
    base_slug = _agent_profile_slug(display_name)
    slug = base_slug
    suffix = 2
    while True:
        query = db.query(AgentProfile).filter(AgentProfile.slug == slug)
        if exclude_id is not None:
            query = query.filter(AgentProfile.id != exclude_id)
        if not query.first():
            return slug
        slug = f"{base_slug}-{suffix}"
        suffix += 1


def _to_agent_profile_type(profile: AgentProfile) -> "AgentProfileType":
    return AgentProfileType(
        id=profile.id,
        slug=profile.slug,
        display_name=profile.display_name,
        title=profile.title,
        agency=profile.agency,
        location=profile.location,
        bio=profile.bio,
        specialties=profile.specialties or [],
        experience_years=profile.experience_years,
        listing_count=profile.listing_count,
        rating=profile.rating,
        review_count=profile.review_count,
        avatar_url=profile.avatar_url,
        is_featured=profile.is_featured,
        is_published=profile.is_published,
        is_demo=profile.is_demo,
        sort_order=profile.sort_order,
    )


def _to_user_type(u: User) -> "UserType":
    role_value = u.role.value if isinstance(u.role, UserRoleEnum) else str(u.role or "SEEKER")
    return UserType(
        id=str(u.id),
        first_name=u.first_name or "",
        last_name=u.last_name or "",
        email=u.email,
        role=role_value,
        verified=bool(getattr(u, "verified", False)),
        contact_number=u.contact_number,
    )

@strawberry.type
class AuthPayload:
    user: UserType
    token: str

@strawberry.type
class PropertyType:
    id: str
    title: str
    description: Optional[str]
    listing_type: str
    property_type: str
    price: float
    room_count: int
    bathroom_count: int
    parking_count: int
    property_size: Optional[float]
    lot_size: Optional[float]
    image_url: Optional[str] = None
    detail_image_url: Optional[str] = None
    address: Optional[str] = None
    year_built: Optional[int] = None
    furnishing: Optional[str] = None


@strawberry.type
class AgentProfileType:
    id: int
    slug: str
    display_name: str
    title: str
    agency: str
    location: str
    bio: str
    specialties: List[str]
    experience_years: int
    listing_count: int
    rating: float
    review_count: int
    avatar_url: Optional[str]
    is_featured: bool
    is_published: bool
    is_demo: bool
    sort_order: int


def _to_property_type(p: Property) -> "PropertyType":
    return PropertyType(
        id=str(p.id),
        title=p.title,
        description=p.description,
        listing_type=p.listing_type if isinstance(p.listing_type, str) else p.listing_type.value,
        property_type=str(getattr(p, "property_type", None) or "house"),
        price=float(p.price) if p.price is not None else 0.0,
        room_count=p.room_count,
        bathroom_count=p.bathroom_count,
        parking_count=p.parking_count,
        property_size=float(p.property_size) if p.property_size is not None else None,
        lot_size=float(p.lot_size) if p.lot_size is not None else None,
        image_url=p.image_url,
        detail_image_url=getattr(p, "detail_image_url", None),
        address=getattr(p, "address", None),
        year_built=getattr(p, "year_built", None),
        furnishing=getattr(p, "furnishing", None),
    )

# -----------------------------
# Queries
# -----------------------------
@strawberry.type
class Query:
    @strawberry.field
    def users(self) -> List[UserType]:
        db = SessionLocal()
        users = db.query(User).all()
        db.close()
        return [_to_user_type(u) for u in users]

    @strawberry.field
    def properties(self) -> List[PropertyType]:
        db = SessionLocal()
        props = db.query(Property).order_by(Property.created_at.desc()).all()
        db.close()
        return [_to_property_type(p) for p in props]

    @strawberry.field
    def agentProfiles(self) -> List[AgentProfileType]:
        db = SessionLocal()
        try:
            profiles = (
                db.query(AgentProfile)
                .filter(AgentProfile.is_published.is_(True))
                .order_by(AgentProfile.sort_order, AgentProfile.display_name)
                .all()
            )
            return [_to_agent_profile_type(profile) for profile in profiles]
        finally:
            db.close()

    @strawberry.field
    def cmsAgentProfiles(self, info: strawberry.Info) -> List[AgentProfileType]:
        _require_cms_admin(info)
        db = SessionLocal()
        try:
            profiles = (
                db.query(AgentProfile)
                .order_by(AgentProfile.sort_order, AgentProfile.display_name)
                .all()
            )
            return [_to_agent_profile_type(profile) for profile in profiles]
        finally:
            db.close()

    @strawberry.field
    def savedProperties(self, info: strawberry.Info) -> List[PropertyType]:
        user_id = _authenticated_user_id(info)
        db = SessionLocal()
        try:
            props = (
                db.query(Property)
                .join(SavedProperty, SavedProperty.property_id == Property.id)
                .filter(SavedProperty.user_id == user_id)
                .order_by(SavedProperty.created_at.desc())
                .all()
            )
            return [_to_property_type(p) for p in props]
        finally:
            db.close()

# -----------------------------
# Mutations
# -----------------------------
@strawberry.type
class Mutation:

    @strawberry.mutation
    def createAgentProfile(
        self,
        info: strawberry.Info,
        displayName: str,
        title: str,
        agency: str,
        location: str,
        bio: str,
        specialties: List[str],
        experienceYears: int,
        listingCount: int,
        rating: float,
        reviewCount: int,
        isFeatured: bool = False,
        isPublished: bool = True,
        isDemo: bool = True,
        sortOrder: int = 0,
        avatarUrl: Optional[str] = None,
    ) -> AgentProfileType:
        _require_cms_admin(info)
        values = _validate_agent_profile(
            displayName,
            title,
            agency,
            location,
            bio,
            specialties,
            experienceYears,
            listingCount,
            rating,
            reviewCount,
            sortOrder,
        )
        db = SessionLocal()
        try:
            profile = AgentProfile(
                slug=_unique_agent_profile_slug(db, values["display_name"]),
                **values,
                avatar_url=avatarUrl,
                is_featured=isFeatured,
                is_published=isPublished,
                is_demo=isDemo,
            )
            db.add(profile)
            db.commit()
            db.refresh(profile)
            return _to_agent_profile_type(profile)
        finally:
            db.close()

    @strawberry.mutation
    def updateAgentProfile(
        self,
        info: strawberry.Info,
        id: int,
        displayName: Optional[str] = None,
        title: Optional[str] = None,
        agency: Optional[str] = None,
        location: Optional[str] = None,
        bio: Optional[str] = None,
        specialties: Optional[List[str]] = None,
        experienceYears: Optional[int] = None,
        listingCount: Optional[int] = None,
        rating: Optional[float] = None,
        reviewCount: Optional[int] = None,
        isFeatured: Optional[bool] = None,
        isPublished: Optional[bool] = None,
        isDemo: Optional[bool] = None,
        sortOrder: Optional[int] = None,
        avatarUrl: Optional[str] = None,
        clearAvatar: bool = False,
    ) -> AgentProfileType:
        _require_cms_admin(info)
        db = SessionLocal()
        try:
            profile = db.query(AgentProfile).filter(AgentProfile.id == id).first()
            if not profile:
                raise Exception("Agent profile not found.")

            values = _validate_agent_profile(
                displayName if displayName is not None else profile.display_name,
                title if title is not None else profile.title,
                agency if agency is not None else profile.agency,
                location if location is not None else profile.location,
                bio if bio is not None else profile.bio,
                specialties if specialties is not None else profile.specialties or [],
                experienceYears if experienceYears is not None else profile.experience_years,
                listingCount if listingCount is not None else profile.listing_count,
                rating if rating is not None else profile.rating,
                reviewCount if reviewCount is not None else profile.review_count,
                sortOrder if sortOrder is not None else profile.sort_order,
            )
            if displayName is not None and displayName.strip() != profile.display_name:
                profile.slug = _unique_agent_profile_slug(
                    db, values["display_name"], exclude_id=profile.id
                )
            for key, value in values.items():
                setattr(profile, key, value)
            if clearAvatar:
                profile.avatar_url = None
            elif avatarUrl is not None:
                profile.avatar_url = avatarUrl or None
            if isFeatured is not None:
                profile.is_featured = isFeatured
            if isPublished is not None:
                profile.is_published = isPublished
            if isDemo is not None:
                profile.is_demo = isDemo
            db.commit()
            db.refresh(profile)
            return _to_agent_profile_type(profile)
        finally:
            db.close()

    @strawberry.mutation
    def deleteAgentProfile(self, info: strawberry.Info, id: int) -> bool:
        _require_cms_admin(info)
        db = SessionLocal()
        try:
            profile = db.query(AgentProfile).filter(AgentProfile.id == id).first()
            if not profile:
                raise Exception("Agent profile not found.")
            db.delete(profile)
            db.commit()
            return True
        finally:
            db.close()

    @strawberry.mutation
    def saveProperty(self, propertyId: str, info: strawberry.Info) -> bool:
        user_id = _authenticated_user_id(info)
        db = SessionLocal()
        try:
            try:
                property_uuid = uuid.UUID(propertyId)
            except (ValueError, AttributeError, TypeError):
                return False

            prop = db.query(Property).filter(Property.id == property_uuid).first()
            if not prop:
                return False

            existing = (
                db.query(SavedProperty)
                .filter(
                    SavedProperty.user_id == user_id,
                    SavedProperty.property_id == property_uuid,
                )
                .first()
            )
            if existing:
                return False

            db.add(SavedProperty(user_id=user_id, property_id=property_uuid))
            db.commit()
            return True
        finally:
            db.close()

    @strawberry.mutation
    def unsaveProperty(self, propertyId: str, info: strawberry.Info) -> bool:
        user_id = _authenticated_user_id(info)
        db = SessionLocal()
        try:
            try:
                property_uuid = uuid.UUID(propertyId)
            except (ValueError, AttributeError, TypeError):
                return False

            prop = db.query(Property).filter(Property.id == property_uuid).first()
            if not prop:
                return False

            saved = (
                db.query(SavedProperty)
                .filter(
                    SavedProperty.user_id == user_id,
                    SavedProperty.property_id == property_uuid,
                )
                .first()
            )
            if not saved:
                return False

            db.delete(saved)
            db.commit()
            return True
        finally:
            db.close()

    @strawberry.mutation
    def register(
        self,
        firstName: str,
        lastName: str,
        email: str,
        password: str,
        role: str,
        contactNumber: Optional[str] = None,
    ) -> AuthPayload:
        jwt_secret = validate_jwt_config()
        db = SessionLocal()

        # Email exists?
        if db.query(User).filter(User.email == email).first():
            db.close()
            raise Exception("Email already registered.")

        # Password rules
        try:
            _validate_password(password)
        except Exception:
            db.close()
            raise

        # Hash password
        hashed_pw = _hash_password(password)

        role_enum = UserRoleEnum(role.upper())
        is_admin = role_enum == UserRoleEnum.ADMIN
        is_seeker = role_enum == UserRoleEnum.SEEKER
        # Any role that is not ADMIN and not SEEKER is a lister-type
        # (LISTER, plus legacy AGENT/OWNER) and must verify before login.
        is_lister_type = not is_admin and not is_seeker

        if is_seeker:
            verified = True
        elif is_admin:
            verified = _is_super_admin_email(email)
        else:
            verified = False

        verification_token = None
        if is_lister_type and not verified:
            verification_token = _generate_verification_token()

        # Create user
        user = User(
            first_name=firstName,
            last_name=lastName,
            email=email,
            password_hash=hashed_pw,
            role=role_enum.value,
            contact_number=contactNumber,
            verified=verified,
            verification_token=verification_token,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        if is_lister_type and verification_token:
            _send_verification_email(user.email, verification_token)

        if str(user.role or "").upper() == UserRoleEnum.ADMIN.value and not user.verified and not _is_super_admin_email(user.email):
            db.close()
            raise Exception("This admin account is pending verification.")

        # JWT
        token = jwt.encode(
            {"user_id": str(user.id), "role": str(user.role or "SEEKER").upper()},
            jwt_secret,
            algorithm="HS256"
        )
        result = AuthPayload(user=_to_user_type(user), token=token)
        db.close()
        return result

    @strawberry.mutation
    def login(self, email: str, password: str) -> AuthPayload:
        jwt_secret = validate_jwt_config()
        db = SessionLocal()
        user = db.query(User).filter(User.email == email).first()
        password_bytes = password.encode("utf-8")[:72]
        if not user or not _bcrypt.checkpw(password_bytes, user.password_hash.encode("utf-8")):
            db.close()
            raise Exception("Invalid credentials.")
        role_upper = str(user.role or "").upper()
        if role_upper == UserRoleEnum.ADMIN.value and not user.verified and not _is_super_admin_email(user.email):
            db.close()
            raise Exception("This admin account is pending verification.")
        if role_upper in (UserRoleEnum.LISTER.value, UserRoleEnum.AGENT.value, UserRoleEnum.OWNER.value) and not user.verified:
            db.close()
            raise Exception("Please verify your email before logging in.")

        token = jwt.encode(
            {"user_id": str(user.id), "role": str(user.role or "SEEKER").upper()},
            jwt_secret,
            algorithm="HS256"
        )
        result = AuthPayload(user=_to_user_type(user), token=token)
        db.close()
        return result

    @strawberry.mutation
    def create_user(
        self,
        firstName: str,
        lastName: str,
        email: str,
        password: str,
        role: str,
        contactNumber: Optional[str] = None,
        verified: Optional[bool] = None,
    ) -> UserType:
        db = SessionLocal()
        try:
            if db.query(User).filter(User.email == email).first():
                raise Exception("Email already registered.")
            try:
                role_enum = UserRoleEnum(role.upper())
            except ValueError:
                raise Exception("Role must be ADMIN, LISTER or SEEKER.")
            _validate_password(password)
            if verified is None:
                if role_enum == UserRoleEnum.SEEKER:
                    verified = True
                elif role_enum == UserRoleEnum.ADMIN:
                    verified = _is_super_admin_email(email)
                else:
                    verified = False
            user = User(
                first_name=firstName,
                last_name=lastName,
                email=email,
                password_hash=_hash_password(password),
                role=role_enum.value,
                contact_number=contactNumber,
                verified=verified,
            )
            db.add(user)
            db.commit()
            db.refresh(user)
            return _to_user_type(user)
        finally:
            db.close()

    @strawberry.mutation
    def update_user(
        self,
        id: int,
        firstName: Optional[str] = None,
        lastName: Optional[str] = None,
        email: Optional[str] = None,
        password: Optional[str] = None,
        role: Optional[str] = None,
        contactNumber: Optional[str] = None,
        verified: Optional[bool] = None,
    ) -> UserType:
        db = SessionLocal()
        try:
            user = db.query(User).filter(User.id == id).first()
            if not user:
                raise Exception("User not found.")
            if email is not None and email != user.email:
                if db.query(User).filter(User.email == email).first():
                    raise Exception("Email already registered.")
                user.email = email
            if firstName is not None:
                user.first_name = firstName
            if lastName is not None:
                user.last_name = lastName
            if role is not None:
                try:
                    user.role = UserRoleEnum(role.upper()).value
                except ValueError:
                    raise Exception("Role must be ADMIN, LISTER or SEEKER.")
                if str(user.role or "").upper() == UserRoleEnum.ADMIN.value and verified is None and not _is_super_admin_email(user.email):
                    user.verified = False
            if contactNumber is not None:
                user.contact_number = contactNumber
            if verified is not None:
                user.verified = verified
            elif str(user.role or "").upper() == UserRoleEnum.ADMIN.value and _is_super_admin_email(user.email):
                user.verified = True
            if password:
                _validate_password(password)
                user.password_hash = _hash_password(password)
            db.commit()
            db.refresh(user)
            return _to_user_type(user)
        finally:
            db.close()

    @strawberry.mutation
    def delete_user(self, id: int) -> bool:
        db = SessionLocal()
        try:
            user = db.query(User).filter(User.id == id).first()
            if not user:
                raise Exception("User not found.")
            db.delete(user)
            db.commit()
            return True
        finally:
            db.close()

    @strawberry.mutation
    def verify_email(self, token: str) -> bool:
        db = SessionLocal()
        try:
            user = db.query(User).filter(User.verification_token == token).first()
            if not user:
                raise Exception("Invalid or expired verification token.")
            user.verified = True
            user.verification_token = None
            db.commit()
            return True
        finally:
            db.close()

    @strawberry.mutation
    def resend_verification(self, email: str) -> bool:
        db = SessionLocal()
        try:
            user = db.query(User).filter(User.email == email).first()
            if not user:
                raise Exception("No account found for that email.")
            if user.verified:
                raise Exception("This account is already verified.")
            token = _generate_verification_token()
            user.verification_token = token
            db.commit()
            _send_verification_email(user.email, token)
            return True
        finally:
            db.close()

    @strawberry.mutation
    def create_property(
        self,
        title: str,
        description: Optional[str] = None,
        listing_type: str = "sale",
        property_type: str = "house",
        price: float = 0,
        room_count: int = 0,
        bathroom_count: int = 0,
        parking_count: int = 0,
        property_size: Optional[float] = None,
        lot_size: Optional[float] = None,
        image_url: Optional[str] = None,
        detail_image_url: Optional[str] = None,
        address: Optional[str] = None,
        year_built: Optional[int] = None,
        furnishing: Optional[str] = None,
    ) -> PropertyType:
        if listing_type not in ("sale", "rent"):
            raise Exception("listing_type must be 'sale' or 'rent'.")
        _validate_property_type(property_type)

        db = SessionLocal()
        try:
            prop = Property(
                title=title,
                description=description,
                listing_type=listing_type,
                property_type=property_type,
                price=price,
                room_count=room_count,
                bathroom_count=bathroom_count,
                parking_count=parking_count,
                property_size=property_size,
                lot_size=lot_size,
                image_url=image_url,
                detail_image_url=detail_image_url,
                address=address,
                year_built=year_built,
                furnishing=furnishing,
            )
            db.add(prop)
            db.commit()
            db.refresh(prop)
            return _to_property_type(prop)
        finally:
            db.close()

    @strawberry.mutation
    def update_property(
        self,
        id: str,
        title: Optional[str] = None,
        description: Optional[str] = None,
        listing_type: Optional[str] = None,
        property_type: Optional[str] = None,
        price: Optional[float] = None,
        room_count: Optional[int] = None,
        bathroom_count: Optional[int] = None,
        parking_count: Optional[int] = None,
        property_size: Optional[float] = None,
        lot_size: Optional[float] = None,
        image_url: Optional[str] = None,
        detail_image_url: Optional[str] = None,
        address: Optional[str] = None,
        year_built: Optional[int] = None,
        furnishing: Optional[str] = None,
    ) -> PropertyType:
        if listing_type is not None and listing_type not in ("sale", "rent"):
            raise Exception("listing_type must be 'sale' or 'rent'.")
        if property_type is not None:
            _validate_property_type(property_type)

        db = SessionLocal()
        try:
            prop = db.query(Property).filter(Property.id == id).first()
            if not prop:
                raise Exception("Property not found.")
            if title is not None:
                prop.title = title
            if description is not None:
                prop.description = description
            if listing_type is not None:
                prop.listing_type = listing_type
            if property_type is not None:
                prop.property_type = property_type
            if price is not None:
                prop.price = price
            if room_count is not None:
                prop.room_count = room_count
            if bathroom_count is not None:
                prop.bathroom_count = bathroom_count
            if parking_count is not None:
                prop.parking_count = parking_count
            if property_size is not None:
                prop.property_size = property_size
            if lot_size is not None:
                prop.lot_size = lot_size
            if image_url is not None:
                prop.image_url = image_url or None
            if detail_image_url is not None:
                prop.detail_image_url = detail_image_url or None
            if address is not None:
                prop.address = address
            if year_built is not None:
                prop.year_built = year_built
            if furnishing is not None:
                prop.furnishing = furnishing
            db.commit()
            db.refresh(prop)
            return _to_property_type(prop)
        finally:
            db.close()

    @strawberry.mutation
    def delete_property(self, id: str) -> bool:
        db = SessionLocal()
        try:
            prop = db.query(Property).filter(Property.id == id).first()
            if not prop:
                raise Exception("Property not found.")
            db.delete(prop)
            db.commit()
            return True
        finally:
            db.close()

schema = strawberry.Schema(query=Query, mutation=Mutation)