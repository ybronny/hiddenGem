import argparse
from datetime import datetime, timedelta, timezone
import re

from werkzeug.security import generate_password_hash

from app import get_db


OWNER_DEMO_TAG = "restaurant-owner-demo-v1"
DEMO_PASSWORD = "OwnerDemo!2026"
DEMO_CUSTOMERS = [
    "Amina Wanjiru", "Brian Otieno", "Chebet Kiptoo", "David Mwangi",
    "Esther Njeri", "Faith Achieng",
]
DEMO_STAFF = [
    ("Nia Kamau", "Floor manager", "Morning", "Active"),
    ("Tariq Odhiambo", "Head chef", "Evening", "Active"),
    ("Wairimu Maina", "Server", "Morning", "Active"),
    ("Musa Barasa", "Cashier", "Evening", "On break"),
]
ORDER_AGES_DAYS = [0, 0, 1, 1, 2, 4, 8, 15]
ORDER_STATUSES = ["Pending", "Preparing", "Ready", "Completed", "Completed", "Completed", "Cancelled", "Completed"]


def account_email(restaurant_name):
    slug = re.sub(r"[^a-z0-9]+", "-", restaurant_name.lower()).strip("-")
    return f"owner.{slug}@example.test"


def seed_demo_data():
    connection = get_db()
    accounts = []
    try:
        connection.execute("BEGIN IMMEDIATE")
        restaurants = connection.execute(
            "SELECT id, name FROM restaurants WHERE is_demo = 1 ORDER BY id"
        ).fetchall()
        if not restaurants:
            raise RuntimeError("Seed the demo restaurants before adding owner demo accounts.")

        now = datetime.now(timezone.utc)
        for restaurant in restaurants:
            email = account_email(restaurant["name"])
            user = connection.execute(
                "SELECT id, demo_tag FROM users WHERE email = ?", (email,)
            ).fetchone()
            if user and user["demo_tag"] != OWNER_DEMO_TAG:
                raise RuntimeError(f"Refusing to overwrite an untagged account: {email}")
            if user:
                user_id = user["id"]
                connection.execute(
                    """
                    UPDATE users SET name = ?, password_hash = ?, is_verified = 1,
                        role = 'restaurant_owner'
                    WHERE id = ?
                    """,
                    (f"{restaurant['name']} Owner", generate_password_hash(DEMO_PASSWORD), user_id),
                )
            else:
                cursor = connection.execute(
                    """
                    INSERT INTO users
                        (name, email, password_hash, verification_code, is_verified,
                         created_at, role, demo_tag)
                    VALUES (?, ?, ?, '', 1, ?, 'restaurant_owner', ?)
                    """,
                    (
                        f"{restaurant['name']} Owner",
                        email,
                        generate_password_hash(DEMO_PASSWORD),
                        now.isoformat(),
                        OWNER_DEMO_TAG,
                    ),
                )
                user_id = cursor.lastrowid

            existing_account = connection.execute(
                "SELECT restaurant_id FROM restaurant_owner_accounts WHERE user_id = ?",
                (user_id,),
            ).fetchone()
            if existing_account and existing_account["restaurant_id"] != restaurant["id"]:
                raise RuntimeError(f"Owner account {email} is already assigned to another restaurant.")
            existing_owner = connection.execute(
                "SELECT user_id FROM restaurant_owner_accounts WHERE restaurant_id = ?",
                (restaurant["id"],),
            ).fetchone()
            if existing_owner and existing_owner["user_id"] != user_id:
                raise RuntimeError(f"{restaurant['name']} already has a different owner account.")
            connection.execute(
                """
                INSERT OR IGNORE INTO restaurant_owner_accounts (user_id, restaurant_id)
                VALUES (?, ?)
                """,
                (user_id, restaurant["id"]),
            )
            accounts.append((restaurant["name"], email))

            menu_items = connection.execute(
                """
                SELECT id, name, price FROM menu_items
                WHERE restaurant_id = ? ORDER BY id
                """,
                (restaurant["id"],),
            ).fetchall()
            if not menu_items:
                raise RuntimeError(f"{restaurant['name']} needs menu items before owner orders can be seeded.")
            for index, age in enumerate(ORDER_AGES_DAYS):
                order_code = f"OWNER-DEMO-{restaurant['id']}-{index + 1:02d}"
                cursor = connection.execute(
                    """
                    INSERT OR IGNORE INTO owner_demo_orders
                        (restaurant_id, order_code, customer, table_number, status, source, created_at)
                    VALUES (?, ?, ?, ?, ?, 'Sample order', ?)
                    """,
                    (
                        restaurant["id"],
                        order_code,
                        DEMO_CUSTOMERS[index % len(DEMO_CUSTOMERS)],
                        f"{(index % 12) + 1:02d}" if index % 3 != 0 else None,
                        ORDER_STATUSES[index],
                        (now - timedelta(days=age, hours=index * 2)).isoformat(),
                    ),
                )
                if cursor.rowcount:
                    first_item = menu_items[index % len(menu_items)]
                    second_item = menu_items[(index + 1) % len(menu_items)]
                    connection.executemany(
                        """
                        INSERT INTO owner_demo_order_items
                            (order_id, menu_item_id, name, quantity, unit_price)
                        VALUES (?, ?, ?, ?, ?)
                        """,
                        [
                            (cursor.lastrowid, first_item["id"], first_item["name"], 1 + index % 2, first_item["price"]),
                            (cursor.lastrowid, second_item["id"], second_item["name"], 1, second_item["price"]),
                        ],
                    )

            connection.executemany(
                """
                INSERT OR IGNORE INTO owner_demo_staff
                    (restaurant_id, name, position, shift, status)
                VALUES (?, ?, ?, ?, ?)
                """,
                [
                    (restaurant["id"], name, position, shift, status)
                    for name, position, shift, status in DEMO_STAFF
                ],
            )
            if not connection.execute(
                "SELECT 1 FROM owner_demo_waiter_calls WHERE restaurant_id = ? LIMIT 1",
                (restaurant["id"],),
            ).fetchone():
                connection.executemany(
                    """
                    INSERT INTO owner_demo_waiter_calls
                        (restaurant_id, table_number, request, status, created_at)
                    VALUES (?, ?, ?, 'Open', ?)
                    """,
                    [
                        (restaurant["id"], "04", "Requesting the bill", (now - timedelta(minutes=8)).isoformat()),
                        (restaurant["id"], "09", "Need assistance", (now - timedelta(minutes=3)).isoformat()),
                    ],
                )
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()

    print(f"Seeded {len(accounts)} restaurant-owner demo accounts.")
    print(f"Shared demo password: {DEMO_PASSWORD}")
    for restaurant_name, email in accounts:
        print(f"  {restaurant_name}: {email}")


