<?php

require_once __DIR__ . '/../utils/exceptions.php';
require_once __DIR__ . '/../utils/Validator.php';
require_once __DIR__ . '/../utils/Roles.php';
require_once __DIR__ . '/../dao/FavoriteDao.php';
require_once __DIR__ . '/../dao/UserDao.php';
require_once __DIR__ . '/../dao/ProjectDao.php';

class FavoriteService
{
    private $dao;
    private $user_dao;
    private $project_dao;

    /** DAOs can be passed in (used by unit tests); by default real DAOs are created. */
    public function __construct($dao = null, $user_dao = null, $project_dao = null)
    {
        $this->dao = $dao ?? new FavoriteDao();
        $this->user_dao = $user_dao ?? new UserDao();
        $this->project_dao = $project_dao ?? new ProjectDao();
    }

    public function get_all()
    {
        return $this->dao->get_all();
    }

    public function get_by_id($user_id, $project_id, $current_user = null)
    {
        $favorite = $this->dao->get_by_user_and_project($user_id, $project_id);
        if (!$favorite) {
            throw new NotFoundException('Favorite not found.');
        }
        $this->check_owner($favorite, $current_user);

        return $favorite;
    }

    public function get_by_user($user_id, $current_user = null)
    {
        Validator::integer($user_id, 'user_id', 1);
        if (!$this->user_dao->get_by_id($user_id)) {
            throw new NotFoundException('User not found.');
        }
        $this->check_owner(['user_id' => $user_id], $current_user);

        return $this->dao->get_projects_by_user($user_id);
    }

    public function add($favorite, $current_user = null)
    {
        // Regular users always save favorites for THEMSELVES, admins may save one for anybody
        if ($current_user !== null && $current_user['role'] !== Roles::ADMIN) {
            $favorite['user_id'] = $current_user['id'];
        }
        Validator::required($favorite, ['user_id', 'project_id']);
        Validator::integer($favorite['user_id'], 'user_id', 1);
        Validator::integer($favorite['project_id'], 'project_id', 1);
        if (!$this->user_dao->get_by_id($favorite['user_id'])) {
            throw new ValidationException('The selected user does not exist.');
        }
        if (!$this->project_dao->get_by_id($favorite['project_id'])) {
            throw new ValidationException('The selected project does not exist.');
        }
        // Rule: a user can save a project only once.
        if ($this->dao->get_by_user_and_project($favorite['user_id'], $favorite['project_id'])) {
            throw new ValidationException('This project is already saved as a favorite.');
        }

        $this->dao->add($favorite);

        return $this->get_by_id($favorite['user_id'], $favorite['project_id']);
    }

    public function update($favorite, $user_id, $project_id, $current_user = null)
    {
        $this->get_by_id($user_id, $project_id, $current_user);
        throw new ValidationException('Favorites do not have editable fields.');
    }

    public function delete($user_id, $project_id, $current_user = null)
    {
        $this->get_by_id($user_id, $project_id, $current_user);
        $this->dao->delete_by_user_and_project($user_id, $project_id);
    }

    /** OWNERSHIP check (same rule as BaseService::check_owner): own favorites only, admins every favorite. */
    private function check_owner($favorite, $current_user)
    {
        if ($current_user === null || $current_user['role'] === Roles::ADMIN) {
            return;
        }
        if ((int) $favorite['user_id'] !== (int) $current_user['id']) {
            throw new ForbiddenException('You can only access your own favorites.');
        }
    }
}
