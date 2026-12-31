import os
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import jwt


os.environ["DATABASE_URL"] = "sqlite:///./test_saved_homes.db"
os.environ["JWT_SECRET"] = "test-secret-key-with-at-least-32-chars"

DB_FILE = Path(__file__).resolve().parent / "test_saved_homes.db"
DB_FILE.unlink(missing_ok=True)

import schema


def fake_info(authorization=None):
    headers = {}
    if authorization is not None:
        headers["Authorization"] = authorization
    request = SimpleNamespace(headers=headers)
    return SimpleNamespace(context={"request": request})


class SavedHomesAuthenticationTests(unittest.TestCase):
    def setUp(self):
        # SQLAlchemy does not connect when create_engine() is called, and these
        # tests patch SessionLocal before any database operation.
        DB_FILE.unlink(missing_ok=True)

    def tearDown(self):
        DB_FILE.unlink(missing_ok=True)

    def test_missing_authorization_raises_authentication_required(self):
        with patch.object(schema, "SessionLocal", MagicMock()) as session_local:
            with self.assertRaisesRegex(Exception, "^Authentication required\\.$"):
                schema._authenticated_user_id(fake_info())

        session_local.assert_not_called()

    def test_invalid_bearer_token_raises_authentication_required(self):
        with patch.object(schema, "SessionLocal", MagicMock()) as session_local:
            with self.assertRaisesRegex(Exception, "^Authentication required\\.$"):
                schema._authenticated_user_id(fake_info("Bearer not-a-valid-token"))

        session_local.assert_not_called()

    def test_valid_bearer_token_returns_user_id_without_connecting(self):
        token = jwt.encode(
            {"user_id": 42},
            "test-secret-key-with-at-least-32-chars",
            algorithm="HS256",
        )

        db = MagicMock()
        db.query.return_value.filter.return_value.first.return_value = MagicMock()
        fake_sessionmaker = MagicMock(return_value=db)

        with patch.object(schema, "SessionLocal", fake_sessionmaker):
            user_id = schema._authenticated_user_id(fake_info(f"Bearer {token}"))

        self.assertEqual(user_id, 42)
        fake_sessionmaker.assert_called_once_with()
        db.close.assert_called_once_with()


class PropertyTypeValidationTests(unittest.TestCase):
    def test_accepts_only_approved_property_types(self):
        for value in ("condo", "house", "townhouse", "apartment", "commercial", "land"):
            self.assertEqual(schema._validate_property_type(value), value)

        for value in ("villa", " Condo ", "", None):
            with self.assertRaisesRegex(Exception, "property_type must be"):
                schema._validate_property_type(value)


if __name__ == "__main__":
    unittest.main()