def cleanup_demo_data():
    connection = get_db()
    try:
        connection.execute("BEGIN IMMEDIATE")
        account_ids = [
            row["user_id"]
            for row in connection.execute(
                "SELECT user_id FROM restaurant_owner_accounts WHERE user_id IN "
                "(SELECT id FROM users WHERE demo_tag = ?)",
                (OWNER_DEMO_TAG,),
            ).fetchall()
        ]
        restaurant_ids = [
            row["restaurant_id"]
            for row in connection.execute(
                "SELECT restaurant_id FROM restaurant_owner_accounts WHERE user_id IN "
                "(SELECT id FROM users WHERE demo_tag = ?)",
                (OWNER_DEMO_TAG,),
            ).fetchall()
        ]
        if restaurant_ids:
            restaurant_marks = ",".join("?" for _ in restaurant_ids)
            order_ids = [
                row["id"]
                for row in connection.execute(
                    f"SELECT id FROM owner_demo_orders WHERE restaurant_id IN ({restaurant_marks})",
                    restaurant_ids,
                ).fetchall()
            ]
            if order_ids:
                order_marks = ",".join("?" for _ in order_ids)
                connection.execute(
                    f"DELETE FROM owner_demo_order_items WHERE order_id IN ({order_marks})",
                    order_ids,
                )
            connection.execute(
                f"DELETE FROM owner_demo_orders WHERE restaurant_id IN ({restaurant_marks})",
                restaurant_ids,
            )
            connection.execute(
                f"DELETE FROM owner_demo_waiter_calls WHERE restaurant_id IN ({restaurant_marks})",
                restaurant_ids,
            )
            connection.execute(
                f"DELETE FROM owner_demo_staff WHERE restaurant_id IN ({restaurant_marks})",
                restaurant_ids,
            )
        if account_ids:
            account_marks = ",".join("?" for _ in account_ids)
            connection.execute(
                f"DELETE FROM restaurant_owner_accounts WHERE user_id IN ({account_marks})",
                account_ids,
            )
        connection.execute("DELETE FROM users WHERE demo_tag = ?", (OWNER_DEMO_TAG,))
        connection.commit()
        print(f"Removed {len(account_ids)} tagged owner accounts and their sample dashboard data.")
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def main():
    parser = argparse.ArgumentParser(description="Seed or remove reversible restaurant-owner demo data.")
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--seed", action="store_true", help="Insert sample owner accounts and dashboard records.")
    action.add_argument("--cleanup", action="store_true", help="Remove only records inserted for the owner demo.")
    args = parser.parse_args()
    if args.seed:
        seed_demo_data()
    else:
        cleanup_demo_data()


if __name__ == "__main__":
    main()
