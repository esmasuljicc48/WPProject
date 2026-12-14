/*
 * Application bootstrap.
 *
 * spapp shows one view per URL hash (#view_home, #view_profile...). For every view we register
 * an onReady callback: it runs EVERY time the view is shown and loads fresh data with AJAX.
 */
const App = {
    /** Photo or initials of the logged-in user in the top bar (the token has no avatar_url). */
    refreshUser: function () {
        const user = Auth.getUser();
        if (!user) return;
        $("#navAvatar").html(Utils.avatar(user, "avatar-small"));
        RestClient.get("users/" + user.id, function (profile) {
            $("#navAvatar").html(Utils.avatar(profile, "avatar-small"));
        });
    }
};

$(document).ready(function () {
    const PUBLIC_VIEWS = ["view_login", "view_register"];   // no login needed, full-screen layout
    const ADMIN_VIEWS = ["view_admin"];                      // admins only

    // view id -> page object with an init(params) function
    const PAGES = {
        "view_login": LoginPage,
        "view_register": RegisterPage,
        "view_home": HomePage,
        "view_project_details": ProjectDetailsPage,
        "view_new_project": ProjectFormPage,
        "view_profile": ProfilePage,
        "view_favorites": FavoritesPage,
        "view_admin": AdminPage
    };

    const app = $.spapp({
        templateDir: "./views/",
        defaultView: "view_home",
        pageNotFound: "view_home"
    });

    /** Is the current user allowed to see this view? If not, send them somewhere else. */
    function canOpen(view) {
        if (PUBLIC_VIEWS.includes(view)) {
            if (Auth.isLoggedIn()) {                 // already logged in -> no login page
                window.location.hash = "#view_home";
                return false;
            }
            return true;
        }
        if (!Auth.isLoggedIn()) {
            window.location.hash = "#view_login";
            return false;
        }
        if (ADMIN_VIEWS.includes(view) && !Auth.isAdmin()) {
            Utils.toast("This page is only available to administrators.", "error");
            window.location.hash = "#view_home";
            return false;
        }
        return true;
    }

    Object.keys(PAGES).forEach(function (view) {
        app.route({
            view: view,
            onReady: function (params) {
                if (canOpen(view)) PAGES[view].init(params);
            }
        });
    });

    function currentView() {
        return (location.hash.slice(1) || "view_home").split("?")[0];
    }

    /** Layout and top bar – depend on the view and on the logged-in user. */
    let shownUserId = null;
    function updateLayout() {
        const view = currentView();
        const user = Auth.getUser();

        $("body")
            .toggleClass("auth-screen", PUBLIC_VIEWS.includes(view))
            .toggleClass("role-admin", user !== null && user.role === Constants.ADMIN_ROLE)
            .toggleClass("role-user", user !== null && user.role === Constants.USER_ROLE);

        if (user && user.id !== shownUserId) {      // after login or on the first page load
            shownUserId = user.id;
            App.refreshUser();
        }
        if (!user) shownUserId = null;

        bootstrap.Collapse.getOrCreateInstance("#mainNav", { toggle: false }).hide();
    }

    // The feed keeps its scroll position: remember it when leaving #view_home, restore it after render()
    let lastView = currentView();
    window.addEventListener("hashchange", function () {
        const view = currentView();
        if (lastView === "view_home" && view !== "view_home") {
            HomePage.scrollY = window.scrollY;
        }
        if (view !== "view_home") {
            window.scrollTo(0, 0);
        }
        lastView = view;
        updateLayout();
    });

    // Title search in the top bar: filters the projects that are already loaded (no request)
    $("#projectSearch").on("input", function () {
        if (currentView() !== "view_home") {
            window.location.hash = "#view_home";
        } else {
            HomePage.render();
        }
    });

    $("#logoutLink").on("click", function (event) {
        event.preventDefault();
        Auth.logout();
    });

    $("[data-back-to-top]").on("click", function (event) {
        event.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
    });

    updateLayout();
    app.run();
});
