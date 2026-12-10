from datetime import datetime
from secrets import token_urlsafe
from zoneinfo import ZoneInfo

from app.auth import password_hash
from app.db import connect, init_db

SLUG = "demo-ubud"


def demo_user(db, role):
    username = f"visit-demo-{role}"
    account = db.execute(
        "SELECT id, role FROM users WHERE username = ?", (username,)
    ).fetchone()
    if account:
        if account["role"] != role:
            raise ValueError(f"Unexpected role for {username}")
        return account["id"]
    return db.execute(
        "INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)",
        (username, password_hash.hash(token_urlsafe(32)), role),
    ).lastrowid


def main():
    init_db()
    with connect(write=True) as db:
        if db.execute("SELECT id FROM destinations WHERE slug = ?", (SLUG,)).fetchone():
            print("demo-ubud already exists. No changes made.")
            return

        author = demo_user(db, "curator")
        reviewer = demo_user(db, "reviewer")
        destination_id = db.execute(
            "INSERT INTO destinations (slug) VALUES (?)", (SLUG,)
        ).lastrowid
        checked_on = datetime.now(ZoneInfo("Asia/Makassar")).date().isoformat()
        db.execute(
            """INSERT INTO revisions (
                destination_id, status, title, category, latitude, longitude,
                review, cost, access, etiquette, checked_on, field_notes,
                created_by, approved_by, published_at
            ) VALUES (?, 'published', 'Ubud (demo)', 'Culture', -8.5069, 115.2625,
                      ?, ?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))""",
            (
                destination_id,
                "This sample listing illustrates how to plan a cultural visit to Ubud.",
                "Check the latest costs with the venue or organiser.",
                "Confirm the meeting point with the organiser before travelling.",
                "Ask before taking photographs and follow the host's instructions.",
                checked_on,
                "Synthetic integration record. The date is the demo setup date; no field visit is recorded.",
                author,
                reviewer,
            ),
        )
    print("Published demo-ubud as a synthetic destination.")


if __name__ == "__main__":
    main()
