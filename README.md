# Saraswatinagar Institute – Django + DRF + CMS

## How the three parts talk to each other
```
 Visitor's browser                              Admin's browser
 /  (website/app.js)                            /cms/ (cms/cms.js)
      │  GET /api/home/                              │  POST /api/auth/login/  -> token
      │  POST /api/inquiries/                        │  GET/POST/PATCH/DELETE /api/services/ ...
      ▼                                              ▼   header: Authorization: Token <key>
 ┌──────────────────────────────────────────────────────────────┐
 │  api app (Django REST Framework)  – permissions, validation  │
 └───────────────────────────────┬──────────────────────────────┘
                                 ▼
                              MySQL
```
* `website` and `cms` apps only serve an HTML shell. All content is JSON fetched from `/api/`.
* Public = read-only (GET). Writing needs a staff token. Visitors may only POST an inquiry.

## Setup
```bash
python -m venv .venv
.venv\Scripts\Activate.ps1       # Windows PowerShell
pip install -r requirements.txt
```
Create the MySQL database if it does not already exist:
```sql
CREATE DATABASE sie_project CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
Copy `.env.example` to `.env`, generate a unique `DJANGO_SECRET_KEY`, and replace the database placeholders with credentials for a dedicated database user (not `root`). Keep `.env` private; it is excluded from version control. Set `DJANGO_ALLOWED_HOSTS` to the hostnames serving your deployment and keep `DJANGO_DEBUG=0` in production.
For local HTTP development, set `DJANGO_DEBUG=1`; production cookies are restricted to HTTPS automatically. Configure your hosting platform to redirect HTTP traffic to HTTPS before enabling the site.

Generate a secret key with:
```powershell
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```
Put the generated value in `DJANGO_SECRET_KEY` in `.env` for local use, or configure it as a secret environment variable in your hosting provider. Never put real credentials in source files or commit them.
Then run:
```bash
.venv\Scripts\python.exe manage.py migrate
.venv\Scripts\python.exe manage.py createsuperuser  # this user logs in to /cms/
.venv\Scripts\python.exe manage.py seed_demo        # optional sample content
.venv\Scripts\python.exe manage.py runserver
```
* Website: http://127.0.0.1:8000/
* CMS: http://127.0.0.1:8000/cms/
* API (browsable in DEBUG): http://127.0.0.1:8000/api/

No MySQL yet? `$env:USE_SQLITE=1; .venv\Scripts\python.exe manage.py migrate` runs on SQLite for a test.

### mysqlclient won't install?
The project installs `mysqlclient` as its MySQL driver; on Windows, use a Python version with a compatible wheel.

## API endpoints
| Method | URL | Who |
|---|---|---|
| GET | /api/home/ | public – everything for the homepage |
| GET | /api/services/ , /destinations/ , /testimonials/ , /stats/ , /settings/ | public |
| POST/PATCH/DELETE | same URLs | staff token |
| POST | /api/inquiries/ | public (rate-limited 10/hour) |
| GET/PATCH/DELETE | /api/inquiries/ | staff token |
| POST | /api/auth/login/ , /api/auth/logout/ | login: public |

Try it: `curl http://127.0.0.1:8000/api/services/`

## Hosting frontend/CMS separately later
Set `API_BASE_URL=https://api.yourdomain.com/api` and `CORS_ORIGINS=https://yourdomain.com`, `DJANGO_DEBUG=0`, and a real `DJANGO_SECRET_KEY`.

## Adding a new editable section
1. Model in `api/models.py` → serializer → ViewSet → `router.register(...)` in `api/urls.py`
2. Add one entry to `RESOURCES` in `cms/static/cms/js/cms.js` (CMS page appears automatically)
3. Render it in `website/static/website/js/app.js`
