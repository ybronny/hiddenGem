# Hidden Gem

A restaurant discovery website with a Python backend. The current version includes:

- Search by restaurant, cuisine, neighborhood, or tags
- Cuisine filtering and rating/name sorting
- Seeded SQLite restaurant data that can be replaced with a real data source later
- Account registration with hashed passwords
- Email verification through Resend
- Login, logout, and saved restaurant favorites
- Responsive discovery UI for desktop and mobile

## Run locally

1. Install Python 3.11 or newer from [python.org](https://www.python.org/downloads/).
2. Create and activate a virtual environment:

	```powershell
	python -m venv .venv
	.\.venv\Scripts\Activate.ps1
	```

3. Install dependencies:

	```powershell
	pip install -r requirements.txt
	```

4. Create a `.env` file in the project root with your Resend credentials:

	```dotenv
	RESEND_API_KEY=re_your_api_key
	MAIL_FROM="Hidden Gem <verify@yourdomain.com>"
	```

	Use a sender address authorized in Resend. Verify your sending domain with Resend before sending to users; its test sender may only deliver to permitted test recipients. The `.env` file is ignored by Git.

5. Start the server:

	```powershell
	python app.py
	```

6. Open `http://127.0.0.1:5000`.

Set a strong `SECRET_KEY` environment variable before deploying to production.

## Temporary superadmin demo data

To populate the local database with clearly marked sample members, favorites, and dashboard records, run:

```powershell
python seed_admin_demo.py --seed
```

Refresh `/superadmin` to see the records. The dashboard identifies them as demo data; sample orders, transactions, billing, and integrations are illustrative and do not process payments or contact external services. Sample member accounts use reserved `.test` email addresses and are not intended for login. The seed includes unverified members and two pending restaurant listings so the superadmin can test verification and approval; approving a restaurant makes it visible on the public website.

When testing is finished, remove only the records created by the demo seeder:

```powershell
python seed_admin_demo.py --cleanup
```

The seed command is safe to rerun. The cleanup command leaves ordinary users, favorites, and website content untouched, and restores the original approval states of the two sample restaurants.

## Restaurant owner dashboard demo

Seed a separate owner login for each demo restaurant, plus sample orders, staff, and waiter calls:

```powershell
python seed_owner_demo.py --seed
```

Sign in from the website with one of these accounts. Successful owner logins open `/owner`; each account can only see and manage its assigned restaurant. The shared demo password is `OwnerDemo!2026`.

| Demo restaurant | Login email |
| --- | --- |
| Ember & Oak | `owner.ember-oak@example.test` |
| The Swahili Manor | `owner.the-swahili-manor@example.test` |
| Palazzo Verde | `owner.palazzo-verde@example.test` |
| Sahara Noir | `owner.sahara-noir@example.test` |
| Nyama Junction | `owner.nyama-junction@example.test` |
| The Lamu Room | `owner.the-lamu-room@example.test` |
| Kijani & Bun | `owner.kijani-bun@example.test` |
| Mama Wanjiku's | `owner.mama-wanjiku-s@example.test` |
| Corner Chapati | `owner.corner-chapati@example.test` |
| Nairobi Street Spice | `owner.nairobi-street-spice@example.test` |
| Pilau Corner | `owner.pilau-corner@example.test` |
| Mbogi Local | `owner.mbogi-local@example.test` |

The owner dashboard supports viewing demo reports, managing menu availability and dishes, creating sample POS/kiosk orders, updating order statuses, resolving waiter calls, and browsing sample staff and customer records. Dashboard orders and sales are illustrative; no real payment is taken. To remove the seeded owner accounts and their sample dashboard records, run:

```powershell
python seed_owner_demo.py --cleanup
```
