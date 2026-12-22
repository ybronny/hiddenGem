from datetime import datetime, timedelta, timezone
from functools import wraps
import os
import secrets
import sqlite3

import resend
from dotenv import load_dotenv
from flask import Flask, jsonify, render_template, request, session
from werkzeug.security import check_password_hash, generate_password_hash


load_dotenv()
app = Flask(__name__)
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "hidden-gem-dev-key")
DATABASE = os.path.join(os.path.dirname(__file__), "hidden_gem.db")
ADMIN_DEMO_TAG = "admin-dashboard-preview-v1"

RESTAURANTS = [
    ("Ember & Oak", "Contemporary African", "Westlands", "4.9", "Premium", "1.2 km", "steakhouse, date night, whisky", "#30251D", "A dramatic Nairobi steakhouse pairing flame-grilled Kenyan cuts with contemporary African flavours.", "4:00 PM - 11:30 PM", "+254 700 100 101", "demo@emberandoak.co.ke", "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1800&q=85", "1"),
    ("The Swahili Manor", "Swahili Fine Dining", "Karen", "4.8", "Premium", "8.4 km", "coastal, fine dining, romantic", "#A64B32", "Refined coastal Kenyan cuisine served in an elegant garden setting.", "12:00 PM - 10:30 PM", "+254 700 100 102", "demo@swahilimanor.co.ke", "https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=1800&q=85", "1"),
    ("Palazzo Verde", "Italian", "Kilimani", "4.7", "Premium", "3.8 km", "pasta, wine, rooftop", "#30251D", "Handmade pasta and Italian classics with a polished Nairobi rooftop atmosphere.", "11:30 AM - 11:00 PM", "+254 700 100 103", "demo@palazzoverde.co.ke", "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1800&q=85", "1"),
    ("Sahara Noir", "Modern African", "CBD", "4.9", "Premium", "0.8 km", "cocktails, tasting menu, luxury", "#171714", "An immersive tasting-menu experience celebrating ingredients across the continent.", "5:30 PM - 12:00 AM", "+254 700 100 104", "demo@saharanoir.co.ke", "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1800&q=85", "1"),
    ("Nyama Junction", "Kenyan Nyama Choma", "Lavington", "4.7", "Mid-range", "5.1 km", "nyama choma, family, grill", "#A64B32", "Generous open-fire grilling, bountiful sides and relaxed Kenyan hospitality.", "11:00 AM - 10:00 PM", "+254 700 100 105", "demo@nymajunction.co.ke", "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=1800&q=85", "1"),
    ("The Lamu Room", "Coastal Kenyan", "Ruiru", "4.6", "Mid-range", "18 km", "seafood, swahili, family", "#30251D", "Comforting Swahili favourites inspired by the spice routes and the Kenyan coast.", "10:30 AM - 9:30 PM", "+254 700 100 106", "demo@lamuroom.co.ke", "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=1800&q=85", "1"),
    ("Kijani & Bun", "Burger & Grill", "Thika", "4.5", "Mid-range", "42 km", "burgers, smoothies, brunch", "#D6A83C", "A bright modern grill known for bold burgers, fresh shakes and easygoing brunches.", "8:00 AM - 9:00 PM", "+254 700 100 107", "demo@kijaniandbun.co.ke", "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1800&q=85", "1"),
    ("Mama Wanjiku's", "Traditional Kenyan", "Kasarani", "4.8", "Mid-range", "12 km", "local, family, ugali", "#D6A83C", "A warm neighbourhood table serving generous, familiar Kenyan dishes.", "7:30 AM - 8:30 PM", "+254 700 100 108", "demo@mama-wanjiku.co.ke", "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1800&q=85", "1"),
    ("Corner Chapati", "Chapati & Stew", "Ngara", "4.6", "Budget-friendly", "2.6 km", "chapati, stew, quick lunch", "#A64B32", "Soft, layered chapatis and deeply flavoured stews at a local everyday favourite.", "6:30 AM - 8:00 PM", "+254 700 100 109", "demo@cornerchapati.co.ke", "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=1800&q=85", "1"),
    ("Nairobi Street Spice", "Street Food", "Kiambu", "4.5", "Budget-friendly", "14 km", "street food, snacks, quick bite", "#30251D", "Smoky grills and lively Kenyan street bites made for fast, flavourful meals.", "10:00 AM - 9:00 PM", "+254 700 100 110", "demo@nairobistreetspice.co.ke", "https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=1800&q=85", "1"),
    ("Pilau Corner", "Pilau & Biryani", "Ruiru", "4.7", "Budget-friendly", "19 km", "pilau, biryani, affordable", "#D6A83C", "Fragrant spiced rice, tender meats and satisfying classics served all day.", "8:00 AM - 9:00 PM", "+254 700 100 111", "demo@pilaucorner.co.ke", "https://images.unsplash.com/photo-1563379926898-05f4575a45d8?auto=format&fit=crop&w=1800&q=85", "1"),
    ("Mbogi Local", "Kenyan Local Joint", "Kasarani", "4.4", "Budget-friendly", "11 km", "local, breakfast, tea", "#30251D", "No-fuss Kenyan breakfasts, tea and satisfying lunchtime staples.", "6:00 AM - 7:30 PM", "+254 700 100 112", "demo@mbogilocal.co.ke", "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1800&q=85", "1"),
]


