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
