<?php
require_once __DIR__ . '/UserService.php';
require_once __DIR__ . '/../dao/UserDao.php';
require_once __DIR__ . '/../utils/Roles.php';
require_once __DIR__ . '/../utils/Logger.php';
require_once __DIR__ . '/../config/config.php';

use Firebase\JWT\JWT;

class AuthService
{
    private $user_service;
    private $user_dao;

    public function __construct($user_service = null, $user_dao = null)
    {
        $this->user_service = $user_service ?? new UserService();
        $this->user_dao = $user_dao ?? new UserDao();
    }

    /** Create a regular user account and log the user in immediately. */
    public function register($data)
    {
        Validator::required($data, ['first_name', 'last_name', 'email', 'password']);

        // Rule: everybody who registers is a regular USER – never trust a "role" sent by the client
        $data['role'] = Roles::USER;
        $user = $this->user_service->add($data);     // validates + hashes the password

        Logger::info("REGISTER user={$user['id']} email={$user['email']}");
        return ['user' => $user, 'token' => $this->create_token($user)];
    }

    public function login($data)
    {
        Validator::required($data, ['email', 'password']);
        $user = $this->user_dao->get_by_email(strtolower(trim($data['email'])));

        // Same message for "unknown email" and "wrong password" – do not tell attackers which emails exist
        if (!$user || !password_verify($data['password'], $user['password_hash'])) {
            Logger::error("LOGIN FAILED email={$data['email']}");
            throw new UnauthorizedException('Invalid email or password.');
        }

        unset($user['password_hash']);              // never send the hash to the client
        Logger::info("LOGIN user={$user['id']} role={$user['role']}");
        return ['user' => $user, 'token' => $this->create_token($user)];
    }

    /** Users may change their name, location, bio, avatar and password – NOT their email or role. */
    public function update_profile($user_id, $data)
    {
        $current = $this->user_service->get_by_id($user_id);
        if (!empty($data['password']) && ($data['password_confirm'] ?? null) !== $data['password']) {
            throw new ValidationException('Passwords do not match.');
        }
        $changes = array_merge($current, [
            'first_name' => $data['first_name'] ?? $current['first_name'],
            'last_name' => $data['last_name'] ?? $current['last_name'],
            'location' => $data['location'] ?? $current['location'],
            'bio' => $data['bio'] ?? $current['bio'],
            'avatar_url' => $data['avatar_url'] ?? $current['avatar_url'],
            'password' => $data['password'] ?? null
        ]);
        return $this->user_service->update($changes, $user_id);
    }

    /**
     * A JWT has 3 parts: header.payload.signature
     * The payload is only Base64 encoded (anybody can READ it) – never put secrets in it.
     * The signature (made with JWT_SECRET) proves that WE created it and nobody changed it.
     */
    private function create_token($user)
    {
        $payload = [
            'user' => [
                'id' => $user['id'],
                'email' => $user['email'],
                'first_name' => $user['first_name'],
                'last_name' => $user['last_name'],
                'role' => $user['role']
            ],
            'iat' => time(),                                   // issued at
            'exp' => time() + (int) Config::JWT_EXPIRATION()   // expires – without it a token is valid forever
        ];
        return JWT::encode($payload, Config::JWT_SECRET(), 'HS256');
    }
}