def get_db():
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    return connection


def init_db():
    connection = get_db()
    connection.executescript(
        """
        CREATE TABLE IF NOT EXISTS restaurants (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            cuisine TEXT NOT NULL,
            neighborhood TEXT NOT NULL,
            rating REAL NOT NULL,
            price TEXT NOT NULL,
            distance TEXT NOT NULL,
            tags TEXT NOT NULL,
            color TEXT NOT NULL,
            description TEXT NOT NULL,
            opening_hours TEXT,
            contact_phone TEXT,
            contact_email TEXT,
            hero_image TEXT,
            is_demo INTEGER NOT NULL DEFAULT 1,
            story TEXT,
            gallery TEXT,
            delivery INTEGER NOT NULL DEFAULT 0,
            offers_drinks INTEGER NOT NULL DEFAULT 1,
            promotion TEXT,
            is_verified INTEGER NOT NULL DEFAULT 1
        );
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            verification_code TEXT NOT NULL,
            is_verified INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS favorites (
            user_id INTEGER NOT NULL,
            restaurant_id INTEGER NOT NULL,
            PRIMARY KEY (user_id, restaurant_id),
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (restaurant_id) REFERENCES restaurants(id)
        );
        """
    )
    restaurant_columns = {row["name"] for row in connection.execute("PRAGMA table_info(restaurants)").fetchall()}
    additions = {
        "opening_hours": "TEXT",
        "contact_phone": "TEXT",
        "contact_email": "TEXT",
        "hero_image": "TEXT",
        "is_demo": "INTEGER NOT NULL DEFAULT 1",
        "story": "TEXT",
        "gallery": "TEXT",
        "delivery": "INTEGER NOT NULL DEFAULT 0",
        "offers_drinks": "INTEGER NOT NULL DEFAULT 1",
        "promotion": "TEXT",
        "is_verified": "INTEGER NOT NULL DEFAULT 1",
    }
    for column, column_type in additions.items():
        if column not in restaurant_columns:
            connection.execute(f"ALTER TABLE restaurants ADD COLUMN {column} {column_type}")

    connection.executescript(
        """
        CREATE TABLE IF NOT EXISTS drinks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            restaurant_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            description TEXT,
            price INTEGER NOT NULL,
            image TEXT,
            alcoholic INTEGER NOT NULL DEFAULT 0,
            FOREIGN KEY (restaurant_id) REFERENCES restaurants(id)
        );
        CREATE TABLE IF NOT EXISTS menu_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            restaurant_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            description TEXT,
            price INTEGER NOT NULL,
            image TEXT,
            featured INTEGER NOT NULL DEFAULT 0,
            FOREIGN KEY (restaurant_id) REFERENCES restaurants(id)
        );
        CREATE TABLE IF NOT EXISTS admin_demo_activities (
            reference TEXT PRIMARY KEY,
            customer TEXT NOT NULL,
            activity TEXT NOT NULL,
            status TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS admin_demo_transactions (
            reference TEXT PRIMARY KEY,
            customer TEXT NOT NULL,
            restaurant TEXT NOT NULL,
            amount INTEGER NOT NULL,
            method TEXT NOT NULL,
            status TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS admin_demo_orders (
            order_id TEXT PRIMARY KEY,
            customer TEXT NOT NULL,
            restaurant TEXT NOT NULL,
            items INTEGER NOT NULL,
            total INTEGER NOT NULL,
            status TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS admin_demo_messages (
            reference TEXT PRIMARY KEY,
            customer TEXT NOT NULL,
            subject TEXT NOT NULL,
            channel TEXT NOT NULL,
            status TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS admin_demo_team (
            name TEXT PRIMARY KEY,
            role TEXT NOT NULL,
            tasks INTEGER NOT NULL,
            response_minutes INTEGER NOT NULL,
            status TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS admin_demo_campaigns (
            campaign TEXT PRIMARY KEY,
            audience TEXT NOT NULL,
            reach INTEGER NOT NULL,
            clicks INTEGER NOT NULL,
            status TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS admin_demo_channels (
            channel TEXT PRIMARY KEY,
            visits INTEGER NOT NULL,
            signups INTEGER NOT NULL,
            share TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS admin_demo_roles (
            role TEXT PRIMARY KEY,
            members INTEGER NOT NULL,
            permissions TEXT NOT NULL,
            access TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS admin_demo_billing (
            reference TEXT PRIMARY KEY,
            plan TEXT NOT NULL,
            amount INTEGER NOT NULL,
            status TEXT NOT NULL,
            issued TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS admin_demo_integrations (
            service TEXT PRIMARY KEY,
            purpose TEXT NOT NULL,
            status TEXT NOT NULL,
            last_sync TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS admin_demo_support (
            reference TEXT PRIMARY KEY,
            customer TEXT NOT NULL,
            topic TEXT NOT NULL,
            priority TEXT NOT NULL,
            status TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS admin_demo_restaurant_state (
            restaurant_id INTEGER PRIMARY KEY,
            previous_is_verified INTEGER NOT NULL
        );
        """
    )
    user_columns = {row["name"] for row in connection.execute("PRAGMA table_info(users)").fetchall()}
    if "role" not in user_columns:
        connection.execute("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user'")
    if "demo_tag" not in user_columns:
        connection.execute("ALTER TABLE users ADD COLUMN demo_tag TEXT")

    superadmin_username = os.environ.get("SUPERADMIN_USERNAME", "admin").strip().lower()
    superadmin_password = os.environ.get("SUPERADMIN_PASSWORD", "M$L+123")
    superadmin_email = os.environ.get("SUPERADMIN_EMAIL", "admin@hiddengem.local").strip().lower()
    superadmin = connection.execute(
        "SELECT * FROM users WHERE name = ? COLLATE NOCASE OR email = ?",
        (superadmin_username, superadmin_email),
    ).fetchone()
    if superadmin:
        connection.execute(
            "UPDATE users SET name=?, email=?, password_hash=?, is_verified=1, role='superadmin' WHERE id=?",
            (superadmin_username, superadmin_email, generate_password_hash(superadmin_password), superadmin["id"]),
        )
    else:
        connection.execute(
            "INSERT INTO users (name, email, password_hash, verification_code, is_verified, created_at, role) VALUES (?, ?, ?, '', 1, ?, 'superadmin')",
            (superadmin_username, superadmin_email, generate_password_hash(superadmin_password), datetime.now(timezone.utc).isoformat()),
        )

    restaurant_count = connection.execute("SELECT COUNT(*) FROM restaurants").fetchone()[0]
    expected_names = {row[0] for row in RESTAURANTS}
    current_names = {row[0] for row in connection.execute("SELECT name FROM restaurants").fetchall()}
    if restaurant_count != 12 or not expected_names.issubset(current_names):
        connection.execute("DELETE FROM favorites")
        connection.execute("DELETE FROM drinks")
        connection.execute("DELETE FROM menu_items")
        connection.execute("DELETE FROM restaurants")
        connection.executemany(
            "INSERT INTO restaurants (name, cuisine, neighborhood, rating, price, distance, tags, color, description, opening_hours, contact_phone, contact_email, hero_image, is_demo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            RESTAURANTS,
        )

    for restaurant in connection.execute("SELECT id, name, hero_image, price, neighborhood FROM restaurants").fetchall():
        delivery = 1 if restaurant["price"] != "Premium" or restaurant["id"] % 3 != 0 else 0
        promotion = (
            "Lunch tasting menu from KSh 1,800"
            if restaurant["price"] == "Premium"
            else "Free Kenyan tea with weekday lunch"
            if restaurant["price"] == "Mid-range"
            else "10% off for first pickup orders"
        )
        gallery = "\n".join([
            restaurant["hero_image"],
            "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1544148103-0773bf10d330?auto=format&fit=crop&w=1200&q=80",
        ])
        story = f"A demo Kenyan dining concept rooted in {restaurant['neighborhood']}, bringing together local hospitality, considered flavours and a welcoming sense of place."
        connection.execute(
            "UPDATE restaurants SET story=?, gallery=?, delivery=?, offers_drinks=1, promotion=? WHERE id=?",
            (story, gallery, delivery, promotion, restaurant["id"]),
        )

    if connection.execute("SELECT COUNT(*) FROM menu_items").fetchone()[0] == 0:
        menu_rows = []
        for restaurant in connection.execute("SELECT id, price FROM restaurants").fetchall():
            if restaurant["price"] == "Premium":
                menu_rows.extend([
                    (restaurant["id"], "Coastal crayfish sugo", "Signature", "Crayfish, coconut, lemon grass and fresh pasta", 5200, 1),
                    (restaurant["id"], "Nyama tasting plate", "From the fire", "Local beef, bone marrow butter and roasted roots", 6800, 1),
                    (restaurant["id"], "Garden kachumbari", "Small plates", "Tomato, red onion, herbs and citrus", 1800, 0),
                ])
            elif restaurant["price"] == "Mid-range":
                menu_rows.extend([
                    (restaurant["id"], "Grilled nyama platter", "Mains", "Beef, chicken, kachumbari and ugali", 1450, 1),
                    (restaurant["id"], "Coconut beef curry", "Mains", "Coastal spices, pilau rice and kachumbari", 1250, 1),
                    (restaurant["id"], "Chapati garden bowl", "Light plates", "Seasonal vegetables, beans and house relish", 780, 0),
                ])
            else:
                menu_rows.extend([
                    (restaurant["id"], "Chapati and beef stew", "Main meals", "Soft chapati with slow-cooked beef stew", 420, 1),
                    (restaurant["id"], "Vegetable pilau", "Main meals", "Fragrant spiced rice with kachumbari", 280, 1),
                    (restaurant["id"], "Mandazi plate", "Snacks", "Three warm mandazi with spiced sugar", 150, 0),
                ])
        connection.executemany(
            "INSERT INTO menu_items (restaurant_id, name, category, description, price, featured) VALUES (?, ?, ?, ?, ?, ?)",
            menu_rows,
        )

    if connection.execute("SELECT COUNT(*) FROM drinks").fetchone()[0] == 0:
        drink_rows = []
        for restaurant in connection.execute("SELECT id, price FROM restaurants").fetchall():
            restaurant_id = restaurant["id"]
            if restaurant["price"] == "Premium":
                drink_rows.extend([
                    (restaurant_id, "Nairobi Dawa", "Cocktails", "Honey, lime, dawa syrup and your choice of spirit", 950, 1),
                    (restaurant_id, "Passion & Ginger Cooler", "Mocktails", "Fresh passion fruit, ginger and sparkling water", 650, 0),
                    (restaurant_id, "Kenyan Coffee", "Coffee", "Locally roasted single-origin brew", 520, 0),
                ])
            elif restaurant["price"] == "Mid-range":
                drink_rows.extend([
                    (restaurant_id, "Mango Passion Juice", "Fresh juices", "Fresh mango and passion fruit blend", 380, 0),
                    (restaurant_id, "Vanilla Milkshake", "Milkshakes", "Creamy vanilla shake topped with biscuit crumb", 450, 0),
                    (restaurant_id, "Fresh Tamarind", "Traditional Kenyan drinks", "Sweet-tart tamarind drink served chilled", 280, 0),
                ])
            else:
                drink_rows.extend([
                    (restaurant_id, "Passion Juice", "Fresh juices", "Seasonal passion fruit juice", 180, 0),
                    (restaurant_id, "Kenyan Tea", "Tea", "Milk tea with cardamom", 120, 0),
                    (restaurant_id, "Soda", "Soft drinks", "Chilled soft drink", 140, 0),
                ])
        connection.executemany(
            "INSERT INTO drinks (restaurant_id, name, category, description, price, alcoholic) VALUES (?, ?, ?, ?, ?, ?)",
            drink_rows,
        )
    connection.commit()
    connection.close()


