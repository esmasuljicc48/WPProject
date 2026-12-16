/*
 * Home – the public feed (GET projects), the title search and the weather card (external API).
 */
const HomePage = {
    projects: [],
    savedIds: new Set(),
    scrollY: null,            // set by app.js when the user leaves the feed

    init: function () {
        Utils.bindProjectGrid("#projectGrid", HomePage.load);
        HomePage.load();
        HomePage.loadWeather();
    },

    /** Saved favorites first (for the hearts), then the feed – render() only when both have arrived. */
    load: function () {
        RestClient.get("users/" + Auth.getUser().id + "/favorites", function (favorites) {
            HomePage.savedIds = Utils.idSet(favorites);
            RestClient.get("projects", function (projects) {
                HomePage.projects = projects;
                HomePage.render();
            });
        });
    },

    /** Filters the loaded projects by title or maker – typing in the search box sends no request. */
    render: function () {
        const query = String($("#projectSearch").val() || "").trim().toLowerCase();
        const projects = HomePage.projects.filter(function (project) {
            const maker = (project.owner_first_name + " " + project.owner_last_name).toLowerCase();
            return project.title.toLowerCase().includes(query) || maker.includes(query);
        });

        Utils.renderProjectGrid("#projectGrid", projects, HomePage.savedIds);
        $("#projectCount").text(projects.length);
        $("#emptyState").toggleClass("d-none", projects.length > 0);
        $("#projectGrid").toggleClass("d-none", projects.length === 0);

        if (HomePage.scrollY !== null) {        // back from a project -> same place in the feed
            window.scrollTo(0, HomePage.scrollY);
            HomePage.scrollY = null;
        }
    },

    /** Weather for the user's location. A failure only changes this card – the feed keeps working. */
    loadWeather: function () {
        RestClient.get("users/" + Auth.getUser().id, function (user) {
            if (!user.location) {
                $("#weatherCity").html('Add your location to <a href="#view_profile">your profile</a> to see the weather for a cozy stitching day.');
                return;
            }
            const city = user.location.split(",")[0].trim();        // "Portland, OR" -> "Portland"
            RestClient.get("weather/forecast?city=" + encodeURIComponent(city) + "&days=3", function (forecast) {
                $("#weatherCity").text(forecast.city + (forecast.country ? ", " + forecast.country : ""));
                $("#weatherDays").html(forecast.days.map(Utils.weatherDay).join(""));
            }, function (message) {
                $("#weatherCity").text(message);                    // 404 unknown city, 503 service down
                $("#weatherDays").empty();
            });
        });
    }
};
