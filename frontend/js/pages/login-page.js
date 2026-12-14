/*
 * Login page – POST auth/login, keep the token, open the feed.
 */
const LoginPage = {
    init: function () {
        $("#loginForm").off("submit").on("submit", function (event) {
            event.preventDefault();                       // no page reload – otherwise the password lands in the URL
            RestClient.post("auth/login", Utils.formData("#loginForm"), function (response) {
                Auth.saveToken(response.token);
                Utils.toast("Welcome back, " + response.user.first_name + "!", "success");
                window.location.hash = "#view_home";
            }, function (message) {
                Utils.toast(message, "error");           // "Invalid email or password."
            });
        });
    }
};
