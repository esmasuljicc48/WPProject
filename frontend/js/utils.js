/*
 * Small helpers used by many pages.
 */
const Utils = {
    /** Bootstrap toast in the corner (instead of an extra toast library). type: success | error | warning | info */
    toast: function (message, type = "info") {
        const toast = $('<div class="toast app-toast align-items-center border-0" role="status" aria-live="polite" aria-atomic="true">'
            + '<div class="d-flex"><div class="toast-body"></div>'
            + '<button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div></div>');
        toast.addClass("app-toast-" + type).find(".toast-body").text(message);
        $("#toastContainer").append(toast);
        toast.on("hidden.bs.toast", function () { toast.remove(); });
        bootstrap.Toast.getOrCreateInstance(toast[0], { delay: 3500 }).show();
    },

    /** Text from the API -> safe HTML (a project called <img onerror=...> must not run JavaScript). */
    escape: function (value) {
        return $("<div>").text(value === null || value === undefined ? "" : String(value)).html();
    },

    /** Only http(s) links may become href/src – never "javascript:..." */
    safeUrl: function (url) {
        return /^https?:\/\//i.test(String(url || "")) ? url : "";
    },

    /** Read all fields of a <form> into an object: { title: "...", privacy: "..." } */
    formData: function (formSelector) {
        return Object.fromEntries(new FormData($(formSelector)[0]).entries());
    },

    /** Put the values of an object into the fields of a form (by name). */
    fillForm: function (formSelector, data) {
        const form = $(formSelector);
        Object.keys(data).forEach(function (key) {
            const field = form.find('[name="' + key + '"]');
            if (field.is(":radio")) {
                field.prop("checked", false).filter('[value="' + data[key] + '"]').prop("checked", true);
            } else {
                field.val(data[key] === null ? "" : data[key]);
            }
        });
    },

    showModal: function (selector) {
        bootstrap.Modal.getOrCreateInstance(document.querySelector(selector)).show();
    },

    hideModal: function (selector) {
        bootstrap.Modal.getOrCreateInstance(document.querySelector(selector)).hide();
    },

    /** Show the backend's message (400) inside a form, or hide it with an empty message. */
    formError: function (selector, message) {
        $(selector).text(message || "").toggleClass("d-none", !message);
    },

    initials: function (firstName, lastName) {
        return ((firstName || "?")[0] + (lastName || "")[0]).toUpperCase();
    },

    /** Photo of the user, or the initials in a circle. */
    avatar: function (user, sizeClass) {
        const url = Utils.safeUrl(user.avatar_url);
        if (url) {
            return '<img class="avatar avatar-photo ' + sizeClass + '" src="' + Utils.escape(url) + '" alt="">';
        }
        return '<span class="avatar ' + sizeClass + '">' + Utils.escape(Utils.initials(user.first_name, user.last_name)) + "</span>";
    },

    fullName: function (user) {
        return (user.first_name || "") + " " + (user.last_name || "");
    },

    /** average_rating "4.5000" -> "4.5/5", 0 -> "New" */
    ratingText: function (rating) {
        const value = Number(rating);
        return value > 0 ? (Math.round(value * 10) / 10) + "/5" : "New";
    },

    stars: function (rating) {
        const value = Math.round(Number(rating) || 0);
        return "★".repeat(value) + "☆".repeat(5 - value);
    },

    /** MySQL "2026-10-09 19:00:00" -> "2 hours ago", "3 days ago", "9 Oct 2026" */
    timeAgo: function (value) {
        if (!value) return "";
        const date = new Date(String(value).replace(" ", "T"));
        const minutes = Math.round((Date.now() - date.getTime()) / 60000);
        if (minutes < 1) return "Just now";
        if (minutes < 60) return minutes + " min ago";
        if (minutes < 60 * 24) return Math.round(minutes / 60) + " hours ago";
        if (minutes < 60 * 24 * 7) {
            const days = Math.round(minutes / (60 * 24));
            return days === 1 ? "Yesterday" : days + " days ago";
        }
        return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    },

    /**
     * One project card from <template id="projectCardTemplate"> (index.html).
     * textContent is used for every value, so nothing from the API is interpreted as HTML.
     * owner: used when the list has no owner columns (GET users/{id}/projects).
     */
    projectCard: function (project, isSaved, owner) {
        const card = document.querySelector("#projectCardTemplate").content.cloneNode(true);
        const firstName = project.owner_first_name || (owner && owner.first_name) || "";
        const lastName = project.owner_last_name || (owner && owner.last_name) || "";
        const image = card.querySelector(".project-image");
        image.src = Utils.safeUrl(project.image_url);
        image.alt = project.title;
        card.querySelector(".project-card").dataset.id = project.id;
        card.querySelector(".craft-badge").textContent = project.category_name || "";
        card.querySelector(".rating").textContent = Utils.ratingText(project.average_rating);
        card.querySelector(".project-title").textContent = project.title;
        card.querySelector(".maker-name").textContent = (firstName + " " + (lastName ? lastName[0] + "." : "")).trim();
        card.querySelector(".maker-avatar").textContent = Utils.initials(firstName, lastName);
        card.querySelector(".project-date").textContent = Utils.timeAgo(project.created_at);
        card.querySelector(".privacy-badge").classList.toggle("d-none", project.privacy !== "private");
        const favorite = card.querySelector("[data-favorite]");
        favorite.dataset.id = project.id;
        favorite.classList.toggle("is-saved", isSaved);
        favorite.setAttribute("aria-label", isSaved ? "Remove project from saved favorites" : "Save project");
        return card;
    },

    /** Draw a list of projects into a grid. savedIds: Set of project ids the user has saved. */
    renderProjectGrid: function (selector, projects, savedIds, owner) {
        const grid = $(selector).empty();
        projects.forEach(function (project) {
            grid.append(Utils.projectCard(project, savedIds.has(Number(project.id)), owner));
        });
    },

    /**
     * Clicks inside a project grid (delegated: the cards are created later, by render()).
     *  - heart -> save / remove the favorite, then onChange() loads the data again
     *  - card  -> open the project details
     */
    bindProjectGrid: function (selector, onChange) {
        $(selector).off("click")
            .on("click", ".favorite-button", function (event) {
                event.stopPropagation();
                Utils.toggleFavorite($(this).data("id"), $(this).hasClass("is-saved"), onChange);
            })
            .on("click", ".project-card", function () {
                window.location.hash = "#view_project_details?id=" + $(this).data("id");
            });
    },

    toggleFavorite: function (projectId, isSaved, onChange) {
        const userId = Auth.getUser().id;
        if (isSaved) {
            RestClient.delete("favorites/" + userId + "/" + projectId, function () {
                Utils.toast("Removed from your saved favorites.", "info");
                onChange();
            });
        } else {
            RestClient.post("favorites", { project_id: projectId }, function () {
                Utils.toast("Saved to your favorites.", "success");
                onChange();
            });
        }
    },

    /** Set of project ids from GET users/{id}/favorites */
    idSet: function (projects) {
        return new Set(projects.map(function (project) { return Number(project.id); }));
    },

    /** One forecast day (from our backend, which calls Open-Meteo) as a small card. */
    weatherDay: function (day) {
        const date = new Date(day.date + "T00:00:00");
        return '<div class="weather-day">'
            + '<span class="weather-date">' + Utils.escape(date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric" })) + "</span>"
            + '<strong>' + Utils.escape(day.temp_max) + "° / " + Utils.escape(day.temp_min) + "°</strong>"
            + "<span>" + Utils.escape(day.description) + "</span>"
            + "<small>" + Utils.escape(day.precipitation_probability ?? 0) + "% rain</small>"
            + "</div>";
    }
};
