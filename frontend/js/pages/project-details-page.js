/*
 * Project details – #view_project_details?id=5
 * GET projects/{id}, then (in parallel) the owner, the reviews, the categories and my favorites.
 */
const ProjectDetailsPage = {
    init: function (params) {
        const id = params.get("id");
        if (!id) {
            window.location.hash = "#view_home";
            return;
        }

        $("#projectDetails").off("click")
            .on("click", ".favorite-toggle", function () {
                Utils.toggleFavorite(id, $(this).hasClass("is-saved"), function () { ProjectDetailsPage.load(id); });
            })
            .on("click", ".btn-delete-project", function () {
                ProjectDetailsPage.remove(id);
            });

        ProjectDetailsPage.load(id);
    },

    load: function (id) {
        RestClient.get("projects/" + id, function (project) {
            const data = { project: project };
            let pending = 4;                                  // the 4 requests below arrive in any order
            const done = function () {
                pending--;
                if (pending === 0) ProjectDetailsPage.render(data);
            };
            RestClient.get("users/" + project.user_id, function (owner) { data.owner = owner; done(); });
            RestClient.get("projects/" + id + "/reviews", function (reviews) { data.reviews = reviews; done(); });
            RestClient.get("categories", function (categories) { data.categories = categories; done(); });
            RestClient.get("users/" + Auth.getUser().id + "/favorites", function (favorites) {
                data.saved = Utils.idSet(favorites).has(Number(id));
                done();
            });
        }, function (message) {
            Utils.toast(message, "error");                   // 404 Project not found.
            window.location.hash = "#view_home";
        });
    },

    render: function (data) {
        const e = Utils.escape;
        const project = data.project;
        const owner = data.owner;
        // The maker's own entry is the review written by the owner of the project
        const review = data.reviews.find(r => Number(r.user_id) === Number(project.user_id)) || data.reviews[0] || {};
        const category = data.categories.find(c => Number(c.id) === Number(project.category_id));
        const patternUrl = Utils.safeUrl(review.pattern_url);
        const canChange = Auth.canChange(project.user_id);

        $("#projectDetails").html(`
            <a class="back-link" href="#view_home">← Back to all projects</a>
            <div class="detail-card">
              <img src="${e(Utils.safeUrl(project.image_url))}" alt="${e(project.title)}">
              <div class="detail-copy">
                <div class="d-flex flex-wrap align-items-center gap-2">
                  <span class="craft-badge">${e(category ? category.name : "")}</span>
                  ${project.privacy === "private" ? '<span class="privacy-badge">Private</span>' : ""}
                </div>
                <h1>${e(project.title)}</h1>
                <a class="detail-maker-link" href="#view_profile?user_id=${e(owner.id)}">
                  ${Utils.avatar(owner, "avatar-tiny")}
                  <span>Made by ${e(Utils.fullName(owner))}${owner.location ? " · " + e(owner.location) : ""}</span>
                </a>
                <p class="detail-rating">${review.rating ? Utils.stars(review.rating) + " " + e(review.rating) + "/5" : "Not rated yet"}</p>
                <dl class="detail-list">
                  <dt>Yarn used</dt><dd>${e(review.yarn_used || "–")}</dd>
                  <dt>Hook or needle size</dt><dd>${e(review.hook_needle_size || "–")}</dd>
                  <dt>Pattern</dt><dd>${patternUrl ? `<a href="${e(patternUrl)}" target="_blank" rel="noopener">Open pattern ↗</a>` : "–"}</dd>
                  <dt>Logged</dt><dd>${e(Utils.timeAgo(project.created_at))}</dd>
                </dl>
                <p class="detail-note">${e(project.description || "No diary notes yet.")}</p>
                <div class="detail-actions">
                  <button type="button" class="btn btn-outline-looply favorite-toggle ${data.saved ? "is-saved" : ""}">
                    ${data.saved ? "♥ Saved" : "♡ Save to favorites"}
                  </button>
                  ${canChange ? `<a class="btn btn-outline-looply" href="#view_new_project?id=${e(project.id)}">Edit</a>
                  <button type="button" class="btn btn-danger-looply btn-delete-project">Delete</button>` : ""}
                </div>
              </div>
            </div>`);
    },

    remove: function (id) {
        if (!confirm("Delete this project? Its rating and favorites are deleted too.")) return;
        RestClient.delete("projects/" + id, function () {
            Utils.toast("Project deleted.", "success");
            window.location.hash = "#view_home";
        });
    }
};
