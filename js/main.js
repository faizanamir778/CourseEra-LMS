// MAIN.JS - Code used on every page (helpers + menu + login state)

// ---------- 1. Where is the PHP API folder? ----------
// Pages inside course-details/ must go one folder up.
var inDetails = window.location.pathname.indexOf("/course-details/") !== -1;
var API_BASE = inDetails ? "../api/" : "api/";

// ---------- 2. Helpers used by the other JS files ----------
// Make text safe before putting it inside HTML (prevents XSS)
function esc(text) {
    return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;")
        .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// Ask the PHP API for data (GET)
function getJSON(url) {
    return fetch(url, { credentials: "same-origin" }).then(function (res) {
        return res.json().then(function (data) { return { status: res.status, data: data }; });
    });
}

// Send data to the PHP API (POST, as JSON)
function postJSON(url, body) {
    return fetch(url, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body || {})
    }).then(function (res) {
        return res.json().then(function (data) { return { status: res.status, data: data }; });
    });
}

// Message shown when PHP/MySQL is not running
function dbErrorHTML() {
    return '<div class="no-results" style="display:block"><h3>Could not load data</h3>' +
           '<p>Make sure Apache and MySQL are running in XAMPP and that you opened the site at ' +
           '<strong>http://localhost/CourseEra/</strong>. Check <a href="' + (inDetails ? "../" : "") +
           'setup-check.php" style="color:#2563eb;text-decoration:underline">setup-check.php</a>.</p></div>';
}

// Small message at the bottom of the screen
var toastTimer;
function showToast(message) {
    var toast = document.getElementById("toast");
    if (!toast) {
        toast = document.createElement("div");
        toast.id = "toast";
        toast.className = "toast";
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 4000);
}

// Display-only student promotion. Existing database prices and enrollment stay unchanged.
function studentPrice(price) { return "$" + (Number(price) * 0.5).toFixed(2); }
function discountPriceHTML(price) {
    if (Number(price) === 0) return '<span class="price free">Free</span>';
    return '<span class="course-sale"><span class="price">' + studentPrice(price) + '</span><del>$' + esc(price) + '</del><span class="discount-pill">50% OFF</span></span>';
}

// HTML of ONE course card (used on home, courses, category and related sections)
function courseCardHTML(course) {
    var link = (inDetails ? "" : "course-details/") + encodeURIComponent(course.id) + ".html";
    var card = "";
    card += '<article class="course-card">';
    card += '<div class="course-image"><img src="' + esc(course.image) + '" alt="' + esc(course.title) + '" loading="lazy">';
    card += '<span class="badge badge-' + esc(course.level.toLowerCase()) + '">' + esc(course.level) + '</span></div>';
    card += '<div class="course-body">';
    card += '<p class="course-category">' + esc(course.categoryName) + '</p>';
    card += '<h3>' + esc(course.title) + '</h3>';
    card += '<p class="course-desc">' + esc(course.desc) + '</p>';
    card += '<p class="course-instructor">By ' + esc(course.instructor) + '</p>';
    card += '<div class="course-meta"><span>&#9733; ' + course.rating + '</span><span>&#9201; ' + course.hours + ' hours</span></div>';
    card += '<div class="course-footer">' + discountPriceHTML(course.price);
    card += '<a href="' + link + '" class="btn btn-primary btn-small">View Course</a></div>';
    card += '</div></article>';
    return card;
}

// ---------- 3. Mobile menu button ----------
var menuToggle = document.getElementById("menuToggle");
var navMenu = document.getElementById("navMenu");
if (menuToggle && navMenu) {
    menuToggle.addEventListener("click", function () { navMenu.classList.toggle("open"); });
}

// ---------- 4. Scroll-to-top button ----------
var topButton = document.getElementById("scrollTop");
if (topButton) {
    window.addEventListener("scroll", function () {
        if (window.scrollY > 400) { topButton.classList.add("show"); }
        else { topButton.classList.remove("show"); }
    });
    topButton.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
    });
}

// ---------- 5. Logged-in user: show "Hi, Name" and a Logout button ----------
if (navMenu) {
    getJSON(API_BASE + "auth.php?action=me").then(function (result) {
        var user = result.data.user;
        if (!user) { return; }
        var loginBtn = navMenu.querySelector(".btn-outline");
        var signupBtn = navMenu.querySelector(".btn-primary");
        if (!loginBtn || !signupBtn) { return; }
        signupBtn.textContent = "Hi, " + user.name.split(" ")[0];
        signupBtn.href = (inDetails ? "../" : "") + "profile.html";
        signupBtn.title = "My profile";
        if(user.role === "admin"){var admin=document.createElement("a");admin.href=(inDetails?"../":"")+"admin.html";admin.className="nav-link admin-nav";admin.textContent="Admin";navMenu.insertBefore(admin,loginBtn);}
        loginBtn.textContent = "Logout";
        loginBtn.removeAttribute("href");
        loginBtn.style.cursor = "pointer";
        loginBtn.addEventListener("click", function () {
            postJSON(API_BASE + "auth.php?action=logout").then(function () { window.location.reload(); });
        });
    }).catch(function () { /* API not running: keep Login / Sign Up buttons */ });
}
