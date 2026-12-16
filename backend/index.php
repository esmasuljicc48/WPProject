<?php
/*
 * HTTP request -> routes -> services -> DAO -> MySQL
 */

require __DIR__ . '/vendor/autoload.php';
if (!file_exists(__DIR__ . '/config/config.php')) {
    http_response_code(500);
    exit('Missing backend/config/config.php – copy config.example.php to config.php and set your database credentials.');
}

require_once __DIR__ . '/services/CategoryService.php';
require_once __DIR__ . '/services/UserService.php';
require_once __DIR__ . '/services/ProjectService.php';
require_once __DIR__ . '/services/ReviewService.php';
require_once __DIR__ . '/services/FavoriteService.php';
require_once __DIR__ . '/services/OpenMeteoService.php';
require_once __DIR__ . '/services/AuthService.php';

require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/middleware/RoleMiddleware.php';
require_once __DIR__ . '/utils/Roles.php';
require_once __DIR__ . '/middleware/RequestLogMiddleware.php';
require_once __DIR__ . '/middleware/ErrorMiddleware.php';

function get_request_data()
{
    $data = Flight::request()->data->getData();
    if (!empty($data)) {
        return $data;
    }

    $body = Flight::request()->getBody();
    if ($body === '') {
        return [];
    }

    $decoded = json_decode($body, true);
    if (!is_array($decoded)) {
        throw new ValidationException('Request body must be a valid JSON object.');
    }

    return $decoded;
}

/* Register every service once; routes access the shared service instances. */
Flight::register('category_service', 'CategoryService');
Flight::register('user_service', 'UserService');
Flight::register('project_service', 'ProjectService');
Flight::register('review_service', 'ReviewService');
Flight::register('favorite_service', 'FavoriteService');
Flight::register('open_meteo_service', 'OpenMeteoService');
Flight::register('auth_service', 'AuthService');

/* ---------- Global middleware ---------- */

// 1. Request logging: every request -> logs/info.log
$request_logger = new RequestLogMiddleware();
Flight::before('start', function () use ($request_logger) {
    $request_logger->before();
});

// 2. Error handling: every unhandled exception -> JSON response (+ logs/error.log)
$error_handler = new ErrorMiddleware();
Flight::map('error', [$error_handler, 'handle']);
Flight::map('notFound', [$error_handler, 'not_found']);

/* ---------- Public routes (no token needed) ---------- */

Flight::route('GET /', function () {
    Flight::json([
        'app' => 'Looply API',
        'message' => 'The backend is running.',
        'docs' => 'public/v1/docs/'
    ]);
});
require_once __DIR__ . '/routes/AuthRoutes.php';

/* ---------- Protected routes ----------
 * AuthMiddleware runs before EVERY route in this group: written once, impossible to forget.
 * Admin-only routes additionally have  ->addMiddleware(new RoleMiddleware([Roles::ADMIN]))
 */
Flight::group('', function () {
    require_once __DIR__ . '/routes/CategoryRoutes.php';
    require_once __DIR__ . '/routes/UserRoutes.php';
    require_once __DIR__ . '/routes/ProjectRoutes.php';
    require_once __DIR__ . '/routes/ReviewRoutes.php';
    require_once __DIR__ . '/routes/FavoriteRoutes.php';
    require_once __DIR__ . '/routes/WeatherRoutes.php';
}, [new AuthMiddleware()]);

Flight::start();
