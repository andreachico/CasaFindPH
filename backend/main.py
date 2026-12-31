import os
import uuid
from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from strawberry.fastapi import GraphQLRouter
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from models import Base, Property, User, UserRoleEnum
from schema import schema, validate_jwt_config

load_dotenv()

# Database
DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL environment variable is required.")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine)

# FastAPI setup
app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# GraphQL
def get_graphql_context(request: Request):
    return {"request": request}


graphql_app = GraphQLRouter(schema, context_getter=get_graphql_context)
app.include_router(graphql_app, prefix="/graphql")

# Uploaded media
uploads_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "uploads"))
os.makedirs(uploads_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_dir), name="uploads")

def ensure_user_verified_column():
    with engine.begin() as conn:
        exists = conn.execute(
            text("SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'verified'")
        ).fetchone()
        if not exists:
            conn.execute(text("ALTER TABLE users ADD COLUMN verified BOOLEAN NOT NULL DEFAULT FALSE"))


def ensure_user_verification_token_column():
    with engine.begin() as conn:
        exists = conn.execute(
            text("SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'verification_token'")
        ).fetchone()
        if not exists:
            conn.execute(text("ALTER TABLE users ADD COLUMN verification_token VARCHAR(64)"))


def ensure_user_auth_columns():
    with engine.begin() as conn:
        compatibility = {
            "first_name": "VARCHAR(100)",
            "last_name": "VARCHAR(100)",
            "birthday": "DATE",
            "address": "TEXT",
            "contact_number": "VARCHAR(20)",
            "role": "VARCHAR(30) DEFAULT 'SEEKER'",
        }

        for column_name, definition in compatibility.items():
            exists = conn.execute(
                text("SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = :column_name"),
                {"column_name": column_name},
            ).fetchone()
            if not exists:
                conn.execute(text(f"ALTER TABLE users ADD COLUMN {column_name} {definition}"))


def ensure_property_image_url_column():
    with engine.begin() as conn:
        exists = conn.execute(
            text("SELECT 1 FROM information_schema.columns WHERE table_name = 'properties' AND column_name = 'image_url'")
        ).fetchone()
        if not exists:
            conn.execute(text("ALTER TABLE properties ADD COLUMN image_url VARCHAR(500)"))


def ensure_property_detail_image_url_column():
    with engine.begin() as conn:
        exists = conn.execute(
            text("SELECT 1 FROM information_schema.columns WHERE table_name = 'properties' AND column_name = 'detail_image_url'")
        ).fetchone()
        if not exists:
            conn.execute(text("ALTER TABLE properties ADD COLUMN detail_image_url VARCHAR(500)"))


def ensure_property_slice_columns():
    new_columns = {
        "address": "TEXT",
        "year_built": "INTEGER",
        "furnishing": "VARCHAR(30)",
    }
    with engine.begin() as conn:
        for column_name, definition in new_columns.items():
            exists = conn.execute(
                text("SELECT 1 FROM information_schema.columns WHERE table_name = 'properties' AND column_name = :column_name"),
                {"column_name": column_name},
            ).fetchone()
            if not exists:
                conn.execute(text(f"ALTER TABLE properties ADD COLUMN {column_name} {definition}"))


def ensure_property_type_column():
    with engine.begin() as conn:
        exists = conn.execute(
            text("SELECT 1 FROM information_schema.columns WHERE table_name = 'properties' AND column_name = 'property_type'")
        ).fetchone()
        if not exists:
            conn.execute(
                text(
                    "ALTER TABLE properties ADD COLUMN property_type VARCHAR(30) "
                    "NOT NULL DEFAULT 'house'"
                )
            )
        conn.execute(
            text(
                "UPDATE properties SET property_type = 'house' "
                "WHERE property_type IS NULL "
                "OR BTRIM(property_type) = '' "
                "OR property_type NOT IN "
                "('condo', 'house', 'townhouse', 'apartment', 'commercial', 'land')"
            )
        )
        conn.execute(
            text("ALTER TABLE properties ALTER COLUMN property_type SET DEFAULT 'house'")
        )
        conn.execute(
            text("ALTER TABLE properties ALTER COLUMN property_type SET NOT NULL")
        )


def ensure_lister_role_enum_value():
    # public.users.role is backed by the Postgres enum type `userroleenum`.
    # Add the new LISTER value if the enum exists and doesn't have it yet.
    # Runs in AUTOCOMMIT because ALTER TYPE ... ADD VALUE cannot run inside a
    # transaction block on older PostgreSQL versions.
    with engine.connect() as conn:
        conn = conn.execution_options(isolation_level="AUTOCOMMIT")
        type_exists = conn.execute(
            text("SELECT 1 FROM pg_type WHERE typname = 'userroleenum'")
        ).fetchone()
        if not type_exists:
            return
        has_lister = conn.execute(
            text(
                "SELECT 1 FROM pg_enum e JOIN pg_type t ON e.enumtypid = t.oid "
                "WHERE t.typname = 'userroleenum' AND e.enumlabel = 'LISTER'"
            )
        ).fetchone()
        if not has_lister:
            conn.execute(text("ALTER TYPE userroleenum ADD VALUE 'LISTER'"))

# Create tables on startup
@app.on_event("startup")
def on_startup():
    validate_jwt_config()
    Base.metadata.create_all(bind=engine)
    ensure_user_verified_column()
    ensure_user_verification_token_column()
    ensure_user_auth_columns()
    ensure_property_image_url_column()
    ensure_property_detail_image_url_column()
    ensure_property_slice_columns()
    ensure_property_type_column()
    ensure_lister_role_enum_value()

# Email verification endpoint
@app.get("/verify-email")
def verify_email(token: str):
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.verification_token == token).first()
        if not user:
            return HTMLResponse(
                content="<html><body><h1>Verification failed</h1><p>Invalid or expired verification link.</p></body></html>",
                status_code=400,
            )
        user.verified = True
        user.verification_token = None
        db.commit()
        return HTMLResponse(
            content="<html><body><h1>Email verified</h1><p>Your CasaFind account has been verified. You can now log in.</p></body></html>"
        )
    finally:
        db.close()

# Upload endpoint
@app.post("/upload")
def upload_photo(file: UploadFile = File(...)):
    os.makedirs(uploads_dir, exist_ok=True)
    ext = os.path.splitext(file.filename or "image")[1] or ".jpg"
    safe_name = f"{uuid.uuid4().hex}{ext}"
    file_path = os.path.join(uploads_dir, safe_name)
    with open(file_path, "wb") as f:
        f.write(file.file.read())
    return {"url": f"/uploads/{safe_name}"}