def current_user():
    user_id = session.get("user_id")
    if not user_id:
        return None
    connection = get_db()
    user = connection.execute("SELECT id, name, email, is_verified, role FROM users WHERE id = ?", (user_id,)).fetchone()
    connection.close()
    return user


def login_required(handler):
    @wraps(handler)
    def wrapped(*args, **kwargs):
        if not current_user():
            return jsonify({"error": "Please log in to continue."}), 401
        return handler(*args, **kwargs)
    return wrapped


def superadmin_required(handler):
    @wraps(handler)
    def wrapped(*args, **kwargs):
        user = current_user()
        if not user:
            return jsonify({"error": "Please log in to continue."}), 401
        if user["role"] != "superadmin":
            return jsonify({"error": "Superadmin access required."}), 403
        return handler(*args, **kwargs)
    return wrapped


def restaurant_json(row, favorite_ids=()):
    item = dict(row)
    item["tags"] = [tag.strip() for tag in item["tags"].split(",")]
    item["is_favorite"] = item["id"] in favorite_ids
    item["gallery"] = [image for image in (item.get("gallery") or "").split("\n") if image]
    return item


def send_verification_email(recipient, code):
    resend.api_key = os.environ["RESEND_API_KEY"]
    resend.Emails.send(
        {
            "from": os.environ["MAIL_FROM"],
            "to": [recipient],
            "subject": "Verify your Hidden Gem account",
            "html": f"<p>Your Hidden Gem verification code is <strong>{code}</strong>.</p>",
            "text": f"Your Hidden Gem verification code is {code}.",
        }
    )


