<?php

require_once __DIR__ . '/BaseService.php';
require_once __DIR__ . '/../dao/ProjectDao.php';
require_once __DIR__ . '/../dao/UserDao.php';
require_once __DIR__ . '/../dao/CategoryDao.php';

class ProjectService extends BaseService
{
    protected $entity_name = 'Project';
    private $user_dao;
    private $category_dao;

    /** DAOs can be passed in (used by unit tests); by default real DAOs are created. */
    public function __construct($dao = null, $user_dao = null, $category_dao = null)
    {
        parent::__construct($dao ?? new ProjectDao());
        $this->user_dao = $user_dao ?? new UserDao();
        $this->category_dao = $category_dao ?? new CategoryDao();
    }

    /** Same URL, different data: admins see every project, regular users only public ones (?privacy is ignored). */
    public function get_feed($privacy = null, $current_user = null)
    {
        if ($current_user !== null && $current_user['role'] !== Roles::ADMIN) {
            $privacy = 'public';
        }
        if ($privacy !== null) {
            Validator::one_of($privacy, 'privacy', ['public', 'private']);
        }

        return $this->dao->get_feed($privacy);
    }

    /** A private project can only be opened by its owner (or an admin). */
    public function get_by_id_for($id, $current_user = null)
    {
        $project = $this->get_by_id($id);
        if ($project['privacy'] === 'private') {
            $this->check_owner($project, $current_user);
        }

        return $project;
    }

    /** On somebody else's profile a regular user sees only the public projects. */
    public function get_by_user($user_id, $current_user = null)
    {
        if (!$this->user_dao->get_by_id($user_id)) {
            throw new NotFoundException('User not found.');
        }
        $privacy = null;
        if ($current_user !== null && $current_user['role'] !== Roles::ADMIN && (int) $current_user['id'] !== (int) $user_id) {
            $privacy = 'public';
        }

        return $this->dao->get_by_user($user_id, $privacy);
    }

    public function add($project, $current_user = null)
    {
        // Regular users always create projects for THEMSELVES, admins may create one for anybody
        if ($current_user !== null && $current_user['role'] !== Roles::ADMIN) {
            $project['user_id'] = $current_user['id'];
        }

        return parent::add($this->empty_to_null($project, ['description']));
    }

    public function update($project, $id, $current_user = null)
    {
        $existing = $this->get_by_id($id);              // 404 if it does not exist
        $this->check_owner($existing, $current_user);   // 403 if it is not yours
        $project['user_id'] = $existing['user_id'];     // the owner never changes

        return parent::update($this->empty_to_null($project, ['description']), $id);
    }

    public function delete($id, $current_user = null)
    {
        $this->check_owner($this->get_by_id($id), $current_user);
        $this->dao->delete($id);
    }

    protected function validate($project, $id = null)
    {
        Validator::required($project, ['user_id', 'category_id', 'title', 'image_url', 'privacy']);
        Validator::integer($project['user_id'], 'user_id', 1);
        Validator::integer($project['category_id'], 'category_id', 1);
        Validator::length($project['title'], 'title', 2, 255);
        Validator::length($project['image_url'], 'image_url', 1, 500);
        Validator::url($project['image_url'], 'image_url');
        if (!empty($project['description'])) {
            Validator::length($project['description'], 'description', 0, 5000);
        }
        Validator::one_of($project['privacy'], 'privacy', ['public', 'private']);
        // Rule: the project owner and category must exist.
        if (!$this->user_dao->get_by_id($project['user_id'])) {
            throw new ValidationException('The selected user does not exist.');
        }
        if (!$this->category_dao->get_by_id($project['category_id'])) {
            throw new ValidationException('The selected category does not exist.');
        }
    }
}
