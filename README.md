# Pine & Saffron - Restaurant Management System

A full-stack restaurant app. Customers browse the menu, fill a cart, place orders and track them.
Admins manage categories, food, tables, customers, orders, payments and see sales reports.
An optional **Staff** role can move orders through the kitchen.

**Stack:** Python, Django 5.2, Django REST Framework (token auth), PostgreSQL, React 18 (Vite),
React Router DOM, Axios, plain CSS.

```
restaurant-management-system/
  backend/    Django + DRF API   (apps: accounts, restaurant)
  frontend/   React + Vite app
  .vscode/    VS Code settings and recommended extensions
```

## 1. Install the tools (Windows 11 Pro)

| Tool | Notes |
|------|-------|
| Python 3.12 | python.org. Tick **Add python.exe to PATH** in the installer. |
| Node.js LTS | nodejs.org (includes npm). |
| PostgreSQL 16 or 17 | postgresql.org installer. Remember the password you set for the `postgres` user. Keep pgAdmin 4 ticked. |
| Git | git-scm.com. |
| Visual Studio Code | Install the recommended extensions when VS Code offers them (`.vscode/extensions.json`). |

Check in a new PowerShell window:

```powershell
python --version
node --version
npm --version
git --version
```

## 2. Create the database

**Option A - pgAdmin:** right-click *Databases* > *Create* > *Database...* > name it `restaurant_db`.

**Option B - terminal** (adjust the version in the path):

```powershell
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -c "CREATE DATABASE restaurant_db;"
```

## 3. Backend setup

