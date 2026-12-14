/*
 * Profile – #view_profile (me) or #view_profile?user_id=3 (another maker).
 * GET users/{id}, GET users/{id}/projects and my favorites; PUT auth/me to edit my own profile.
 */
const ProfilePage = {
    userId: null,
    user: null,

    init: function (params) {
        const me = Auth.getUser();
        ProfilePage.userId = Number(params.get("user_id") || me.id);
        const isMe = ProfilePage.userId === Number(me.id);

        // Other makers' favorites are private (the backend answers 403) – the tab is only for my own profile
        $(".own-profile-only").toggleClass("d-none", !isMe);
        $("#editProfileButton").toggleClass("d-none", !isMe).off("click").on("click", ProfilePage.openEdit);
        $("#projectsTab").text(isMe ? "My projects" : "Projects");
        $("#editProfileForm").off("submit").on("submit", function (event) {
            event.preventDefault();
            ProfilePage.save(Utils.formData("#editProfileForm"));
        });

        Utils.bindProjectGrid("#profileProjectGrid", ProfilePage.load);
        Utils.bindProjectGrid("#profileFavoriteGrid", ProfilePage.load);
        ProfilePage.load();
    },

    load: function () {
        const id = ProfilePage.userId;
        RestClient.get("users/" + id, function (user) {
            ProfilePage.user = user;
            ProfilePage.renderHeader(user);
            // my favorites: for the hearts on the cards and for the "Saved favorites" tab
            RestClient.get("users/" + Auth.getUser().id + "/favorites", function (favorites) {
                const savedIds = Utils.idSet(favorites);
                RestClient.get("users/" + id + "/projects", function (projects) {
                    Utils.renderProjectGrid("#profileProjectGrid", projects, savedIds, user);
                    $("#projectCountStat").text(projects.length);
                    $("#profileProjectsEmpty").toggleClass("d-none", projects.length > 0);
                });
                Utils.renderProjectGrid("#profileFavoriteGrid", favorites, savedIds);
                $("#favoriteCountStat").text(favorites.length);
                $("#profileFavoritesEmpty").toggleClass("d-none", favorites.length > 0);
            });
        }, function (message) {
            Utils.toast(message, "error");                   // 404 User not found.
            window.location.hash = "#view_home";
        });
    },

    renderHeader: function (user) {
        $("#profileAvatar").html(Utils.avatar(user, "profile-avatar"));
        $("#profileName").html(Utils.escape(user.first_name) + " <em>" + Utils.escape(user.last_name) + "</em>");
        $("#profileLocation").text(user.location || "Somewhere cozy");
        $("#profileBio").text(user.bio || "");
    },

    openEdit: function () {
        $("#editProfileForm")[0].reset();
        Utils.formError("#editProfileError", "");
        Utils.fillForm("#editProfileForm", {
            first_name: ProfilePage.user.first_name,
            last_name: ProfilePage.user.last_name,
            location: ProfilePage.user.location,
            avatar_url: ProfilePage.user.avatar_url,
            bio: ProfilePage.user.bio
        });
        Utils.showModal("#editProfileModal");
    },

    /** PUT auth/me – the backend takes the id from the token and never changes email or role. */
    save: function (profile) {
        RestClient.put("auth/me", profile, function () {
            Utils.hideModal("#editProfileModal");
            Utils.toast("Your profile was updated.", "success");
            App.refreshUser();
            ProfilePage.load();
        }, function (message) {
            Utils.formError("#editProfileError", message);   // e.g. "Passwords do not match."
        });
    }
};
