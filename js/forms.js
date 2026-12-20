// FORMS.JS - Contact, Sign Up and Login. Validation in the browser, saving in MySQL (PHP API).

var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Show or clear an error under a field. Returns true when there is no error.
function setError(fieldId, errorId, message) {
    var field = document.getElementById(fieldId);
    var error = document.getElementById(errorId);
    if (error) { error.textContent = message; }
    if (field && field.type !== "checkbox") {
        if (message) { field.classList.add("input-error"); }
        else { field.classList.remove("input-error"); }
    }
    return message === "";
}

function showSuccess(text) {
    var box = document.getElementById("formSuccess");
    if (box) {
        if (text) { box.textContent = text; }
        box.style.display = "block";
        box.scrollIntoView({ behavior: "smooth", block: "center" });
    }
}

// Put the server's field errors (if any) under the right inputs
function showServerErrors(data, map) {
    var shown = false;
    if (data && data.fields) {
        for (var key in map) {
            if (data.fields[key]) { setError(map[key][0], map[key][1], data.fields[key]); shown = true; }
        }
    }
    return shown;
}

function serverDown(errorId) {
    var el = document.getElementById(errorId);
    if (el) { el.textContent = "Server not reachable. Is Apache/MySQL running in XAMPP?"; }
}

// ---------- CONTACT FORM ----------
var contactForm = document.getElementById("contactForm");
if (contactForm) {
    contactForm.addEventListener("submit", function (event) {
        event.preventDefault();
        var name = document.getElementById("name").value.trim();
        var email = document.getElementById("email").value.trim();
        var subject = document.getElementById("subject").value;
        var message = document.getElementById("message").value.trim();

        var ok = true;
        ok = setError("name", "nameError", name.length < 2 ? "Please enter your full name." : "") && ok;
        ok = setError("email", "emailError", !emailPattern.test(email) ? "Please enter a valid email address." : "") && ok;
        ok = setError("subject", "subjectError", subject === "" ? "Please choose a subject." : "") && ok;
        ok = setError("message", "messageError", message.length < 10 ? "Message must be at least 10 characters." : "") && ok;
        if (!ok) { return; }

        postJSON(API_BASE + "contact.php", { name: name, email: email, subject: subject, message: message })
            .then(function (result) {
                if (result.data.ok) { showSuccess(); contactForm.reset(); }
                else {
                    showServerErrors(result.data, { name: ["name", "nameError"], email: ["email", "emailError"],
                        subject: ["subject", "subjectError"], message: ["message", "messageError"] });
                }
            }).catch(function () { serverDown("messageError"); });
    });
}

// ---------- SIGN UP FORM ----------
var signupForm = document.getElementById("signupForm");
if (signupForm) {
    signupForm.addEventListener("submit", function (event) {
        event.preventDefault();
        var name = document.getElementById("name").value.trim();
        var email = document.getElementById("email").value.trim().toLowerCase();
        var password = document.getElementById("password").value;
        var confirmPassword = document.getElementById("confirmPassword").value;
        var terms = document.getElementById("terms").checked;

        var ok = true;
        ok = setError("name", "nameError", name.length < 2 ? "Please enter your full name." : "") && ok;
        ok = setError("email", "emailError", !emailPattern.test(email) ? "Please enter a valid email address." : "") && ok;
        ok = setError("password", "passwordError", password.length < 6 ? "Password must be at least 6 characters." : "") && ok;
        ok = setError("confirmPassword", "confirmError", confirmPassword !== password ? "Passwords do not match." : "") && ok;
        ok = setError("terms", "termsError", !terms ? "You must accept the terms to continue." : "") && ok;
        if (!ok) { return; }

        postJSON(API_BASE + "auth.php?action=register", { name: name, email: email, password: password })
            .then(function (result) {
                if (result.data.ok) {
                    showSuccess();
                    signupForm.reset();
                    setTimeout(function () { window.location.href = "login.html"; }, 1500);
                } else {
                    var shown = showServerErrors(result.data, { name: ["name", "nameError"], email: ["email", "emailError"], password: ["password", "passwordError"] });
                    if (!shown) { setError("email", "emailError", result.data.error || "Something went wrong."); }
                }
            }).catch(function () { serverDown("termsError"); });
    });
}

// ---------- LOGIN FORM ----------
var loginForm = document.getElementById("loginForm");
if (loginForm) {
    loginForm.addEventListener("submit", function (event) {
        event.preventDefault();
        var email = document.getElementById("email").value.trim().toLowerCase();
        var password = document.getElementById("password").value;

        var ok = true;
        ok = setError("email", "emailError", !emailPattern.test(email) ? "Please enter a valid email address." : "") && ok;
        ok = setError("password", "passwordError", password === "" ? "Please enter your password." : "") && ok;
        if (!ok) { return; }

        postJSON(API_BASE + "auth.php?action=login", { email: email, password: password })
            .then(function (result) {
                if (result.data.ok) {
                    showSuccess();
                    setTimeout(function () { window.location.href = result.data.user && result.data.user.role === "admin" ? "admin.html" : "my-learning.html"; }, 1000);
                } else {
                    setError("password", "passwordError", result.data.error || "Login failed.");
                }
            }).catch(function () { serverDown("passwordError"); });
    });
}
