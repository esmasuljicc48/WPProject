/*
 * Register page – POST auth/register answers like login ({ user, token }), so the new user is logged in at once.
 */
const RegisterPage = {
    init: function () {
        $("#registerForm").off("submit").on("submit", function (event) {
            event.preventDefault();
            RestClient.post("auth/register", Utils.formData("#registerForm"), function (response) {
                Auth.saveToken(response.token);
                Utils.toast("Welcome to Looply, " + response.user.first_name + "!", "success");
                window.location.hash = "#view_home";
            }, function (message) {
                Utils.toast(message, "error");           // e.g. "A user with this e-mail already exists."
            });
        });
    }
};