Open the project folder in VS Code (*File > Open Folder*), then open a terminal (**Ctrl+`**, PowerShell).

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
```

If PowerShell blocks the script, run this once and try again:
`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

```powershell
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
```

Generate a secret key and paste it into `backend\.env` as `DJANGO_SECRET_KEY`. Set `DB_PASSWORD` to your
PostgreSQL password:

```powershell
python -c "from django.core.management.utils import get_random_secret_key as k; print(k())"
```

In VS Code press **Ctrl+Shift+P > Python: Select Interpreter** and choose `backend\venv`.

Create the tables. This project uses a custom user model, so run `makemigrations` **before** the first
`migrate`, and commit the generated `migrations/` folders:

```powershell
python manage.py makemigrations accounts restaurant
python manage.py migrate
python manage.py createsuperuser
python manage.py seed_demo
python manage.py runserver
```

- `createsuperuser` creates the **admin** (superusers always get the Admin role).
- `seed_demo` adds sample categories, food items and tables (optional, safe to repeat).
- The API is now at http://localhost:8000/api/ and the Django admin site at http://localhost:8000/admin/.

Run the automated tests (they check the business rules):

```powershell
python manage.py test
```

## 4. Frontend setup

Open a **second** terminal in VS Code (use the `+` button):

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The defaults work out of the box; copy `frontend\.env.example` to `.env` only
if you need to change the API address or the currency code (`VITE_CURRENCY=BDT`, for example).

## 5. Try it

1. Sign in with the superuser you created at `/login`. You land on the admin dashboard.
2. Add categories, food items (with an image) and tables if you did not run `seed_demo`.
3. Log out, choose **Sign up**, create a customer, add food to the cart, check out, then open the order.
4. Sign back in as admin, open **Orders**, and move the order Pending > Confirmed > Preparing > Ready > Completed.
5. As the customer, watch the status update (the page refreshes every 15 seconds) and use **Pay now (simulated)**.

**Staff role (optional):** register a customer account, then in the Django admin site
(http://localhost:8000/admin/ > Users) change its *Role* to *Staff*. Staff see Orders and Payments only.

## 6. API overview

All endpoints are under `/api/`. Authenticated requests send `Authorization: Token <token>`.

| Method | Endpoint | Who | Purpose |
|--------|----------|-----|---------|
| POST | `/register/` | Anyone | Register (always a customer) |
| POST | `/login/` | Anyone | Log in, returns token + user |
| POST | `/logout/` | Signed in | Delete the token |
| GET/PATCH | `/profile/` | Signed in | View or edit own profile |
| GET | `/categories/` | Anyone | List categories |
| POST/PUT/PATCH/DELETE | `/categories/`, `/categories/:id/` | Admin | Manage categories |
| GET | `/foods/`, `/foods/:id/` | Anyone | Available food only (admin sees all). `?category=` and `?search=` filters |
| POST/PUT/PATCH/DELETE | `/foods/`, `/foods/:id/` | Admin | Manage food (multipart for the image) |
| GET | `/tables/` | Signed in | Customers see available tables only |
| POST/PUT/PATCH/DELETE | `/tables/`, `/tables/:id/` | Admin | Manage tables |
| GET / DELETE | `/cart/` | Customer | View or clear the cart |
| POST | `/cart/items/` | Customer | Add `{food, quantity}` |
| PATCH / DELETE | `/cart/items/:id/` | Customer | Change quantity or remove |
| GET | `/orders/` | Signed in | Own orders (customer) or all orders (admin/staff). `?status=` `?search=` |
| POST | `/orders/` | Customer | Place an order from the cart: `{table?, notes?, payment_method}` |
| GET | `/orders/:id/` | Signed in | Order details and bill (customers: own only) |
| PATCH | `/orders/:id/status/` | Admin, Staff | Update status |
| POST | `/orders/:id/pay/` | Owner, Admin, Staff | Simulated payment |
| GET | `/payments/` | Admin, Staff | Payment list (`?status=`) |
| GET, PATCH | `/customers/`, `/customers/:id/` | Admin | View customers, enable or disable accounts |
| GET | `/dashboard/` | Admin | Dashboard statistics |
| GET | `/reports/sales/?days=30` | Admin | Sales report |

## 7. How the business rules are met

| Rule | Where |
|------|-------|
| Only signed-in customers order | `IsCustomer` permission on cart and order creation |
| Only admins manage categories and menu | `IsAdminOrReadOnly` on categories and foods |
| No unavailable food | Foods list filters it out; cart and `place_order` both re-check |
| Customers see only their own orders | `OrderViewSet.get_queryset` filters by customer (others get 404) |
| Totals calculated on the backend | The cart is stored server-side; `services.place_order` computes totals from database prices and ignores any price the frontend sends |
| Price frozen at purchase | `OrderItem.unit_price` and `food_name` are copied when ordering |
| Quantity above zero | Model validator + serializer validation |
| Customers cannot change status | Status endpoint needs Admin or Staff |
| Cancelled is not a sale | Dashboard and reports count **Completed** orders only |

Other design choices: passwords are hashed with Django's default hasher; the role is never accepted from the
register request; an order cannot move backwards (only forward, or to Cancelled); tax uses `TAX_RATE` in
`.env` (set `0` to disable); route guards in React only improve the UI, the API enforces every permission.

## 8. Git and submission checklist

```powershell
cd ..                      # project root
git init
git add .
git commit -m "Add project structure and Django settings"
```

Commit in small steps with clear messages (for example `Add category API`, `Add cart page`, `Add order
status tracker`). `.gitignore` already excludes `.env`, `venv/`, `node_modules/` and uploaded media, so no
secrets are pushed. Create an empty repository on GitHub, then:

```powershell
git remote add origin https://github.com/<your-username>/<repo-name>.git
git branch -M main
git push -u origin main
```

Before submitting:

- [ ] `migrations/` folders are committed
- [ ] `backend/.env` is **not** in the repository (only `.env.example`)
- [ ] Screenshots in a `screenshots/` folder: home, menu, food details, cart, checkout, my orders, order bill,
      admin dashboard, categories, foods, tables, customers, orders, payments, sales report
- [ ] A 3-5 minute demo recording (Xbox Game Bar: **Win+G**, or OBS) following section 5

## 9. Troubleshooting

| Problem | Fix |
|---------|-----|
| `password authentication failed` | `DB_PASSWORD` in `backend\.env` must match your PostgreSQL `postgres` password |
| `connection refused` on 5432 | Start the *postgresql-x64-17* service in *Services* (`services.msc`) |
| `DJANGO_SECRET_KEY is not set` | Create `backend\.env` from `.env.example` |
| `pip install psycopg2-binary` fails | Use Python 3.12 (64-bit) and run `python -m pip install --upgrade pip` |
| Browser shows a CORS error | Make sure the frontend runs on port 5173, or add its address to `CORS_ALLOWED_ORIGINS` |
| Images do not show | Upload from the admin Food page; images are served from `/media/` while `DJANGO_DEBUG=True` |
| `python` opens the Microsoft Store | Reinstall Python with *Add to PATH*, or use `py -3.12` |
| Dashboard "today" is off by hours | Set `TIME_ZONE` in `backend\.env` (for example `Asia/Dhaka`) |