@app.get("/")
def index():
    return render_template("index.html")


@app.get("/api/restaurants")
def restaurants():
    query = request.args.get("q", "").strip()
    cuisine = request.args.get("cuisine", "All cuisines")
    price = request.args.get("price", "All prices")
    location = request.args.get("location", "All locations")
    delivery = request.args.get("delivery", "")
    promotions = request.args.get("promotions", "")
    drinks = request.args.get("drinks", "")
    sort = request.args.get("sort", "recommended")
    connection = get_db()
    sql = "SELECT * FROM restaurants WHERE is_verified = 1 AND (name LIKE ? OR cuisine LIKE ? OR neighborhood LIKE ? OR tags LIKE ?)"
    term = f"%{query}%"
    params = [term, term, term, term]
    if cuisine != "All cuisines":
        sql += " AND cuisine = ?"
        params.append(cuisine)
    if price != "All prices":
        sql += " AND price = ?"
        params.append(price)
    if location != "All locations":
        sql += " AND neighborhood = ?"
        params.append(location)
    if delivery == "1":
        sql += " AND delivery = 1"
    if promotions == "1":
        sql += " AND promotion IS NOT NULL"
    if drinks == "1":
        sql += " AND offers_drinks = 1"
    sql += " ORDER BY " + ("rating DESC" if sort == "rating" else "name ASC" if sort == "name" else "id ASC")
    rows = connection.execute(sql, params).fetchall()
    user = current_user()
    favorite_ids = set()
    if user:
        favorite_ids = {row[0] for row in connection.execute("SELECT restaurant_id FROM favorites WHERE user_id = ?", (user["id"],)).fetchall()}
    connection.close()
    return jsonify({"restaurants": [restaurant_json(row, favorite_ids) for row in rows], "count": len(rows)})


