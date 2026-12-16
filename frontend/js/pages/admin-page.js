/*
 * Admin panel (#view_admin, admins only – app.js keeps regular users out, RoleMiddleware is the real guard).
 * Categories and users: full CRUD in modals. Projects, ratings and favorites: list + moderation (delete).
 */
const AdminPage = {
    categories: [],
    users: [],
    projects: [],

    init: function () {
        $("#addCategoryButton").off("click").on("click", function () { AdminPage.openCategory(null); });
        $("#addUserButton").off("click").on("click", function () { AdminPage.openUser(null); });

        $("#categoryForm").off("submit").on("submit", function (event) {
            event.preventDefault();
            AdminPage.saveCategory(Utils.formData("#categoryForm"));
        });
        $("#userForm").off("submit").on("submit", function (event) {
            event.preventDefault();
            AdminPage.saveUser(Utils.formData("#userForm"));
        });

        // The rows are created later, by render() -> delegated events on the tables
        $("#categoriesTable").off("click")
            .on("click", ".btn-edit", function () { AdminPage.openCategory($(this).data("id")); })
            .on("click", ".btn-delete", function () { AdminPage.remove("categories/" + $(this).data("id"), "Category deleted."); });
        $("#usersTable").off("click")
            .on("click", ".btn-edit", function () { AdminPage.openUser($(this).data("id")); })
            .on("click", ".btn-delete", function () { AdminPage.remove("users/" + $(this).data("id"), "User deleted."); });
        $("#projectsTable").off("click")
            .on("click", ".btn-delete", function () { AdminPage.remove("projects/" + $(this).data("id"), "Project deleted."); });
        $("#reviewsTable").off("click")
            .on("click", ".btn-delete", function () { AdminPage.remove("reviews/" + $(this).data("id"), "Rating deleted."); });
        $("#favoritesTable").off("click")
            .on("click", ".btn-delete", function () { AdminPage.remove("favorites/" + $(this).data("user") + "/" + $(this).data("project"), "Favorite deleted."); });

        AdminPage.load();
    },

    /** Categories, users and projects first (the other tables show their names), then ratings and favorites. */
    load: function () {
        let pending = 3;
        const done = function () {
            pending--;
            if (pending > 0) return;
            AdminPage.renderCategories();
            AdminPage.renderUsers();
            AdminPage.renderProjects();
            RestClient.get("reviews", AdminPage.renderReviews);
            RestClient.get("favorites", AdminPage.renderFavorites);
        };
        RestClient.get("categories", function (categories) { AdminPage.categories = categories; done(); });
        RestClient.get("users", function (users) { AdminPage.users = users; done(); });
        RestClient.get("projects", function (projects) { AdminPage.projects = projects; done(); });  // admins get private ones too
    },

    actions: function (id, editable) {
        return '<td class="text-end text-nowrap">'
            + (editable ? '<button type="button" class="btn btn-sm btn-outline-looply btn-edit me-1" data-id="' + Utils.escape(id) + '">Edit</button>' : "")
            + '<button type="button" class="btn btn-sm btn-danger-looply btn-delete" data-id="' + Utils.escape(id) + '">Delete</button></td>';
    },

    userName: function (id) {
        const user = AdminPage.users.find(u => Number(u.id) === Number(id));
        return user ? Utils.fullName(user) : "#" + id;
    },

    projectTitle: function (id) {
        const project = AdminPage.projects.find(p => Number(p.id) === Number(id));
        return project ? project.title : "#" + id;
    },

    emptyRow: function (columns, text) {
        return '<tr><td colspan="' + columns + '" class="text-center text-muted">' + text + "</td></tr>";
    },

    renderCategories: function () {
        const e = Utils.escape;
        $("#categoriesTable").html(AdminPage.categories.map(c =>
            `<tr><td>${e(c.name)}</td><td>${e(c.description || "")}</td>${AdminPage.actions(c.id, true)}</tr>`).join("")
            || AdminPage.emptyRow(3, "No categories yet."));
    },

    renderUsers: function () {
        const e = Utils.escape;
        $("#usersTable").html(AdminPage.users.map(u =>
            `<tr><td><a href="#view_profile?user_id=${e(u.id)}">${e(Utils.fullName(u))}</a></td><td>${e(u.email)}</td>
             <td><span class="role-badge">${e(u.role)}</span></td><td>${e(u.location || "")}</td>${AdminPage.actions(u.id, true)}</tr>`).join(""));
    },

    renderProjects: function () {
        const e = Utils.escape;
        $("#projectsTable").html(AdminPage.projects.map(p =>
            `<tr><td><a href="#view_project_details?id=${e(p.id)}">${e(p.title)}</a></td>
             <td>${e(p.owner_first_name + " " + p.owner_last_name)}</td><td>${e(p.category_name)}</td>
             <td>${p.privacy === "private" ? '<span class="privacy-badge">Private</span>' : "Public"}</td>
             <td>${e(Utils.ratingText(p.average_rating))}</td>
             <td class="text-end text-nowrap"><a class="btn btn-sm btn-outline-looply me-1" href="#view_new_project?id=${e(p.id)}">Edit</a>
             <button type="button" class="btn btn-sm btn-danger-looply btn-delete" data-id="${e(p.id)}">Delete</button></td></tr>`).join("")
            || AdminPage.emptyRow(6, "No projects yet."));
    },

    renderReviews: function (reviews) {
        const e = Utils.escape;
        $("#reviewsTable").html(reviews.map(r =>
            `<tr><td><a href="#view_project_details?id=${e(r.project_id)}">${e(AdminPage.projectTitle(r.project_id))}</a></td>
             <td>${e(AdminPage.userName(r.user_id))}</td><td>${e(r.rating)}/5</td><td>${e(r.yarn_used || "")}</td>
             ${AdminPage.actions(r.id, false)}</tr>`).join("")
            || AdminPage.emptyRow(5, "No ratings yet."));
    },

    renderFavorites: function (favorites) {
        const e = Utils.escape;
        $("#favoritesTable").html(favorites.map(f =>
            `<tr><td>${e(AdminPage.userName(f.user_id))}</td><td>${e(AdminPage.projectTitle(f.project_id))}</td><td>${e(Utils.timeAgo(f.created_at))}</td>
             <td class="text-end"><button type="button" class="btn btn-sm btn-danger-looply btn-delete" data-user="${e(f.user_id)}" data-project="${e(f.project_id)}">Delete</button></td></tr>`).join("")
            || AdminPage.emptyRow(4, "No favorites yet."));
    },

    openCategory: function (id) {
        const category = AdminPage.categories.find(c => Number(c.id) === Number(id));
        $("#categoryForm")[0].reset();
        Utils.formError("#categoryFormError", "");
        Utils.fillForm("#categoryForm", category || { id: "" });
        $("#categoryModalTitle").text(category ? "Edit category" : "New category");
        Utils.showModal("#categoryModal");
    },

    saveCategory: function (category) {
        const done = function () {
            Utils.hideModal("#categoryModal");
            Utils.toast("Category saved.", "success");
            AdminPage.load();
        };
        const failed = function (message) { Utils.formError("#categoryFormError", message); };
        if (category.id) {
            RestClient.put("categories/" + category.id, category, done, failed);
        } else {
            RestClient.post("categories", category, done, failed);
        }
    },

    openUser: function (id) {
        const user = AdminPage.users.find(u => Number(u.id) === Number(id));
        $("#userForm")[0].reset();
        Utils.formError("#userFormError", "");
        Utils.fillForm("#userForm", user || { id: "", role: "user" });
        $("#userModalTitle").text(user ? "Edit user" : "New user");
        $("#userPassword").prop("required", !user);
        $("#userPasswordHint").text(user ? "(leave empty to keep the current one)" : "(at least 8 characters, a letter and a number)");
        Utils.showModal("#userModal");
    },

    saveUser: function (user) {
        const done = function () {
            Utils.hideModal("#userModal");
            Utils.toast("User saved.", "success");
            AdminPage.load();
        };
        const failed = function (message) { Utils.formError("#userFormError", message); };
        if (user.id) {
            RestClient.put("users/" + user.id, user, done, failed);
        } else {
            RestClient.post("users", user, done, failed);
        }
    },

    /** DELETE + load again. A 400 (e.g. "This category still contains 2 project(s)") is shown by RestClient. */
    remove: function (url, successMessage) {
        if (!confirm("Delete it? This cannot be undone.")) return;
        RestClient.delete(url, function () {
            Utils.toast(successMessage, "success");
            AdminPage.load();
        });
    }
};
