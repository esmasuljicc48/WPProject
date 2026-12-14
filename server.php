<?php
/*
 * Router for PHP's built-in web server – serves the frontend and the backend from ONE origin
 * (same host and port, so the browser needs no CORS).
 *
 * HOW TO START THE SERVER
 *   1. Start MySQL (XAMPP Control Panel -> MySQL -> Start).
 *   2. Open a terminal in the project root folder (the folder that contains this file) and run:
 *        php -S localhost:8000 server.php
 *   3. Leave the terminal open; stop the server with Ctrl+C.
 *
 * HOW TO ACCESS IT
 *   Frontend (the SPA):   http://localhost:8000/frontend/
 *                         (http://localhost:8000/ redirects there)
 *   Backend (REST API):   http://localhost:8000/backend/
 *                         e.g. http://localhost:8000/backend/categories  (needs the JWT token)
 *   Swagger UI:           http://localhost:8000/backend/public/v1/docs/
 *
 * The frontend computes the API URL itself (frontend/js/config.js): .../frontend/ -> .../backend/
 *
 * Alternative without this file: XAMPP Apache serves the project folder directly:
 *   Frontend: http://localhost/WPProject/frontend/
 *   Backend:  http://localhost/WPProject/backend/
 */

$path =parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

if ($path === '/' || $path === '') {
    header('Location: /frontend/');
    return true;
}

if (strpos($path, '/backend') === 0) {
    $file = __DIR__ . $path;

    if (is_dir($file) && is_file(rtrim($file, '/') . '/index.html')) {
        if (substr($path, -1) !== '/') {
            header("Location: $path/");
            return true;
        }
        header('Content-Type: text/html; charset=utf-8');
        readfile(rtrim($file, '/') . '/index.html');
        return true;
    }

    if (is_file($file) && pathinfo($file, PATHINFO_EXTENSION) !== 'php') {
        return false;
    }

    if (is_file($file) && basename($file) !== 'index.php') {
        chdir(dirname($file));
        require $file;
        return true;
    }

    $_SERVER['SCRIPT_NAME'] = '/backend/index.php';
    chdir(__DIR__ . '/backend');
    require __DIR__ . '/backend/index.php';
    return true;
}

return false;
