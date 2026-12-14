/*
 * Saved favorites – GET users/{me}/favorites. Removing a heart loads the list again.
 */
const FavoritesPage = {
    init: function () {
        Utils.bindProjectGrid("#favoritesProjectGrid", FavoritesPage.load);
        FavoritesPage.load();
    },

    load: function () {
        RestClient.get("users/" + Auth.getUser().id + "/favorites", function (favorites) {
            Utils.renderProjectGrid("#favoritesProjectGrid", favorites, Utils.idSet(favorites));
            $("#favoritesEmpty").toggleClass("d-none", favorites.length > 0);
        });
    }
};
