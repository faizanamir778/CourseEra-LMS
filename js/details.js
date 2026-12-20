// DETAILS.JS - Builds a whole course detail page from MySQL (api/course.php)
// The page only contains <main id="courseRoot">; everything inside is created here.

var courseRoot = document.getElementById("courseRoot");

if (courseRoot) {
    var courseSlug = document.body.getAttribute("data-course");

    function listItems(items) {
        var html = "";
        for (var i = 0; i < items.length; i++) { html += "<li>" + esc(items[i]) + "</li>"; }
        return html;
    }

    function starText(n) {
        var s = "";
        for (var i = 1; i <= 5; i++) { s += (i <= Math.round(n)) ? "&#9733;" : "&#9734;"; }
        return s;
    }

    function buildPage(c, related) {
        var free = c.price === 0;
        var priceHTML = free ? '<p class="enroll-price free">Free</p>' : '<div class="enroll-price course-sale"><span class="price">' + studentPrice(c.price) + '</span><del>$' + esc(c.price) + '</del><span class="discount-pill">50% OFF</span></div><p class="discount-note">Student offer · demo pricing only</p>';
        var initials = c.instructor.replace("Dr. ", "").replace("Prof. ", "").split(" ");
        initials = (initials[0][0] + initials[initials.length - 1][0]).toUpperCase();
        var totalLessons = 0;

        var modulesHTML = "";
        for (var m = 0; m < c.modules.length; m++) {
            var mod = c.modules[m];
            totalLessons += mod.lessons.length;
            modulesHTML += '<details class="module"' + (m === 0 ? " open" : "") + '>' +
                '<summary><span class="module-title">Module ' + (m + 1) + ": " + esc(mod.title) + '</span>' +
                '<span class="module-info">' + mod.lessons.length + ' lessons &#183; ' + mod.hours + ' hours</span></summary>' +
                '<ul class="lesson-list">' + CourseEraLessons.markup(c, mod, m) + "</ul></details>";
        }

        var benefits = free
            ? [["&#127873;", "Completely Free", "Full course access with no hidden costs and no credit card."],
               ["&#128588;", "Clear Explanations", "Every idea is explained in plain English with examples."],
               ["&#127891;", "Certificate", "Earn a certificate of completion to show your progress."],
               ["&#128640;", "Great First Step", "A solid base for more advanced courses."]]
            : [["&#128736;", "Hands-On Projects", "Build real work you can show to employers."],
               ["&#127891;", "Certificate", "Earn a certificate of completion to add to your CV."],
               ["&#8734;", "Lifetime Access", "Learn at your own pace and return to any lesson later."],
               ["&#128172;", "Instructor Support", "Ask questions and get clear answers from your instructor."]];
        var benefitHTML = "";
        for (var b = 0; b < benefits.length; b++) {
            benefitHTML += '<div class="benefit-card"><span class="benefit-icon">' + benefits[b][0] + "</span><h3>" +
                benefits[b][1] + "</h3><p>" + benefits[b][2] + "</p></div>";
        }

        var reviewHTML = "";
        for (var r = 0; r < c.reviews.length; r++) {
            var rv = c.reviews[r];
            reviewHTML += '<div class="review-card"><p class="stars">' + starText(rv.rating) + '</p><p>"' + esc(rv.comment) +
                '"</p><h4>' + esc(rv.name) + "</h4><span>Completed the course</span></div>";
        }

        var relatedHTML = "";
        for (var x = 0; x < related.length; x++) { relatedHTML += courseCardHTML(related[x]); }

        var facts = '<span class="fact">' + esc(c.level) + '</span><span class="fact">&#9201; ' + c.hours + ' hours</span>' +
                    '<span class="fact">English</span><span class="fact">' + (free ? "100% Free" : "Certificate included") + "</span>";

        return '' +
        '<section class="course-hero"><div class="container course-hero-inner"><div>' +
            '<p class="breadcrumb"><a href="../index.html">Home</a> &#8250; <a href="../courses.html">Courses</a> &#8250; ' +
            '<a href="../' + esc(c.category) + '.html">' + esc(c.categoryName) + '</a> &#8250; ' + esc(c.title) + '</p>' +
            '<span class="hero-category">' + esc(c.categoryName) + '</span>' +
            '<h1>' + esc(c.title) + '</h1>' +
            '<p class="course-hero-desc">' + esc(c.desc) + ' Learn step by step with practical lessons, projects, and a certificate when you finish.</p>' +
            '<div class="rating-line"><span class="rating-stars">&#9733; ' + c.rating + '</span><span>(' + c.reviewCount.toLocaleString() +
            ' reviews)</span><span>' + c.students.toLocaleString() + ' students enrolled</span></div>' +
            '<div class="course-facts">' + facts + '</div>' +
            '<p class="hero-instructor">Created by <strong>' + esc(c.instructor) + '</strong></p>' +
        '</div><aside class="enroll-card"><img src="' + esc(c.image.replace("w=600", "w=800")) + '" alt="' + esc(c.title) + ' banner">' +
            '<div class="enroll-body">' + priceHTML +
            '<button type="button" class="btn btn-primary" id="enrollBtn">' + (free ? "Enroll for Free" : "Enroll Now") + '</button>' +
            '<button type="button" class="cancel-link" id="cancelEnroll">Cancel enrollment</button>' +
            '<a href="../quiz.html?course=' + encodeURIComponent(c.id) + '" class="btn btn-outline quiz-btn" id="quizBtn">Take Final Quiz</a>' +
            '<p class="quiz-note">Pass the final quiz with 75% to earn your certificate.</p>' +
            '<ul class="enroll-list"><li>' + c.hours + ' hours of lessons</li><li>Full lifetime access</li><li>Downloadable resources</li><li>Certificate of completion</li></ul>' +
        '</div></aside></div></section>' +

        '<section class="section"><div class="container"><h2 class="detail-title">What You Will Learn</h2><div class="learn-box">' +
            '<ul class="learn-list">' + listItems(c.learn) + '</ul>' +
            '<h3 class="req-title">Requirements</h3><ul class="req-list">' + listItems(c.requirements) + '</ul></div></div></section>' +

        '<section class="section section-light" id="syllabus"><div class="container"><h2 class="detail-title">Course Syllabus</h2>' +
            '<p class="syllabus-summary">' + c.modules.length + ' modules &#183; ' + totalLessons + ' lessons &#183; ' + c.hours +
            ' hours in total. Click a module to open it.</p><div class="notes-detail-link"><a class="btn btn-outline" href="../notes.html?course=' + encodeURIComponent(c.id) + '">Read illustrated PDF notes &rarr;</a></div>' + modulesHTML + '</div></section>' +

        '<section class="section"><div class="container"><h2 class="detail-title">Course Benefits</h2><div class="benefit-grid">' + benefitHTML + '</div></div></section>' +

        '<section class="section section-light"><div class="container"><h2 class="detail-title">Your Instructor</h2><div class="instructor-box">' +
            '<div class="instructor-avatar">' + esc(initials) + '</div><div><h3>' + esc(c.instructor) + '</h3>' +
            '<p class="instructor-role">' + esc(c.instructorRole) + '</p><p>' + esc(c.instructorBio) + '</p>' +
            '<div class="instructor-stats"><span>&#9733; ' + c.rating + ' instructor rating</span><span>' + c.students.toLocaleString() + ' learners</span></div>' +
        '</div></div></div></section>' +

        '<section class="section"><div class="container"><h2 class="detail-title">Course Reviews</h2>' +
            '<div class="review-summary"><span class="rating-big">' + c.rating + '</span><div><span class="rating-stars">' + starText(c.rating) +
            '</span><p>Course rating from ' + c.reviewCount.toLocaleString() + ' reviews</p></div></div>' +
            '<p class="lms-muted">Sample reviews from the demo catalog</p><div class="review-grid">' + reviewHTML + '</div><div id="studentReviews"></div></div></section>' +

        '<section class="section section-light"><div class="container"><h2 class="detail-title">Related Courses</h2>' +
            '<div class="course-grid">' + relatedHTML + '</div></div></section>';
    }

    getJSON(API_BASE + "course.php?id=" + encodeURIComponent(courseSlug)).then(function (result) {
        if (result.status === 404 || !result.data.course) {
            courseRoot.innerHTML = '<div class="container section"><div class="no-results" style="display:block"><h3>Course not found</h3>' +
                '<p><a href="../courses.html" style="color:#2563eb;text-decoration:underline">Browse all courses</a></p></div></div>';
            return;
        }
        var course = result.data.course;
        document.title = course.title + " | CourseEra";
        courseRoot.innerHTML = buildPage(course, result.data.related);
        CourseEraLessons.bind(course, courseRoot);
        initEnroll(course);          // from enroll.js
        if(window.CourseEraReviews)window.CourseEraReviews.mount(course, courseRoot);
    }).catch(function () {
        courseRoot.innerHTML = '<div class="container section">' + dbErrorHTML() + "</div>";
    });
}
