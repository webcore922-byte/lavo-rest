# LAVO Restaurant – Menu & Table Reservation (Project idea 21)

MMD 302 – Web Design course project. One website: front end (HTML, CSS, JavaScript) + back end (Node.js, Express) + MySQL.
Everything opens from **one address: http://localhost:3000** (Express also serves the pages).

## Team
| Member | Role / what they built |
|---|---|
| (name 1) | (e.g. user pages HTML & CSS) |
| (name 2) | (e.g. user pages JavaScript: forms, validation) |
| (name 3) | (e.g. admin pages) |
| (name 4) | (e.g. Express API) |
| (name 5) | (e.g. MySQL database, Postman, GitHub) |

## Folder structure
```
team_XX_restaurant/
├── frontend/            user pages (index, menu, item, reserve, my-reservations, about)
│   ├── admin/           admin pages (dashboard, menu items, reservations, tables, messages)
│   ├── css/  js/  images/
├── backend/             package.json, index.js (server, routes, middleware), db.js (MySQL connection)
├── database/schema.sql  CREATE TABLE + sample INSERT statements
├── postman/collection.json
└── README.md
```

## How to run (XAMPP)
1. Start **MySQL** in the XAMPP Control Panel (and Apache for phpMyAdmin).
2. Open http://localhost/phpmyadmin → **New** → create an empty database named `lavo_restaurant`.
3. Click `lavo_restaurant` in the left list, open the **Import** tab, choose `database/schema.sql`, press **Go**. You should see 4 tables: `menu_items`, `tables`, `reservations`, `messages`.
4. In a terminal: `cd backend`, then `npm install`, then `npm start` (or `npm run dev` to restart on every change with nodemon).
5. Open **http://localhost:3000** (user site). The admin site is **http://localhost:3000/admin/index.html** (its link is not in the user menu, as required).

The database settings are in `backend/db.js` (XAMPP defaults: user `root`, empty password, database `lavo_restaurant`).

## Database (MySQL)
| Table | Columns |
|---|---|
| menu_items | id, name, section, price, available, image_url |
| tables | id, number, seats |
| reservations | id, table_id (FK → tables.id), name, phone, date, time, guests, status (reserved / seated / cancelled) |
| messages | id, name, email, message, is_read, created_at |

Relationship: one table has many reservations. Every table has a primary key and at least 5 sample rows.

## API endpoints
| Resource | Endpoints |
|---|---|
| Menu items | `GET /menu_items` (`?search= &section= &minPrice= &maxPrice= &latest=3`), `GET /menu_items/:id`, `POST`, `PUT /menu_items/:id`, `DELETE`, extra: `PATCH /menu_items/:id/availability` |
| Reservations | `GET /reservations` (`?search= &status=`), `GET /reservations/:id`, `POST`, `PATCH /reservations/:id/status`, `DELETE` |
| Tables | `GET /tables`, `GET /tables/:id`, `POST`, `PUT`, `DELETE`, **extra:** `GET /tables/available?date=&time=&guests=` (free tables at a time) |
| Messages | `GET /messages`, `POST`, `PATCH /messages/:id` (mark as read), `DELETE` |
| Statistics | `GET /stats` – numbers calculated with SQL COUNT and SUM |
| Any other route | `404 { "error": { "message": "Route not found" } }` |

Middleware: a logger prints the method and URL of every request; `express.json()` reads request bodies; `express.static` serves the front end.
Status codes: 200, 201, 204, 400 (validation), 404, 409 (table already reserved / duplicate / table in use).

## Validation (shown on the page, no alerts, and checked again on the server)
- **Reserve a table:** date today or later; time inside opening hours (12:00 – 23:00); guests 1–12 and not above the table's seats; phone = 11 digits starting with 01; name and table required.
- **Contact form:** name, valid email, message required.
- **Admin forms:** name, section, price (number ≥ 0); table number and seats.

## Postman
Import `postman/collection.json`, then run the whole collection (Collection Runner). It tests every endpoint, adds its own test data and removes it at the end. The server must be running.

## Scenario for the discussion
1. Admin → *Menu items* → add a dish → it appears on the user *Menu* page and in "Latest dishes" on Home.
2. User → open its details page → **Reserve a table**; wrong input shows messages, correct input saves the reservation.
3. The reservation appears in admin *Reservations*, and the dashboard numbers increase.
4. Admin changes its status → the user sees it in *My reservations*.
5. User sends a contact message → admin reads (mark as read) and deletes it.
6. Admin deletes the dish → it disappears from the user side.

## GitHub
Repository link: (add here). Every team member should commit their own part.
