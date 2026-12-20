// ENROLL.JS - "Enroll Now" button. Enrollments are saved in MySQL for the logged-in student.
// DEMO: no real payment is taken for paid courses.
// details.js calls initEnroll(course) after it has built the page.

function initEnroll(course) {
    var enrollBtn = document.getElementById("enrollBtn");
    var cancelBtn = document.getElementById("cancelEnroll");
    if (!enrollBtn || !cancelBtn) { return; }

    var enrolled = false;
    var loggedIn = false;
    var certificates = {};
    var quizBtn = document.getElementById("quizBtn");

    function updateButton() {
        if (enrolled) {
            enrollBtn.textContent = "\u2713 Enrolled - Start Learning";
            enrollBtn.classList.add("btn-enrolled");
            cancelBtn.style.display = "block";
        } else {
            enrollBtn.textContent = course.price === 0 ? "Enroll for Free" : "Enroll Now";
            enrollBtn.classList.remove("btn-enrolled");
            cancelBtn.style.display = "none";
        }
        // Keep quiz navigation available; the server enforces login and enrollment.
        if (quizBtn) {
            quizBtn.textContent = "Take Final Quiz";
            quizBtn.href = "../quiz.html?course=" + encodeURIComponent(course.id);
            quizBtn.style.display = "flex";
            var certLink = document.getElementById("courseCertificateLink");
            if (certificates[course.id]) {
                if (!certLink) {
                    certLink = document.createElement("a");
                    certLink.id = "courseCertificateLink";
                    certLink.className = "btn btn-outline certificate-link";
                    quizBtn.insertAdjacentElement("afterend", certLink);
                }
                certLink.textContent = "View Certificate";
                certLink.href = "../certificate.html?code=" + encodeURIComponent(certificates[course.id]);
            }
        }
    }

    // Ask the server: is this student already enrolled?
    getJSON(API_BASE + "enroll.php").then(function (result) {
        if (result.status >= 400) { showToast(result.data.error || "Could not check enrollment."); return; }
        loggedIn = result.data.loggedIn === true;
        enrolled = loggedIn && (result.data.courses || []).indexOf(course.id) !== -1;
        certificates = result.data.certificates || {};
        updateButton();
    }).catch(function () { updateButton(); });

    enrollBtn.addEventListener("click", function () {
        if (enrolled) {
            window.location.href = "../learn.html?course=" + encodeURIComponent(course.id);
            return;
        }
        if (!loggedIn) {
            showToast("Please log in to enroll. Taking you to the login page...");
            setTimeout(function () { window.location.href = "../login.html"; }, 1500);
            return;
        }
        postJSON(API_BASE + "enroll.php", { course: course.id, action: "enroll" }).then(function (result) {
            if (result.data.ok) {
                enrolled = true;
                updateButton();
                if (course.price > 0) {
                    showToast("You are enrolled in " + course.title + ". (Demo mode: no real payment was taken.)");
                } else {
                    showToast("You are enrolled in " + course.title + ". Happy learning!");
                }
            } else {
                showToast(result.data.error || "Could not enroll. Please try again.");
            }
        }).catch(function () { showToast("Server not reachable. Is XAMPP running?"); });
    });

    cancelBtn.addEventListener("click", function () {
        postJSON(API_BASE + "enroll.php", { course: course.id, action: "cancel" }).then(function (result) {
            if (result.data.ok) {
                enrolled = false;
                updateButton();
                showToast("Your enrollment has been cancelled.");
            }
        }).catch(function () { showToast("Server not reachable. Is XAMPP running?"); });
    });
}
