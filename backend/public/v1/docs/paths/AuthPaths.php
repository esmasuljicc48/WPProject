<?php
use OpenApi\Attributes as OA;

/*
 * OpenAPI documentation of routes/AuthRoutes.php.
 * swagger-php reads the #[OA\...] attributes; the methods are empty – they only carry the documentation.
 * Keep it in sync with the routes: one method per endpoint.
 */
class AuthPaths
{
    #[OA\Post(
        path: '/auth/register',
        tags: ['auth'],
        summary: 'Create a user account (role is always user)',
        security: [],
        requestBody: new OA\RequestBody(
            required: true,
            content: new OA\JsonContent(
                required: ['first_name', 'last_name', 'email', 'password'],
                properties: [
                    new OA\Property(property: 'first_name', type: 'string', example: 'Maya'),
                    new OA\Property(property: 'last_name', type: 'string', example: 'Parker'),
                    new OA\Property(property: 'email', type: 'string', example: 'maya@looply.test'),
                    new OA\Property(property: 'password', type: 'string', example: 'Secret123')
                ]
            )
        ),
        responses: [
            new OA\Response(
                response: 201,
                description: 'User and JWT',
                content: new OA\JsonContent(ref: '#/components/schemas/AuthResponse')
            ),
            new OA\Response(
                response: 400,
                description: 'Invalid data or email taken',
                content: new OA\JsonContent(ref: '#/components/schemas/Error')
            )
        ]
    )]
    public function postAuthRegister() {}

    #[OA\Post(
        path: '/auth/login',
        tags: ['auth'],
        summary: 'Log in with email and password',
        security: [],
        requestBody: new OA\RequestBody(
            required: true,
            content: new OA\JsonContent(
                required: ['email', 'password'],
                properties: [
                    new OA\Property(property: 'email', type: 'string', example: 'maya@looply.test'),
                    new OA\Property(property: 'password', type: 'string', example: 'Secret123')
                ]
            )
        ),
        responses: [
            new OA\Response(
                response: 200,
                description: 'User and JWT',
                content: new OA\JsonContent(ref: '#/components/schemas/AuthResponse')
            ),
            new OA\Response(
                response: 400,
                description: 'Missing email or password',
                content: new OA\JsonContent(ref: '#/components/schemas/Error')
            ),
            new OA\Response(
                response: 401,
                description: 'Invalid email or password',
                content: new OA\JsonContent(ref: '#/components/schemas/Error')
            )
        ]
    )]
    public function postAuthLogin() {}

    #[OA\Put(
        path: '/auth/me',
        tags: ['auth'],
        summary: 'Update my profile (name, location, bio, avatar, password) – not email or role',
        requestBody: new OA\RequestBody(
            required: true,
            content: new OA\JsonContent(
                properties: [
                    new OA\Property(property: 'first_name', type: 'string', example: 'Maya'),
                    new OA\Property(property: 'last_name', type: 'string', example: 'Parker'),
                    new OA\Property(property: 'location', type: 'string', example: 'Sarajevo'),
                    new OA\Property(property: 'bio', type: 'string', example: 'I make things slowly.'),
                    new OA\Property(property: 'avatar_url', type: 'string', example: 'https://example.com/avatar.jpg'),
                    new OA\Property(
                        property: 'password',
                        type: 'string',
                        example: 'NewSecret123',
                        description: 'Optional'
                    ),
                    new OA\Property(property: 'password_confirm', type: 'string', example: 'NewSecret123')
                ]
            )
        ),
        responses: [
            new OA\Response(
                response: 200,
                description: 'Updated user',
                content: new OA\JsonContent(ref: '#/components/schemas/User')
            ),
            new OA\Response(
                response: 400,
                description: 'Invalid data',
                content: new OA\JsonContent(ref: '#/components/schemas/Error')
            ),
            new OA\Response(
                response: 401,
                description: 'Missing or invalid token',
                content: new OA\JsonContent(ref: '#/components/schemas/Error')
            )
        ]
    )]
    public function putAuthMe() {}
}
