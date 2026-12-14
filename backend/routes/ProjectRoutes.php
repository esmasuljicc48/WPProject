<?php
/** PRESENTATION LAYER – projects. Keep OpenAPI paths in sync with this file. */

Flight::route('GET /projects', function () {
    $query = Flight::request()->query;
    Flight::json(Flight::project_service()->get_feed($query['privacy'] ?? null, Flight::get('user')));
});

Flight::route('GET /projects/@id:[0-9]+', function ($id) {
    Flight::json(Flight::project_service()->get_by_id_for($id, Flight::get('user')));
});

Flight::route('POST /projects', function () {
    $data = get_request_data();
    Flight::json(Flight::project_service()->add($data, Flight::get('user')), 201);
});

Flight::route('PUT /projects/@id:[0-9]+', function ($id) {
    $data = get_request_data();
    Flight::json(Flight::project_service()->update($data, $id, Flight::get('user')));
});

Flight::route('DELETE /projects/@id:[0-9]+', function ($id) {
    Flight::project_service()->delete($id, Flight::get('user'));
    Flight::json(['message' => 'Project deleted.']);
});
