import json
import os
import re
import tempfile
import unittest
from pathlib import Path

os.environ.setdefault("JWT_SECRET", "test-secret-key-with-at-least-32-bytes!!")

from fastapi.testclient import TestClient

from app import auth, db
from app.main import app


SAMPLE_DESTINATION = {
    "slug": "jatiluwih",
    "title": "Jatiluwih Rice Terraces",
    "category": "Nature",
    "latitude": -8.3694,
    "longitude": 115.1311,
    "review": "Expansive subak terraces on the slopes of Mount Batukaru.",
    "cost": "IDR 50,000 entrance fee",
    "access": "About 90 minutes north of Ubud by car or scooter.",
    "etiquette": "Stay on designated walking paths and respect working farmers.",
}


class CurationFlowTests(unittest.TestCase):
    def setUp(self):
        self.tmpdir = tempfile.TemporaryDirectory()
        self.previous_db = db.DB_PATH
        db.DB_PATH = Path(self.tmpdir.name) / "test.db"
        db.init_db()
        self.curator_id = self._create_user("curator1", "curator-password-123", "curator")
        self.reviewer_id = self._create_user("reviewer1", "reviewer-password-123", "reviewer")
        self.visitor_id = self._create_user("visitor1", "visitor-password-123", "visitor")
        self.client = TestClient(app)

    def tearDown(self):
        self.client.close()
        db.DB_PATH = self.previous_db
        self.tmpdir.cleanup()

    def _create_user(self, username, password, role):
        digest = auth.password_hash.hash(password)
        with db.connect(write=True) as conn:
            result = conn.execute(
                "INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)",
                (username, digest, role),
            )
            return result.lastrowid

    def _auth_headers(self, username, password):
        response = self.client.post(
            "/api/auth/login",
            json={"username": username, "password": password},
        )
        self.assertEqual(response.status_code, 200)
        token = response.json()["access_token"]
        return {"Authorization": f"Bearer {token}"}

    def test_create_destination_publishes_immediately_and_shows_in_explore(self):
        headers = self._auth_headers("curator1", "curator-password-123")

        created = self.client.post(
            "/api/curation/destinations",
            json=SAMPLE_DESTINATION,
            headers=headers,
        )
        self.assertEqual(created.status_code, 201)
        payload = created.json()
        self.assertEqual(payload["status"], "published")
        self.assertIsInstance(payload["revision_id"], int)
        self.assertRegex(payload["published_at"], r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$")

        explore = self.client.get("/api/destinations")
        self.assertEqual(explore.status_code, 200)
        items = explore.json()
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0]["slug"], "jatiluwih")
        self.assertEqual(items[0]["title"], "Jatiluwih Rice Terraces")
        self.assertEqual(items[0]["published_at"], payload["published_at"])
        self.assertIsNone(items[0]["checked_on"])

        detail = self.client.get("/api/destinations/jatiluwih")
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(detail.json()["title"], "Jatiluwih Rice Terraces")
        self.assertEqual(detail.json()["published_at"], payload["published_at"])

    def test_existing_slug_archives_previous_published_revision(self):
        headers = self._auth_headers("curator1", "curator-password-123")

        first = self.client.post(
            "/api/curation/destinations",
            json=SAMPLE_DESTINATION,
            headers=headers,
        )
        self.assertEqual(first.status_code, 201)
        first_id = first.json()["revision_id"]

        updated_data = {
            **SAMPLE_DESTINATION,
            "title": "Jatiluwih Subak Terraces",
            "cost": "IDR 75,000 entrance fee",
        }
        second = self.client.post(
            "/api/curation/destinations",
            json=updated_data,
            headers=headers,
        )
        self.assertEqual(second.status_code, 201)
        second_payload = second.json()
        self.assertEqual(second_payload["status"], "published")
        self.assertNotEqual(second_payload["revision_id"], first_id)
        self.assertTrue(second_payload["published_at"])

        explore = self.client.get("/api/destinations")
        self.assertEqual(explore.status_code, 200)
        items = explore.json()
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0]["title"], "Jatiluwih Subak Terraces")
        self.assertEqual(items[0]["cost"], "IDR 75,000 entrance fee")

        history = self.client.get(
            "/api/curation/destinations/jatiluwih/revisions",
            headers=headers,
        )
        self.assertEqual(history.status_code, 200)
        revisions = history.json()
        self.assertEqual(len(revisions), 2)
        self.assertEqual(revisions[0]["id"], second_payload["revision_id"])
        self.assertEqual(revisions[0]["status"], "published")
        self.assertEqual(revisions[0]["published_at"], second_payload["published_at"])
        self.assertEqual(revisions[1]["id"], first_id)
        self.assertEqual(revisions[1]["status"], "archived")

    def test_non_curator_cannot_create_destination(self):
        visitor_headers = self._auth_headers("visitor1", "visitor-password-123")
        response = self.client.post(
            "/api/curation/destinations",
            json=SAMPLE_DESTINATION,
            headers=visitor_headers,
        )
        self.assertEqual(response.status_code, 403)

    def test_publish_revision_allows_same_author_without_created_by_check(self):
        curator_headers = self._auth_headers("curator1", "curator-password-123")
        reviewer_headers = self._auth_headers("reviewer1", "reviewer-password-123")

        created = self.client.post(
            "/api/curation/destinations",
            json=SAMPLE_DESTINATION,
            headers=curator_headers,
        )
        self.assertEqual(created.status_code, 201)

        draft = self.client.post(
            "/api/curation/destinations/jatiluwih/revisions",
            json={
                "title": "Jatiluwih Updated Draft",
                "category": "Nature",
                "latitude": -8.3694,
                "longitude": 115.1311,
                "review": "Updated editorial notes.",
                "cost": "IDR 60,000",
                "access": "Main road from Tabanan.",
                "etiquette": "Keep quiet near temples.",
            },
            headers=curator_headers,
        )
        self.assertEqual(draft.status_code, 201)
        draft_id = draft.json()["revision_id"]

        verified = self.client.put(
            "/api/curation/destinations/jatiluwih/verification",
            json={"checked_on": "2026-12-01", "field_notes": "Verified on site."},
            headers=curator_headers,
        )
        self.assertEqual(verified.status_code, 200)

        # Simulate the draft author being the same user ID as the reviewer approving publication.
        with db.connect(write=True) as conn:
            conn.execute(
                "UPDATE revisions SET created_by = ? WHERE id = ?",
                (self.reviewer_id, draft_id),
            )

        published = self.client.post(
            f"/api/review/destinations/jatiluwih/revisions/{draft_id}/publish",
            headers=reviewer_headers,
        )
        self.assertEqual(published.status_code, 200)
        self.assertEqual(published.json()["status"], "published")

        detail = self.client.get("/api/destinations/jatiluwih")
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(detail.json()["title"], "Jatiluwih Updated Draft")

    def test_openapi_schema_matches_file(self):
        repo_root = Path(__file__).resolve().parent.parent
        saved = json.loads((repo_root / "openapi.json").read_text(encoding="utf-8"))
        self.assertEqual(app.openapi(), saved)

    def test_mobile_curation_ui_has_no_reviewer_or_swagger_references(self):
        repo_root = Path(__file__).resolve().parent.parent
        files = [
            repo_root / "mobile/src/screens/CurationScreen.js",
            repo_root / "mobile/src/screens/AccountScreen.js",
            repo_root / "mobile/README.md",
        ]
        for path in files:
            text = path.read_text(encoding="utf-8")
            self.assertIsNone(
                re.search(r"\b(swagger|reviewer)\b", text, re.IGNORECASE),
                f"Unexpected reviewer/Swagger reference in {path.name}",
            )


if __name__ == "__main__":
    unittest.main()
