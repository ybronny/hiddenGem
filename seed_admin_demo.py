import argparse
from datetime import datetime, timedelta, timezone
import secrets

from werkzeug.security import generate_password_hash

from app import ADMIN_DEMO_TAG, get_db


DEMO_MEMBERS = [
    "Amina Wanjiru", "Brian Otieno", "Chebet Kiptoo", "David Mwangi",
    "Esther Njeri", "Faith Achieng", "George Kamau", "Hannah Wambui",
    "Ian Mutua", "Joyce Atieno", "Kevin Barasa", "Lydia Muthoni",
]
DEMO_TABLES = (
    "admin_demo_activities",
    "admin_demo_transactions",
    "admin_demo_orders",
    "admin_demo_messages",
    "admin_demo_team",
    "admin_demo_campaigns",
    "admin_demo_channels",
    "admin_demo_roles",
    "admin_demo_billing",
    "admin_demo_integrations",
    "admin_demo_support",
)
PENDING_DEMO_RESTAURANTS = {"Sahara Noir", "Pilau Corner"}


def seed_demo_data():
    connection = get_db()
    try:
        connection.execute("BEGIN IMMEDIATE")
        restaurants = connection.execute(
            "SELECT id, name, is_verified FROM restaurants ORDER BY id"
        ).fetchall()
        if not restaurants:
            raise RuntimeError("Seed restaurants before adding admin demo data.")
        for restaurant in restaurants:
            if restaurant["name"] in PENDING_DEMO_RESTAURANTS:
                connection.execute(
                    """
                    INSERT OR IGNORE INTO admin_demo_restaurant_state
                        (restaurant_id, previous_is_verified)
                    VALUES (?, ?)
                    """,
                    (restaurant["id"], restaurant["is_verified"]),
                )
                connection.execute(
                    "UPDATE restaurants SET is_verified = 0 WHERE id = ?",
                    (restaurant["id"],),
                )

        members = []
        member_days = [0, 1, 2, 4, 6, 9, 13, 20, 28, 40, 65, 95]
        now = datetime.now(timezone.utc)
        for index, name in enumerate(DEMO_MEMBERS):
            email = f"admin-demo.member{index + 1:02d}@example.test"
            is_verified = int(index not in {2, 7, 10})
            existing = connection.execute(
                "SELECT id, demo_tag FROM users WHERE email = ?", (email,)
            ).fetchone()
            if existing and existing["demo_tag"] != ADMIN_DEMO_TAG:
                raise RuntimeError(f"Refusing to overwrite an untagged account: {email}")
            if existing:
                user_id = existing["id"]
                connection.execute(
                    "UPDATE users SET name = ?, is_verified = ? WHERE id = ?",
                    (name, is_verified, user_id),
                )
            else:
                cursor = connection.execute(
                    """
                    INSERT INTO users
                        (name, email, password_hash, verification_code, is_verified, created_at, role, demo_tag)
                    VALUES (?, ?, ?, '', ?, ?, 'user', ?)
                    """,
                    (
                        name,
                        email,
                        generate_password_hash(secrets.token_urlsafe(32)),
                        is_verified,
                        (now - timedelta(days=member_days[index])).isoformat(),
                        ADMIN_DEMO_TAG,
                    ),
                )
                user_id = cursor.lastrowid
            members.append({"id": user_id, "name": name})

        favorite_events = []
        for index in range(24):
            member_index = index % len(members)
            cycle = index // len(members)
            restaurant_index = (member_index * 5 + 2 + cycle * 3) % len(restaurants)
            restaurant = restaurants[restaurant_index]
            member = members[member_index]
            connection.execute(
                "INSERT OR IGNORE INTO favorites (user_id, restaurant_id) VALUES (?, ?)",
                (member["id"], restaurant["id"]),
            )
            favorite_events.append((
                f"FAV-DEMO-{index + 1:04d}",
                member["name"],
                f"Saved {restaurant['name']}",
                "Saved",
                (now - timedelta(hours=index * 7)).isoformat(),
            ))
        connection.executemany(
            """
            INSERT OR IGNORE INTO admin_demo_activities
                (reference, customer, activity, status, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            favorite_events,
        )

        transactions = []
        for index in range(18):
            member = members[index % len(members)]
            restaurant = restaurants[(index * 3) % len(restaurants)]
            transactions.append((
                f"TXN-DEMO-{index + 1:04d}",
                member["name"],
                restaurant["name"],
                [1850, 3200, 2450, 4600, 1250, 5800][index % 6],
                ["M-Pesa · demo", "Card · demo", "Cash · demo"][index % 3],
                ["Completed", "Completed", "Pending", "Refunded"][index % 4],
                (now - timedelta(days=index * 2)).isoformat(),
            ))
        connection.executemany(
            """
            INSERT OR IGNORE INTO admin_demo_transactions
                (reference, customer, restaurant, amount, method, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            transactions,
        )

        orders = []
        for index, transaction in enumerate(transactions[:12]):
            orders.append((
                f"ORD-DEMO-{index + 1:04d}",
                transaction[1],
                transaction[2],
                1 + index % 4,
                transaction[3],
                ["Delivered", "Preparing", "Pending", "Cancelled"][index % 4],
                transaction[6],
            ))
        connection.executemany(
            """
            INSERT OR IGNORE INTO admin_demo_orders
                (order_id, customer, restaurant, items, total, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            orders,
        )

        messages = [
            (f"MSG-DEMO-{index + 1:03d}", members[index % len(members)]["name"],
             ["Restaurant listing question", "Account verification help", "Favorite list feedback", "Opening hours update"][index % 4],
             ["Website", "Email", "Website", "In-app · demo"][index % 4],
             ["Open", "Replied", "Resolved", "Open"][index % 4],
             (now - timedelta(days=index * 3)).isoformat())
            for index in range(8)
        ]
        connection.executemany(
            """
            INSERT OR IGNORE INTO admin_demo_messages
                (reference, customer, subject, channel, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            messages,
        )

        team = [
            ("Nia Kamau", "Platform manager", 42, 8, "Active"),
            ("Tariq Odhiambo", "Customer support", 36, 12, "Active"),
            ("Wairimu Maina", "Content reviewer", 29, 16, "Active"),
            ("Musa Barasa", "Listing reviewer", 24, 19, "Away"),
        ]
        connection.executemany(
            "INSERT OR IGNORE INTO admin_demo_team (name, role, tasks, response_minutes, status) VALUES (?, ?, ?, ?, ?)",
            team,
        )

        campaigns = [
            ("Welcome to Hidden Gem", "New members", 1240, 186, "Active"),
            ("Nairobi weekend picks", "All members", 2960, 423, "Active"),
            ("Coastal cuisine spotlight", "Food explorers", 1780, 214, "Scheduled"),
            ("Hidden Gem favourites", "Returning members", 940, 153, "Ended"),
        ]
        connection.executemany(
            "INSERT OR IGNORE INTO admin_demo_campaigns (campaign, audience, reach, clicks, status) VALUES (?, ?, ?, ?, ?)",
            campaigns,
        )

        channels = [
            ("Website", 8420, 186, "42%"),
            ("Instagram", 5630, 124, "28%"),
            ("Direct", 3710, 91, "19%"),
            ("Partner links", 2120, 43, "11%"),
        ]
        connection.executemany(
            "INSERT OR IGNORE INTO admin_demo_channels (channel, visits, signups, share) VALUES (?, ?, ?, ?)",
            channels,
        )

        roles = [
            ("Superadmin", 1, "All platform settings", "Full access"),
            ("Platform manager", 2, "Listings, reports, members", "Managed"),
            ("Content reviewer", 3, "Listings and offers", "Limited"),
            ("Customer support", 4, "Members and support tickets", "Limited"),
        ]
        connection.executemany(
            "INSERT OR IGNORE INTO admin_demo_roles (role, members, permissions, access) VALUES (?, ?, ?, ?)",
            roles,
        )

        billing = [
            (f"INV-DEMO-{1042 - index}", "Pro · demo" if index % 2 == 0 else "Starter · demo",
             4900 if index % 2 == 0 else 1900, "Paid" if index != 2 else "Pending",
             (now - timedelta(days=index * 30 + 2)).date().isoformat())
            for index in range(4)
        ]
        connection.executemany(
            "INSERT OR IGNORE INTO admin_demo_billing (reference, plan, amount, status, issued) VALUES (?, ?, ?, ?, ?)",
            billing,
        )

        integrations = [
            ("Maps directory", "Restaurant discovery", "Connected", "8 minutes ago"),
            ("Email notifications", "Member verification", "Connected", "15 minutes ago"),
            ("Analytics preview", "Demo traffic reporting", "Demo mode", "Just now"),
            ("Payment gateway", "Not configured in Hidden Gem", "Not configured", "—"),
        ]
        connection.executemany(
            "INSERT OR IGNORE INTO admin_demo_integrations (service, purpose, status, last_sync) VALUES (?, ?, ?, ?)",
            integrations,
        )

        support = [
            (f"CASE-DEMO-{index + 1:03d}", members[(index + 2) % len(members)]["name"],
             ["Account access", "Listing correction", "Verification question", "Favorite list issue"][index % 4],
             ["Normal", "High", "Normal", "Low"][index % 4],
             ["Open", "In progress", "Resolved", "Open"][index % 4],
             (now - timedelta(days=index * 4)).isoformat())
            for index in range(7)
        ]
        connection.executemany(
            """
            INSERT OR IGNORE INTO admin_demo_support
                (reference, customer, topic, priority, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            support,
        )
        connection.commit()
        print("Demo members, favorites, and dashboard modules are stored in the database.")
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def cleanup_demo_data():
    connection = get_db()
    try:
        connection.execute("BEGIN IMMEDIATE")
        connection.execute(
            "DELETE FROM favorites WHERE user_id IN (SELECT id FROM users WHERE demo_tag = ?)",
            (ADMIN_DEMO_TAG,),
        )
        connection.execute(
            """
            UPDATE restaurants
            SET is_verified = (
                SELECT previous_is_verified
                FROM admin_demo_restaurant_state
                WHERE restaurant_id = restaurants.id
            )
            WHERE id IN (SELECT restaurant_id FROM admin_demo_restaurant_state)
            """
        )
        restored_restaurants = connection.execute(
            "SELECT COUNT(*) FROM admin_demo_restaurant_state"
        ).fetchone()[0]
        connection.execute("DELETE FROM admin_demo_restaurant_state")
        deleted_users = connection.execute(
            "DELETE FROM users WHERE demo_tag = ?", (ADMIN_DEMO_TAG,)
        ).rowcount
        deleted_rows = 0
        for table in DEMO_TABLES:
            deleted_rows += connection.execute(f"DELETE FROM {table}").rowcount
        connection.commit()
        print(
            f"Removed {deleted_users} tagged demo members and {deleted_rows} demo module/activity rows; "
            f"restored {restored_restaurants} restaurant verification states."
        )
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def main():
    parser = argparse.ArgumentParser(description="Seed or remove reversible Hidden Gem admin demo data.")
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--seed", action="store_true", help="Insert sample records into the local SQLite database.")
    action.add_argument("--cleanup", action="store_true", help="Remove only records inserted by this demo seeder.")
    args = parser.parse_args()
    if args.seed:
        seed_demo_data()
    else:
        cleanup_demo_data()


if __name__ == "__main__":
    main()
