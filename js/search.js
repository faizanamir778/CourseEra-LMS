// SEARCH.JS - Search + filters for courses.html and the category pages.
// The filtering is done by MySQL (api/courses.php), not by JavaScript.
var grid = document.getElementById("courseGrid");

if (grid) {
    var searchInput    = document.getElementById("searchInput");
    var levelFilter    = document.getElementById("levelFilter");
    var priceFilter    = document.getElementById("priceFilter");
    var categoryFilter = document.getElementById("categoryFilter");   // only on courses.html
    var resultsCount   = document.getElementById("resultsCount");
    var noResults      = document.getElementById("noResults");
    var clearButton    = document.getElementById("clearFilters");
    var fixedCategory  = grid.getAttribute("data-category");          // only on category pages
    var searchTimer;
    var lastRequest = 0;

    // Ask the database for the matching courses and show them
    function showCourses() {
        var params = new URLSearchParams();
        if (searchInput && searchInput.value.trim() !== "") { params.set("q", searchInput.value.trim()); }
        if (levelFilter) { params.set("level", levelFilter.value); }
        if (priceFilter) { params.set("price", priceFilter.value); }
        if (fixedCategory) { params.set("category", fixedCategory); }
        else if (categoryFilter) { params.set("category", categoryFilter.value); }

        document.querySelectorAll("[data-quick]").forEach(function (button) {
            var v = button.dataset.quick;
            var selected = v === "all" ? (!searchInput || !searchInput.value) && (!priceFilter || priceFilter.value === "all") && (!levelFilter || levelFilter.value === "all") && (!categoryFilter || categoryFilter.value === "all") : v === "Beginner" ? levelFilter && levelFilter.value === v : priceFilter && priceFilter.value === v;
            button.setAttribute("aria-pressed", String(Boolean(selected)));
        });
        var myRequest = ++lastRequest;      // ignore old answers that arrive late
        getJSON(API_BASE + "courses.php?" + params.toString()).then(function (result) {
            if (myRequest !== lastRequest) { return; }
            if (!result.data.courses) { throw new Error("bad answer"); }
            var list = result.data.courses;
            var html = "";
            for (var i = 0; i < list.length; i++) { html += courseCardHTML(list[i]); }
            grid.innerHTML = html;
            if (resultsCount) { resultsCount.textContent = "Showing " + list.length + (list.length === 1 ? " course" : " courses"); }
            if (noResults) { noResults.style.display = (list.length === 0) ? "block" : "none"; }
        }).catch(function () {
            grid.innerHTML = dbErrorHTML();
            if (resultsCount) { resultsCount.textContent = ""; }
        });
    }

    // Search while typing (wait 250ms after the last key so we do not spam the server)
    if (searchInput) {
        searchInput.addEventListener("input", function () {
            clearTimeout(searchTimer);
            searchTimer = setTimeout(showCourses, 250);
        });
    }
    if (levelFilter)    { levelFilter.addEventListener("change", showCourses); }
    if (priceFilter)    { priceFilter.addEventListener("change", showCourses); }
    if (categoryFilter) { categoryFilter.addEventListener("change", showCourses); }

    if (clearButton) {
        clearButton.addEventListener("click", function () {
            if (searchInput)    { searchInput.value = ""; }
            if (levelFilter)    { levelFilter.value = "all"; }
            if (priceFilter)    { priceFilter.value = "all"; }
            if (categoryFilter) { categoryFilter.value = "all"; }
            showCourses();
        });
    }

    // Homepage search sends ?q=word
    var urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("q") && searchInput) { searchInput.value = urlParams.get("q"); }
    if (urlParams.get("category") && categoryFilter) { categoryFilter.value = urlParams.get("category"); }

    if (priceFilter && ["free", "paid"].includes(urlParams.get("price"))) priceFilter.value = urlParams.get("price");
    if (levelFilter && ["Beginner", "Intermediate", "Advanced"].includes(urlParams.get("level"))) levelFilter.value = urlParams.get("level");
    document.querySelectorAll("[data-quick]").forEach(function (button) {
        button.addEventListener("click", function () {
            var value = button.dataset.quick;
            if (searchInput) searchInput.value = "";
            if (categoryFilter) categoryFilter.value = "all";
            if (priceFilter) priceFilter.value = ["free", "paid"].includes(value) ? value : "all";
            if (levelFilter) levelFilter.value = value === "Beginner" ? value : "all";
            showCourses();
        });
    });
    showCourses();
}
