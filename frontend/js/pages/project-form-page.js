/*
 * New project (#view_new_project) and edit project (#view_new_project?id=5).
 *
 * One form, two entities:
 *   project (title, category, photo, diary notes, privacy)  -> POST/PUT projects
 *   the maker's review (rating, yarn, needles, pattern)    -> POST/PUT reviews
 */
const ProjectFormPage = {
    project: null,       // the project being edited (null = new project)
    review: null,        // the maker's review of that project (null = none yet)

    init: function (params) {
        const id = params.get("id");
        ProjectFormPage.project = null;
        ProjectFormPage.review = null;
        Utils.formError("#projectFormError", "");

        $("#projectImage").off("input").on("input", function () {
            ProjectFormPage.preview($(this).val());
        });
        $("#newProjectForm").off("submit").on("submit", function (event) {
            event.preventDefault();
            ProjectFormPage.save(Utils.formData("#newProjectForm"));
        });

        RestClient.get("categories", function (categories) {
            $("#projectCategory").html(categories.map(c =>
                `<option value="${Utils.escape(c.id)}">${Utils.escape(c.name)}</option>`).join(""));
            if (id) ProjectFormPage.loadProject(id);       // the select must have its options before fillForm()
        });
    },

    /** Edit mode: fill the form with the project and the maker's review. */
    loadProject: function (id) {
        $("#projectFormEyebrow").text("Editing a diary entry");
        $("#projectFormTitle").html("Change a few<br><em>stitches.</em>");
        $("#projectFormSubmit").text("Save changes");

        RestClient.get("projects/" + id, function (project) {
            ProjectFormPage.project = project;
            Utils.fillForm("#newProjectForm", project);
            ProjectFormPage.preview(project.image_url);
            RestClient.get("projects/" + id + "/reviews", function (reviews) {
                ProjectFormPage.review = reviews.find(r => Number(r.user_id) === Number(project.user_id)) || null;
                if (ProjectFormPage.review) Utils.fillForm("#newProjectForm", ProjectFormPage.review);
            });
        });
    },

    preview: function (url) {
        const safe = Utils.safeUrl(url);
        $("#photoPreview").toggleClass("has-photo", safe !== "").find("img").attr("src", safe);
        $("#photoPreview > span").text(safe ? "" : "＋");
    },

    save: function (form) {
        Utils.formError("#projectFormError", "");
        const editing = ProjectFormPage.project !== null;
        const ownerId = editing ? ProjectFormPage.project.user_id : Auth.getUser().id;
        const project = {
            user_id: ownerId,        // the backend overwrites it for regular users (identity from the token)
            title: form.title,
            category_id: form.category_id,
            image_url: form.image_url,
            description: form.description,
            privacy: form.privacy
        };
        const review = {
            rating: form.rating,
            yarn_used: form.yarn_used,
            hook_needle_size: form.hook_needle_size,
            pattern_url: form.pattern_url
        };
        const showError = function (message) { Utils.formError("#projectFormError", message); };

        if (editing) {
            RestClient.put("projects/" + ProjectFormPage.project.id, project, function (saved) {
                ProjectFormPage.saveReview(saved, review, "Your project was updated.");
            }, showError);
        } else {
            RestClient.post("projects", project, function (saved) {
                ProjectFormPage.saveReview(saved, review, "Added to your diary.");
            }, showError);
        }
    },

    /** Step 2: the rating and the notes of the maker – then open the project. */
    saveReview: function (project, review, successMessage) {
        const done = function () {
            Utils.toast(successMessage, "success");
            window.location.hash = "#view_project_details?id=" + project.id;
        };
        // the project is already saved: show the review problem, but stay on the form so it can be fixed
        const showError = function (message) {
            Utils.formError("#projectFormError", "The project was saved, but its details were not: " + message);
            ProjectFormPage.project = project;
        };

        if (ProjectFormPage.review) {
            RestClient.put("reviews/" + ProjectFormPage.review.id, review, done, showError);
        } else {
            review.project_id = project.id;
            review.user_id = project.user_id;
            RestClient.post("reviews", review, function (saved) {
                ProjectFormPage.review = saved;
                done();
            }, showError);
        }
    }
};
