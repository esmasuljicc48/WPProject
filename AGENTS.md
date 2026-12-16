# AGENTS.md
 
## Project
[Looply]: [A stitch diary, a cozy single-page web application designed for fiber artists to log, rate, and showcase their knitting, crochet and textile projects in a peaceful, distraction-free space.].
Roles: [admin, user]. Entities: [users, ..., at least 5].

### Product brief
- Looply is a quiet, no-pressure stitch diary and showcase for knitting, crochet,
  embroidery, sewing, and handmade textile projects.
- It is a single-page application: page switches, profile views, and project
  detail modals happen in memory without white-screen reloads, and feed scroll
  position is preserved.
- There are no likes or comments. Users can create, edit, delete, rate their
  own projects from 1 to 5 stars, mark favorites, and set each project Public
  or Private. Public projects appear in the shared main feed; private projects
  remain on the creator's profile. Admins manage categories, public content,
  and users.
- Core entities are users, categories, projects, reviews, and favorites.
  Projects support a title, description, image, category, privacy, and
  timestamp. Reviews support rating, pattern source/link, yarn used, hook or
  needle size, notes, and timestamp.

### Product design
- Visual direction: peaceful Coastal Cottage with deep espresso readability.
- Palette: Foam White `#F2EEE5`, Deep Coffee Shell `#4B3621`, Soft Butter
  `#EBD1A7`, Dune Sand `#D2B995`, Driftwood `#766A5E`, Tidal Blue
  `#678D9A`, Sea Glass `#A9C6BC`, and white card surfaces.
- Never use pure black. Espresso backgrounds use Soft Butter text/icons;
  Soft Butter backgrounds use Espresso text/icons; Sea Glass badges use
  Espresso text. Use 12px–16px organic rounded corners.
- Use Fraunces for titles, headers, and card titles, and Plus Jakarta Sans for
  body/UI text. Use Bootstrap 5 responsive layouts and avoid inline styles.
- The top bar contains the Looply wordmark and “A stitch diary” subtitle, a
  title search, “+ New Project”, and the user's photo or fallback avatar.
- The public feed is a simple responsive project-card grid with photo,
  category badge, title, 1–5 rating badge, and favorite control, without filter
  bars or social engagement controls.
- The add-project modal supports required photo URL/upload and title, category,
  yarn, optional pattern link, hook/needle size, interactive rating, notes,
  and Public/Private toggle.
- Project details open in a split modal: image on the left and scrollable
  details on the right, stacking on mobile. Show title, creator avatar/name/
  location, rating, yarn, optional pattern link, and notes.
- Profiles show avatar/initials, full name, location, bio, “Stitches Logged”
  count, and My Projects/Saved Favorites tabs with responsive grids.
- A weather API integration may be considered later as an optional cozy
  feature, but it is not part of the core implementation unless requested.
 
## Technology stack
- Frontend: HTML, CSS, JavaScript, jQuery, Bootstrap 5, single-page application (SPA)
- Backend: PHP with FlightPHP (REST API), PDO, MySQL
- Local server: XAMPP
 
## Folder structure
- frontend/: css/, js/, views/ (one HTML file per view), assets/
- backend/: routes/, services/, dao/, middleware/, config/, logs/
- docs/: AI_LOG.md and other documentation

Milestone 3 backend implementation uses `backend/routes/` for FlightPHP route
definitions, `backend/services/` for business rules and external API calls,
`backend/dao/` for prepared database access, and `backend/utils/` for shared
exceptions and validation. OpenAPI documentation lives in
`backend/public/v1/docs/`, with one attribute-based paths file per route file.
The complete request catalog and expected response statuses are maintained in
`docs/api.http`.
 
## Frontend rules
- Each view is in its own file in frontend/views/.
- Use Bootstrap 5 classes; avoid inline styles.
- All frontend development must be fully responsive across all screen sizes (mobile, tablet, laptop, and desktop) using modern responsive layout techniques.
- No static data: every view loads and saves data through the API.
- `frontend/js/rest-client.js` is the only file that calls `$.ajax`; it sends
  the JWT (`Authorization: Bearer`), sends users to `#view_login` on 401 and
  shows a message on 403.
- Each view has one page object in `frontend/js/pages/` (`init`, `load`,
  `render`, `save`) registered in `frontend/js/app.js`. Use delegated events
  with `.off().on()` and reload the list after every change.
- Role-based UI: admin-only elements get the `admin-only` class; Edit/Delete
  buttons use `Auth.canChange(ownerId)`. Hiding UI is never the security
  check; the backend is.
- Insert user-provided text with `.text()` or `Utils.escape()`, never raw HTML.
 
## Backend rules
- Requests go: route -> service -> DAO -> database.
- Only services call DAO classes. Routes never call DAO classes directly.
- All SQL uses PDO prepared statements.
- Routes return JSON with correct HTTP status codes.
- Services throw the reusable HTTP exceptions from `backend/utils/` and the
  FlightPHP error handler converts them to JSON responses.
- External API requests must use configured URLs, timeouts, response checks,
  friendly errors, and runtime logging.
- Authentication: only `GET /`, `POST /auth/register` and `POST /auth/login`
  are public. Every other route is inside the `AuthMiddleware` group in
  `backend/index.php`; the logged-in user is `Flight::get('user')`.
- Authorization: admin-only routes use `new RoleMiddleware([Roles::ADMIN])`.
  Ownership is checked in services (`check_owner`), and the owner of new data
  always comes from the token, never from the request body.
- Middleware is registered once in FlightPHP, never copied into routes.
  Request logging and error handling live in `backend/middleware/`.
- Log through `Logger::info` / `Logger::error` (`backend/utils/Logger.php`).
  Never log passwords, tokens or stack traces in API responses.
- When an endpoint changes, update its OpenAPI paths file and `docs/api.http`.
- To reset local test data, import `database/looply.sql` first and then
  `database/seed_fake_data.sql`; the first script intentionally recreates the
  `looply` database.
 
## Conventions
- PHP classes: PascalCase (UserService, UserDao). Files are named after the class.
- JavaScript and PHP variables: camelCase. Database tables and columns: snake_case.
 
## Rules for AI assistants
- Do not add new libraries or frameworks without asking me first.
- Do not change the database schema without asking me first.
- Never put passwords, keys or secrets in code; they belong in backend/config/config.php,
  which is not committed. Update config.example.php instead.
- Do not edit files in backend/logs/.
- Make small changes and explain what you changed and why.