@app.get("/api/session")
def session_info():
    user = current_user()
    return jsonify({"user": dict(user) if user else None})


@app.get("/api/restaurants/<int:restaurant_id>")
def restaurant_detail(restaurant_id):
    connection = get_db()
    row = connection.execute(
        "SELECT * FROM restaurants WHERE id = ? AND is_verified = 1", (restaurant_id,)
    ).fetchone()
    if not row:
        connection.close()
        return jsonify({"error": "Restaurant not found."}), 404
    user = current_user()
    favorite_ids = set()
    if user:
        favorite_ids = {item[0] for item in connection.execute("SELECT restaurant_id FROM favorites WHERE user_id = ?", (user["id"],)).fetchall()}
    menu = [dict(item) for item in connection.execute("SELECT * FROM menu_items WHERE restaurant_id = ? ORDER BY featured DESC, id", (restaurant_id,)).fetchall()]
    drinks = [dict(item) for item in connection.execute("SELECT * FROM drinks WHERE restaurant_id = ? ORDER BY category, name", (restaurant_id,)).fetchall()]
    connection.close()
    return jsonify({"restaurant": restaurant_json(row, favorite_ids), "menu": menu, "drinks": drinks})


@app.get("/api/drinks")
def drinks():
    category = request.args.get("category", "All categories").strip()
    max_price = request.args.get("max_price", "").strip()
    connection = get_db()
    sql = """
        SELECT d.*, r.name AS restaurant_name, r.neighborhood, r.price AS restaurant_price,
               r.hero_image AS restaurant_image
        FROM drinks d
        JOIN restaurants r ON r.id = d.restaurant_id
        WHERE r.is_verified = 1
    """
    params = []
    if category != "All categories":
        sql += " AND d.category = ?"
        params.append(category)
    if max_price.isdigit():
        sql += " AND d.price <= ?"
        params.append(int(max_price))
    sql += " ORDER BY d.category, d.price"
    rows = [dict(row) for row in connection.execute(sql, params).fetchall()]
    connection.close()
    return jsonify({"drinks": rows, "count": len(rows)})


@app.post("/api/register")
def register():
    payload = request.get_json() or {}
    name = payload.get("name", "").strip()
    email = payload.get("email", "").strip().lower()
    password = payload.get("password", "")
    if not name or not email or len(password) < 8:
        return jsonify({"error": "Add your name, a valid email, and a password of at least 8 characters."}), 400
    if not os.environ.get("RESEND_API_KEY") or not os.environ.get("MAIL_FROM"):
        return jsonify({"error": "Email verification is not configured yet."}), 503
    code = str(secrets.randbelow(900000) + 100000)
    connection = get_db()
    try:
        cursor = connection.execute(
            "INSERT INTO users (name, email, password_hash, verification_code, created_at) VALUES (?, ?, ?, ?, ?)",
            (name, email, generate_password_hash(password), code, datetime.now(timezone.utc).isoformat()),
        )
        connection.commit()
    except sqlite3.IntegrityError:
        connection.close()
        return jsonify({"error": "An account with that email already exists."}), 409
    connection.close()
    try:
        send_verification_email(email, code)
    except Exception:
        app.logger.exception("Failed to send verification email")
        connection = get_db()
        connection.execute("DELETE FROM users WHERE id = ? AND is_verified = 0", (cursor.lastrowid,))
        connection.commit()
        connection.close()
        return jsonify({"error": "We couldn't send the verification email. Please try registering again."}), 502
    session["pending_user_id"] = cursor.lastrowid
    return jsonify({"message": "Account created. Check your email for the verification code."})


@app.post("/api/verify")
def verify():
    payload = request.get_json() or {}
    code = payload.get("code", "").strip()
    user_id = session.get("pending_user_id")
    connection = get_db()
    user = connection.execute("SELECT id, verification_code FROM users WHERE id = ?", (user_id,)).fetchone()
    if not user or user["verification_code"] != code:
        connection.close()
        return jsonify({"error": "That verification code is not correct."}), 400
    connection.execute("UPDATE users SET is_verified = 1 WHERE id = ?", (user_id,))
    connection.commit()
    connection.close()
    session.pop("pending_user_id", None)
    session["user_id"] = user_id
    return jsonify({"message": "Your email has been verified."})


@app.post("/api/login")
def login():
    payload = request.get_json() or {}
    identifier = payload.get("email", "").strip().lower()
    connection = get_db()
    user = connection.execute(
        "SELECT * FROM users WHERE email = ? OR name = ? COLLATE NOCASE",
        (identifier, identifier),
    ).fetchone()
    connection.close()
    if not user or not check_password_hash(user["password_hash"], payload.get("password", "")):
        return jsonify({"error": "Email or password is incorrect."}), 401
    if not user["is_verified"]:
        session["pending_user_id"] = user["id"]
        return jsonify({"error": "Please verify your email before logging in.", "needs_verification": True}), 403
    session["user_id"] = user["id"]
    return jsonify({
        "message": f"Welcome back, {user['name']}!",
        "user": {"id": user["id"], "name": user["name"], "email": user["email"], "role": user["role"]},
    })


