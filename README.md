# Looply

Looply is a peaceful stitch diary and showcase for knitting, crochet,
embroidery, sewing, and other handmade textile projects. It is a responsive
single-page frontend with a FlightPHP REST backend and MySQL persistence.

## Technology and structure

- Frontend: HTML, CSS, JavaScript, jQuery, Bootstrap 5, hash-based SPA views
- Backend: PHP 8.2, FlightPHP, PDO, OpenAPI 3, Swagger UI
- Database: MySQL
- Local server: XAMPP or the PHP built-in server

The backend follows `route -> service -> DAO -> database`. Routes contain HTTP
transport code only, services contain validation and business rules, and DAOs
contain prepared SQL queries.

```text
frontend/
  css/ views/ assets/
  js/   config.js, auth.js, rest-client.js, utils.js, app.js
  js/pages/   one page script per view (login, home, profile, admin, ...)
backend/
  config/ dao/ services/ routes/ middleware/ utils/ logs/
  public/v1/docs/
database/
  looply.sql
  seed_fake_data.sql
docs/
  AI_LOG.md  api.http  M4_TESTING.md  looply-erd.svg
```

## Entities and relationships

- **Users** create projects and reviews. Users have either the `user` or
  `admin` role.
- **Categories** group projects.
- **Projects** belong to one user and one category and can be public or private.
- **Reviews** belong to a project and a user and contain a 1–5 rating plus
  craft notes.
- **Favorites** connect users and projects in a unique many-to-many relation.

The ERD is available at [docs/looply-erd.svg](docs/looply-erd.svg).

## Local setup

1. Import [database/looply.sql](database/looply.sql) into MySQL.
2. Optionally import [database/seed_fake_data.sql](database/seed_fake_data.sql)
   for demo records.
3. Copy `backend/config/config.example.php` to
   `backend/config/config.php`, set the database values and replace
   `JWT_SECRET` with a long random string (at least 32 characters). The local
   configuration is ignored by Git and must not contain committed secrets.
4. Install backend dependencies:

   ```text
   cd backend
   composer install
   ```

To reset the local database and reload the demo records, run the following
from the project root after configuring MySQL:

```text
Get-Content database/looply.sql | C:\xampp\mysql\bin\mysql.exe -u root -p
Get-Content database/seed_fake_data.sql | C:\xampp\mysql\bin\mysql.exe -u root -p
```

With XAMPP, open `http://localhost/WPProject/frontend/` and use the API at
`http://localhost/WPProject/backend/`.

For the PHP built-in server, run from the project root:

```text
php -S localhost:8000 server.php
```

The frontend is then at `http://localhost:8000/frontend/` and the API is at
`http://localhost:8000/backend/`. The same instructions are in the comment
at the top of `server.php`.

## Authentication and roles

- `POST /auth/register` creates an account (always with the `user` role) and
  `POST /auth/login` returns a JWT token. Passwords are stored as bcrypt
  hashes.
- Every other API route is protected by `AuthMiddleware`. The frontend sends
  `Authorization: Bearer <token>` with every request. A missing, invalid or
  expired token returns `401`, and the frontend then opens the login page.
- `PUT /auth/me` lets a logged-in user edit their own profile (name,
  location, bio, photo link, password). Email and role cannot be changed
  there.
- `RoleMiddleware` makes these routes admin-only and returns `403` to
  regular users: create, update and delete categories; list, create, update
  and delete users; list all favorites.
- Ownership rules in the services: users can only change or delete their own
  projects, reviews and favorites (admins can change everything). Private
  projects are only visible to their owner and admins. The owner of new data
  always comes from the token, not from the request body.
- The UI follows the role: the Admin link and admin panel are only shown to
  admins, and Edit/Delete buttons only to the owner or an admin. The backend
  still checks every request.

| Role | Can do |
|---|---|
| user | browse public projects, create, edit and delete own projects and ratings, save favorites, edit own profile, see the weather card |
| admin | everything a user can do, plus see private projects and manage all categories, users, projects, ratings and favorites in the admin panel |

## Middleware and logging

Middleware is registered once in `backend/index.php`:

- `AuthMiddleware`: verifies the JWT on all protected routes.
- `RoleMiddleware`: reusable role check (`[Roles::ADMIN]`).
- `RequestLogMiddleware`: writes every request to the info log.
- `ErrorMiddleware`: turns exceptions into JSON errors without stack traces,
  SQL or file paths, and writes them to the error log.

Logs are written to `backend/logs/` (not committed):

- `info.log`: every request (time, method, route, status, user, role,
  duration), successful logins and registrations, external API calls.
- `error.log`: unhandled exceptions and database errors (with class, file
  and line), failed logins, rejected requests (`401`/`403`), external API
  failures.

```text
[2026-12-14 17:07:21] INFO POST /projects 201 user=1 role=user 35ms
[2026-12-14 17:07:20] INFO LOGIN user=1 role=user
[2026-12-14 17:07:21] ERROR POST /categories 403 user=1 role=user You do not have permission to do this.
```

## Connected frontend

The frontend uses no static data. All views load and save data through
jQuery AJAX calls in `frontend/js/rest-client.js`, which adds the JWT token,
redirects to login on `401` and shows a message on `403`. Each view has its
own page script in `frontend/js/pages/`:

- login and register;
- the public feed with title search and the weather card;
- project details;
- create and edit project;
- profile with My projects / Saved favorites tabs and Edit profile;
- saved favorites;
- the admin panel (categories, users, projects, ratings, favorites).

## REST API

All endpoints return JSON. Creates return `201`; successful reads, updates,
and deletes return `200`; invalid input returns `400`; a missing or invalid
token returns `401`; a missing role or ownership returns `403`; missing
resources return `404`; unexpected server failures return `500`.

```text
POST   /auth/register   (public)   POST   /auth/login   (public)
PUT    /auth/me

GET    /categories                 POST   /categories
GET    /categories/{id}            PUT    /categories/{id}
DELETE /categories/{id}

GET    /users                      POST   /users
GET    /users/{id}                 PUT    /users/{id}
DELETE /users/{id}

GET    /projects                   POST   /projects
GET    /projects/{id}              PUT    /projects/{id}
DELETE /projects/{id}
GET    /projects?privacy=public|private
GET    /projects/{id}/reviews
GET    /users/{id}/projects
GET    /users/{id}/favorites

GET    /reviews                    POST   /reviews
GET    /reviews/{id}               PUT    /reviews/{id}
DELETE /reviews/{id}

GET    /favorites                  POST   /favorites
GET    /favorites/{user_id}/{project_id}
PUT    /favorites/{user_id}/{project_id}
DELETE /favorites/{user_id}/{project_id}
```

## External API

`GET /weather/forecast?city=Sarajevo&days=7` calls the Open-Meteo geocoding
and forecast APIs and returns a user-ready daily forecast with descriptions,
icons, and temperatures. The service validates the request, uses connection
and request timeouts, checks HTTP and JSON responses, returns friendly `404`
or `503` errors, and keeps the API URLs and timeout configurable.

In the UI, the "Stitching weather" card on the home feed shows a 3-day
forecast for the city in the logged-in user's profile location. If the
weather service is unavailable, only that card shows a friendly message; the
rest of the app keeps working.

## Swagger documentation

Open the interactive Swagger UI at
`http://localhost/WPProject/backend/public/v1/docs/` when using XAMPP, or
`http://localhost:8000/backend/public/v1/docs/` with the built-in server.
The raw OpenAPI document is available at the same path followed by
`swagger.php`.
Swagger uses the `bearerAuth` scheme. Log in with `POST /auth/login`, copy
the token, click **Authorize** and paste it.

Request examples and expected status codes are maintained in
[docs/api.http](docs/api.http). That file logs in first and stores the
tokens in variables. Reset the database before running it from top to
bottom.

## Test accounts

Seed data includes these local demonstration users. Their passwords are only
placeholders for local development and must be changed before deployment.

| Role | Email | Password |
|---|---|---|
| User | maya@example.test | `Demo1234` |
| User | jonah@example.test | `Demo1234` |
| Admin | nora@example.test | `Demo1234` |

These are working login accounts. The Milestone 4 test results are in
[docs/M4_TESTING.md](docs/M4_TESTING.md).

## Deployment

Deployment and the public application URL are pending Milestone 5.

## AI usage

AI usage for each milestone is documented in [docs/AI_LOG.md](docs/AI_LOG.md).
