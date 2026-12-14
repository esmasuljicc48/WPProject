<?php
/** PRESENTATION LAYER – categories. Keep OpenAPI paths in sync with this file. */

Flight::route('GET /categories', function () {
    Flight::json(Flight::category_service()->get_all());
});

Flight::route('GET /categories/@id:[0-9]+', function ($id) {
    Flight::json(Flight::category_service()->get_by_id($id));
});

Flight::route('POST /categories', function () {
    $data = get_request_data();
    Flight::json(Flight::category_service()->add($data), 201);
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

Flight::route('PUT /categories/@id:[0-9]+', function ($id) {
    $data = get_request_data();
    Flight::json(Flight::category_service()->update($data, $id));
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

Flight::route('DELETE /categories/@id:[0-9]+', function ($id) {
    Flight::category_service()->delete($id);
    Flight::json(['message' => 'Category deleted.']);
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));