@app.post("/api/logout")
def logout():
    session.clear()
    return jsonify({"message": "Logged out."})


@app.post("/api/favorites/<int:restaurant_id>")
@login_required
def favorite(restaurant_id):
    user = current_user()
    connection = get_db()
    existing = connection.execute("SELECT 1 FROM favorites WHERE user_id = ? AND restaurant_id = ?", (user["id"], restaurant_id)).fetchone()
    if existing:
        connection.execute("DELETE FROM favorites WHERE user_id = ? AND restaurant_id = ?", (user["id"], restaurant_id))
        saved = False
    else:
        restaurant = connection.execute(
            "SELECT is_verified FROM restaurants WHERE id = ?", (restaurant_id,)
        ).fetchone()
        if not restaurant or not restaurant["is_verified"]:
            connection.close()
            return jsonify({"error": "Restaurant not found."}), 404
        connection.execute("INSERT OR IGNORE INTO favorites (user_id, restaurant_id) VALUES (?, ?)", (user["id"], restaurant_id))
        saved = True
    connection.commit()
    connection.close()
    return jsonify({"saved": saved})


@app.get("/api/admin/stats")
@superadmin_required
def admin_stats():
    connection = get_db()
    summary = {
        "users": connection.execute("SELECT COUNT(*) FROM users WHERE role != 'superadmin'").fetchone()[0],
        "verified_users": connection.execute("SELECT COUNT(*) FROM users WHERE role != 'superadmin' AND is_verified = 1").fetchone()[0],
        "unverified_users": connection.execute("SELECT COUNT(*) FROM users WHERE role != 'superadmin' AND is_verified = 0").fetchone()[0],
        "new_users_30d": connection.execute(
            "SELECT COUNT(*) FROM users WHERE role != 'superadmin' AND date(created_at) >= date('now', '-30 days')"
        ).fetchone()[0],
        "restaurants": connection.execute("SELECT COUNT(*) FROM restaurants").fetchone()[0],
        "verified_restaurants": connection.execute("SELECT COUNT(*) FROM restaurants WHERE is_verified = 1").fetchone()[0],
        "pending_restaurants": connection.execute("SELECT COUNT(*) FROM restaurants WHERE is_verified = 0").fetchone()[0],
        "drinks": connection.execute(
            "SELECT COUNT(*) FROM drinks d JOIN restaurants r ON r.id = d.restaurant_id WHERE r.is_verified = 1"
        ).fetchone()[0],
        "menu_items": connection.execute(
            "SELECT COUNT(*) FROM menu_items m JOIN restaurants r ON r.id = m.restaurant_id WHERE r.is_verified = 1"
        ).fetchone()[0],
        "offers": connection.execute(
            "SELECT COUNT(*) FROM restaurants WHERE is_verified = 1 AND promotion IS NOT NULL AND TRIM(promotion) != ''"
        ).fetchone()[0],
        "favorites": connection.execute("SELECT COUNT(*) FROM favorites").fetchone()[0],
        "new_users_7d": connection.execute(
            "SELECT COUNT(*) FROM users WHERE role != 'superadmin' AND date(created_at) >= date('now', '-7 days')"
        ).fetchone()[0],
    }
    users = [dict(row) for row in connection.execute(
        """
        SELECT id, name, email, created_at, is_verified,
            CASE WHEN demo_tag = ? THEN 1 ELSE 0 END AS is_demo
        FROM users
        WHERE role != 'superadmin'
        ORDER BY created_at DESC
        LIMIT 100
        """,
        (ADMIN_DEMO_TAG,),
    ).fetchall()]
    restaurants = [dict(row) for row in connection.execute(
        """
        SELECT r.id, r.name, r.cuisine, r.neighborhood, r.rating, r.price, r.is_verified,
               COUNT(f.user_id) AS favorites
        FROM restaurants r
        LEFT JOIN favorites f ON f.restaurant_id = r.id
        GROUP BY r.id
        ORDER BY r.name COLLATE NOCASE
        LIMIT 100
        """
    ).fetchall()]
    drinks = [dict(row) for row in connection.execute(
        """
        SELECT d.name, d.category, d.price, d.alcoholic, r.name AS restaurant
        FROM drinks d JOIN restaurants r ON r.id = d.restaurant_id
        WHERE r.is_verified = 1
        ORDER BY r.name COLLATE NOCASE, d.name COLLATE NOCASE
        LIMIT 200
        """
    ).fetchall()]
    menu_items = [dict(row) for row in connection.execute(
        """
        SELECT m.name, m.category, m.price, m.featured, r.name AS restaurant
        FROM menu_items m JOIN restaurants r ON r.id = m.restaurant_id
        WHERE r.is_verified = 1
        ORDER BY r.name COLLATE NOCASE, m.name COLLATE NOCASE
        LIMIT 200
        """
    ).fetchall()]
    offers = [dict(row) for row in connection.execute(
        """
        SELECT name, neighborhood, promotion, price
        FROM restaurants
        WHERE is_verified = 1 AND promotion IS NOT NULL AND TRIM(promotion) != ''
        ORDER BY name COLLATE NOCASE
        """
    ).fetchall()]
    cuisine_stats = [dict(row) for row in connection.execute(
        "SELECT cuisine AS label, COUNT(*) AS listings, ROUND(AVG(rating), 1) AS rating FROM restaurants WHERE is_verified = 1 GROUP BY cuisine ORDER BY listings DESC, label"
    ).fetchall()]
    neighborhood_stats = [dict(row) for row in connection.execute(
        "SELECT neighborhood AS label, COUNT(*) AS listings FROM restaurants WHERE is_verified = 1 GROUP BY neighborhood ORDER BY listings DESC, label"
    ).fetchall()]
    registration_stats = [dict(row) for row in connection.execute(
        """
        SELECT strftime('%Y-%m', created_at) AS month, COUNT(*) AS members
        FROM users
        WHERE role != 'superadmin' AND date(created_at) >= date('now', '-5 months', 'start of month')
        GROUP BY strftime('%Y-%m', created_at)
        ORDER BY month
        """
    ).fetchall()]
    demo_activities = [dict(row) for row in connection.execute(
        "SELECT customer, activity, status, reference, created_at FROM admin_demo_activities ORDER BY created_at DESC"
    ).fetchall()]
    demo_transactions = [dict(row) for row in connection.execute(
        "SELECT reference, customer, restaurant, amount, method, status, created_at FROM admin_demo_transactions ORDER BY created_at DESC"
    ).fetchall()]
    demo_orders = [dict(row) for row in connection.execute(
        "SELECT order_id, customer, restaurant, items, total, status, created_at FROM admin_demo_orders ORDER BY created_at DESC"
    ).fetchall()]
    demo_messages = [dict(row) for row in connection.execute(
        "SELECT reference, customer, subject, channel, status, created_at FROM admin_demo_messages ORDER BY created_at DESC"
    ).fetchall()]
    demo_team = [dict(row) for row in connection.execute(
        "SELECT name, role, tasks, response_minutes, status FROM admin_demo_team ORDER BY tasks DESC"
    ).fetchall()]
    demo_campaigns = [dict(row) for row in connection.execute(
        "SELECT campaign, audience, reach, clicks, status FROM admin_demo_campaigns ORDER BY reach DESC"
    ).fetchall()]
    demo_channels = [dict(row) for row in connection.execute(
        "SELECT channel, visits, signups, share FROM admin_demo_channels ORDER BY visits DESC"
    ).fetchall()]
    demo_roles = [dict(row) for row in connection.execute(
        "SELECT role, members, permissions, access FROM admin_demo_roles ORDER BY members DESC"
    ).fetchall()]
    demo_billing = [dict(row) for row in connection.execute(
        "SELECT reference, plan, amount, status, issued FROM admin_demo_billing ORDER BY issued DESC"
    ).fetchall()]
    demo_integrations = [dict(row) for row in connection.execute(
        "SELECT service, purpose, status, last_sync FROM admin_demo_integrations ORDER BY service"
    ).fetchall()]
    demo_support = [dict(row) for row in connection.execute(
        "SELECT reference, customer, topic, priority, status, created_at FROM admin_demo_support ORDER BY created_at DESC"
    ).fetchall()]
    tagged_demo_users = connection.execute(
        "SELECT COUNT(*) FROM users WHERE demo_tag = ?", (ADMIN_DEMO_TAG,)
    ).fetchone()[0]
    demo_data_present = bool(tagged_demo_users or demo_activities or demo_transactions or demo_orders or demo_messages or demo_team or demo_campaigns or demo_channels or demo_roles or demo_billing or demo_integrations or demo_support)
    connection.close()
    activities = [{
        "customer": user["name"],
        "activity": "Registered account",
        "status": "Verified" if user["is_verified"] else "Awaiting verification",
        "reference": f"MEM-{user['id']}",
        "created_at": user["created_at"],
    } for user in users]
    activities.extend(demo_activities)

    simulation = request.args.get("simulation") == "1"
    if simulation and not demo_data_present:
        demo_names = [
            "Amina Wanjiru", "Brian Otieno", "Chebet Kiptoo", "David Mwangi",
            "Esther Njeri", "Faith Achieng", "George Kamau", "Hannah Wambui",
            "Ian Mutua", "Joyce Atieno", "Kevin Barasa", "Lydia Muthoni",
        ]
        demo_days = [0, 1, 2, 4, 6, 9, 13, 20, 28, 40, 65, 95]
        now = datetime.now(timezone.utc)
        demo_users = [{
            "id": f"DEMO-{index + 1:03d}",
            "name": name,
            "email": f"demo.member{index + 1:02d}@example.test",
            "is_verified": int(index not in {2, 7, 10}),
            "created_at": (now - timedelta(days=days)).isoformat(),
        } for index, (name, days) in enumerate(zip(demo_names, demo_days))]
        users.extend(demo_users)

        demo_verified = sum(user["is_verified"] for user in demo_users)
        demo_recent_week = sum(days <= 7 for days in demo_days)
        demo_recent_month = sum(days <= 30 for days in demo_days)
        summary["users"] += len(demo_users)
        summary["verified_users"] += demo_verified
        summary["unverified_users"] += len(demo_users) - demo_verified
        summary["new_users_7d"] += demo_recent_week
        summary["new_users_30d"] += demo_recent_month

        registration_counts = {row["month"]: row["members"] for row in registration_stats}
        for user in demo_users:
            month = user["created_at"][:7]
            registration_counts[month] = registration_counts.get(month, 0) + 1
        registration_stats = [
            {"month": month, "members": count}
            for month, count in sorted(registration_counts.items())
        ]

        restaurant_by_id = {restaurant["id"]: restaurant for restaurant in restaurants}
        restaurant_ids = list(restaurant_by_id)
        simulated_favorites = []
        for index in range(24):
            user = demo_users[index % len(demo_users)]
            restaurant_id = restaurant_ids[(index * 5 + 2) % len(restaurant_ids)]
            restaurant = restaurant_by_id[restaurant_id]
            created_at = (now - timedelta(hours=index * 7)).isoformat()
            restaurant["favorites"] += 1
            simulated_favorites.append({
                "customer": user["name"],
                "activity": f"Saved {restaurant['name']}",
                "status": "Saved",
                "reference": f"SIM-FAV-{index + 1:04d}",
                "created_at": created_at,
            })
        summary["favorites"] += len(simulated_favorites)
        activities.extend([{
            "customer": user["name"],
            "activity": "Registered account",
            "status": "Verified" if user["is_verified"] else "Awaiting verification",
            "reference": f"SIM-MEM-{index + 1:03d}",
            "created_at": user["created_at"],
        } for index, user in enumerate(demo_users)])
        activities.extend(simulated_favorites)

    users.sort(key=lambda user: user["created_at"], reverse=True)
    activities.sort(key=lambda activity: activity["created_at"], reverse=True)
    return jsonify({
        "summary": summary,
        "users": users,
        "restaurants": restaurants,
        "drinks": drinks,
        "menu_items": menu_items,
        "offers": offers,
        "cuisine_stats": cuisine_stats,
        "neighborhood_stats": neighborhood_stats,
        "registration_stats": registration_stats,
        "activities": activities[:100],
        "demo_data_present": demo_data_present,
        "demo_transactions": demo_transactions,
        "demo_orders": demo_orders,
        "demo_messages": demo_messages,
        "demo_team": demo_team,
        "demo_campaigns": demo_campaigns,
        "demo_channels": demo_channels,
        "demo_roles": demo_roles,
        "demo_billing": demo_billing,
        "demo_integrations": demo_integrations,
        "demo_support": demo_support,
        "simulation": simulation,
    })


