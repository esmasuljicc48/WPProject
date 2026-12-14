<?php
/** PRESENTATION LAYER – favorites. Keep OpenAPI paths in sync with this file. */

Flight::route('GET /favorites', function () {
    Flight::json(Flight::favorite_service()->get_all());
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

Flight::route('GET /favorites/@user_id:[0-9]+/@project_id:[0-9]+', function ($user_id, $project_id) {
    Flight::json(Flight::favorite_service()->get_by_id($user_id, $project_id, Flight::get('user')));
});

Flight::route('GET /users/@id:[0-9]+/favorites', function ($id) {
    Flight::json(Flight::favorite_service()->get_by_user($id, Flight::get('user')));
});

Flight::route('POST /favorites', function () {
    $data = get_request_data();
    Flight::json(Flight::favorite_service()->add($data, Flight::get('user')), 201);
});

Flight::route('PUT /favorites/@user_id:[0-9]+/@project_id:[0-9]+', function ($user_id, $project_id) {
    $data = get_request_data();
    Flight::json(Flight::favorite_service()->update($data, $user_id, $project_id, Flight::get('user')));
});

Flight::route('DELETE /favorites/@user_id:[0-9]+/@project_id:[0-9]+', function ($user_id, $project_id) {
    Flight::favorite_service()->delete($user_id, $project_id, Flight::get('user'));
    Flight::json(['message' => 'Favorite deleted.']);
});
