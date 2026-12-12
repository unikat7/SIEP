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

## Deploy: Railway API + Vercel website and CMS

The repository supports two Vercel static builds from the same GitHub repo. `vercel.json` runs `deploy/build-frontend.mjs`; set a different `FRONTEND_TARGET` in each Vercel project.

### Railway backend

1. Create a Railway project from this GitHub repository and add a Railway MySQL service.
2. Deploy the Django service from the repository root. Railway uses the `Procfile` to start Gunicorn.
3. Configure these variables on the Django service (use Railway's MySQL reference values, but map them to these names):

   | Variable | Value |
   |---|---|
   | `DJANGO_SECRET_KEY` | A newly generated secret; store only in Railway variables |
   | `DJANGO_DEBUG` | `0` |
   | `DJANGO_ALLOWED_HOSTS` | The Railway API hostname, without `https://` |
   | `MYSQL_DATABASE` | Railway MySQL database name |
   | `MYSQL_USER` | Railway MySQL username |
   | `MYSQL_PASSWORD` | Railway MySQL password |
   | `MYSQL_HOST` | Railway MySQL host |
   | `MYSQL_PORT` | Railway MySQL port |
   | `CORS_ORIGINS` | Both Vercel origins, comma-separated, with no trailing slash |

4. Run `python manage.py migrate` in the Railway service shell, then create the admin with `python manage.py createsuperuser`.
5. After Vercel gives you the two domains, set `DJANGO_ALLOWED_HOSTS` and `CORS_ORIGINS` to their final values and redeploy.

### Vercel frontends

Create **two Vercel projects** from the same repository, both with the repository root as the Root Directory. The `vercel.json` build outputs a static site to `dist/`; the build script reads each project's environment variables:

| Vercel project | `FRONTEND_TARGET` | `API_BASE_URL` | Additional variable |
|---|---|---|---|
| Website | `website` | `https://YOUR-RAILWAY-API-DOMAIN/api` | None |
| CMS | `cms` | `https://YOUR-RAILWAY-API-DOMAIN/api` | `WEBSITE_URL=https://YOUR-WEBSITE-DOMAIN` |

Set these variables for Production (and Preview if needed), then deploy each project. The CMS is served at its Vercel domain root, with its login page at `/login/`.

Never put production credentials in Git, `.env.example`, or frontend environment variables. `API_BASE_URL` and `WEBSITE_URL` are public URLs, not secrets.

**Uploaded images need separate production storage.** Railway's app filesystem is not durable by default, and this project does not yet configure object storage for `ImageField` uploads. Configure persistent media storage before relying on CMS image uploads.

## Adding a new editable section
1. Model in `api/models.py` → serializer → ViewSet → `router.register(...)` in `api/urls.py`
2. Add one entry to `RESOURCES` in `cms/static/cms/js/cms.js` (CMS page appears automatically)
3. Render it in `website/static/website/js/app.js`
