<?php
/**
 * PRESENTATION LAYER – authentication
 * register and login are PUBLIC: a user who is not logged in has no token yet.
 * PUT /auth/me needs a valid token (route-level middleware, this file is outside the protected group).
 * Keep OpenAPI paths in sync with this file.
 */

Flight::route('POST /auth/register', function () {
    $data = get_request_data();
    Flight::json(Flight::auth_service()->register($data), 201);
});

Flight::route('POST /auth/login', function () {
    $data = get_request_data();
    Flight::json(Flight::auth_service()->login($data));
});

Flight::route('PUT /auth/me', function () {
    $data = get_request_data();
    Flight::json(Flight::auth_service()->update_profile(Flight::get('user')['id'], $data));
})->addMiddleware(new AuthMiddleware());
