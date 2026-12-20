// HOME.JS - Fills the Featured and Recommended sections of the homepage from MySQL
var homeGrids = document.querySelectorAll("[data-ids]");

for (var g = 0; g < homeGrids.length; g++) {
    (function (box) {
        getJSON(API_BASE + "courses.php?ids=" + encodeURIComponent(box.getAttribute("data-ids")))
            .then(function (result) {
                var html = "";
                var list = result.data.courses || [];
                for (var i = 0; i < list.length; i++) { html += courseCardHTML(list[i]); }
                box.innerHTML = html;
            })
            .catch(function () { box.innerHTML = dbErrorHTML(); });
    })(homeGrids[g]);
}
