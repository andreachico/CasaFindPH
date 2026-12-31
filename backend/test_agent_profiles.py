import os
import unittest
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import jwt

os.environ["DATABASE_URL"] = "sqlite:///./test_agent_profiles.db"
os.environ["JWT_SECRET"] = "test-secret-key-with-at-least-32-chars"

import schema


def fake_info(role="ADMIN"):
    token = jwt.encode(
        {"user_id": "42", "role": role},
        "test-secret-key-with-at-least-32-chars",
        algorithm="HS256",
    )
    request = SimpleNamespace(headers={"Authorization": f"Bearer {token}"})
    return SimpleNamespace(context={"request": request})


def fake_sessions(user_role, verified=True, email="sample-admin@example.test"):
    authenticated_user_db = MagicMock()
    authenticated_user_db.query.return_value.filter.return_value.first.return_value = (
        SimpleNamespace(id=42)
    )
    admin_user_db = MagicMock()
    admin_user_db.query.return_value.filter.return_value.first.return_value = (
        SimpleNamespace(
            id=42,
            role=user_role,
            verified=verified,
            email=email,
        )
    )
    return MagicMock(side_effect=[authenticated_user_db, admin_user_db])


class AgentProfileAuthorizationTests(unittest.TestCase):
    def test_requires_admin_role_from_database_not_token_claim(self):
        sessions = fake_sessions("LISTER")
        with patch.object(schema, "SessionLocal", sessions):
            with self.assertRaisesRegex(Exception, "Administrator access required"):
                schema._require_cms_admin(fake_info("ADMIN"))

    def test_requires_verified_admin(self):
        sessions = fake_sessions("ADMIN", verified=False)
        with patch.object(schema, "SessionLocal", sessions):
            with self.assertRaisesRegex(Exception, "Administrator access required"):
                schema._require_cms_admin(fake_info())

    def test_allows_verified_admin(self):
        sessions = fake_sessions("ADMIN")
        with patch.object(schema, "SessionLocal", sessions):
            schema._require_cms_admin(fake_info())


class AgentProfileValidationTests(unittest.TestCase):
    def test_rejects_rating_outside_zero_to_five(self):
        with self.assertRaisesRegex(Exception, "Rating must be between 0 and 5"):
            schema._validate_agent_profile(
                "Sample Agent",
                "Agent",
                "Sample Realty",
                "Makati",
                "A fictional sample profile.",
                ["Residential"],
                5,
                10,
                5.1,
                0,
                0,
            )

    def test_normalizes_and_deduplicates_specialties(self):
        profile = schema._validate_agent_profile(
            "  Sample Agent ",
            " Agent ",
            " Sample Realty ",
            " Makati ",
            " A fictional sample profile. ",
            ["Residential", " Residential ", "Condominium"],
            5,
            10,
            4.5,
            12,
            0,
        )
        self.assertEqual(profile["display_name"], "Sample Agent")
        self.assertEqual(profile["specialties"], ["Residential", "Condominium"])


if __name__ == "__main__":
    unittest.main()