@app.post("/api/admin/members/<int:user_id>/verify")
@superadmin_required
def admin_verify_member(user_id):
    connection = get_db()
    user = connection.execute(
        "SELECT id, name, is_verified FROM users WHERE id = ? AND role != 'superadmin'",
        (user_id,),
    ).fetchone()
    if not user:
        connection.close()
        return jsonify({"error": "Member not found."}), 404
    if not user["is_verified"]:
        connection.execute(
            "UPDATE users SET is_verified = 1, verification_code = '' WHERE id = ?",
            (user_id,),
        )
        connection.commit()
    connection.close()
    return jsonify({"message": f"{user['name']} is verified.", "is_verified": True})


@app.post("/api/admin/restaurants/<int:restaurant_id>/verify")
@superadmin_required
def admin_verify_restaurant(restaurant_id):
    connection = get_db()
    restaurant = connection.execute(
        "SELECT id, name, is_verified FROM restaurants WHERE id = ?", (restaurant_id,)
    ).fetchone()
    if not restaurant:
        connection.close()
        return jsonify({"error": "Restaurant not found."}), 404
    if not restaurant["is_verified"]:
        connection.execute(
            "UPDATE restaurants SET is_verified = 1 WHERE id = ?", (restaurant_id,)
        )
        connection.commit()
    connection.close()
    return jsonify({
        "message": f"{restaurant['name']} is approved and visible on the website.",
        "is_verified": True,
    })


@app.get("/superadmin")
@superadmin_required
def superadmin_dashboard():
    return render_template("index.html", page="superadmin")


@app.get("/restaurants")
def restaurants_page():
    return render_template("index.html", page="restaurants")


@app.get("/restaurants/<int:restaurant_id>")
def restaurant_page(restaurant_id):
    return render_template("index.html", page="restaurant-detail", restaurant_id=restaurant_id)


@app.get("/drinks")
def drinks_page():
    return render_template("index.html", page="drinks")


@app.get("/offers")
def offers_page():
    return render_template("index.html", page="offers")


@app.get("/about")
def about_page():
    return render_template("index.html", page="about")


init_db()

if __name__ == "__main__":
    app.run(debug=True)
