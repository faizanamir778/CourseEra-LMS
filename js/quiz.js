// QUIZ.JS - Takes a quiz. Questions come SHUFFLED from api/quiz.php and are graded on the SERVER.
var quizRoot = document.getElementById("quizRoot");

if (quizRoot) {
    var quizSlug = new URLSearchParams(window.location.search).get("course");
    var attemptId = null;
    var quizQuestions = [];
    var submitting = false, timer = null, deadline = 0, saveQueue = Promise.resolve(), expired = false;
    function pickedAnswers() {
        var a = {};
        quizQuestions.forEach(function(q){var x=document.querySelector('input[name="q'+q.id+'"]:checked');if(x)a[q.id]=Number(x.value);});
        return a;
    }
    function saveDraft() {
        if(expired||submitting)return;
        var a=pickedAnswers();
        saveQueue=saveQueue.then(function(){return postJSON(API_BASE+"quiz.php?action=save",{attemptId:attemptId,answers:a});}).then(function(r){
            var n=document.getElementById("quizSaveStatus");if(n)n.textContent=r.data.ok?"Answers saved":"Could not save. Check connection.";
        }).catch(function(){var n=document.getElementById("quizSaveStatus");if(n)n.textContent="Offline – answers not saved";});
    }
    function tickTimer() {
        var remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));
        var n=document.getElementById("quizTimer");
        if(n){n.textContent=String(Math.floor(remaining/60)).padStart(2,"0")+":"+String(remaining%60).padStart(2,"0");n.classList.toggle("urgent",remaining<=60);}
        if(remaining===0&&!expired){expired=true;clearInterval(timer);quizRoot.querySelectorAll('input[type=radio]').forEach(function(x){x.disabled=true;});submitQuiz(true);}
    }

    function messageBox(title, html) {
        clearInterval(timer);
        quizRoot.innerHTML = '<div class="no-results" style="display:block"><h3>' + title + "</h3><p>" + html + "</p></div>";
    }

    function countAnswered() {
        var n = 0;
        for (var i = 0; i < quizQuestions.length; i++) {
            if (document.querySelector('input[name="q' + quizQuestions[i].id + '"]:checked')) { n++; }
        }
        return n;
    }

    function updateProgress() {
        var answered = countAnswered();
        var total = quizQuestions.length;
        document.getElementById("quizCount").textContent = "Answered " + answered + " of " + total;
        document.getElementById("quizBar").style.width = Math.round(answered * 100 / total) + "%";
    }

    function renderQuiz(data) {
        attemptId = data.attemptId;
        quizQuestions = data.questions;
        var html = '<div class="quiz-head"><h2>' + esc(data.course.title) + ' - Final Quiz</h2>' +
            '<p>' + data.questions.length + ' questions &#183; Pass mark: <strong>' + data.passPercent + '%</strong> &#183; ' +
            'Questions and answers are shuffled on every attempt. Time limit: 6 minutes.</p></div>' +
            '<div class="quiz-progress"><div class="quiz-progress-top"><span id="quizCount"></span><span class="quiz-clock">Time left <strong id="quizTimer" role="timer">06:00</strong></span>' +
            '<a href="course-details/' + encodeURIComponent(data.course.slug) + '.html">Back to course</a></div>' +
            '<p id="quizSaveStatus" class="quiz-save-status" aria-live="polite">Answers save as you select them.</p><div class="quiz-bar-bg"><div class="quiz-bar" id="quizBar"></div></div></div>';

        for (var i = 0; i < data.questions.length; i++) {
            var q = data.questions[i];
            html += '<div class="quiz-question" id="qbox' + q.id + '"><h3><span class="q-num">' + (i + 1) + '</span>' + esc(q.text) + '</h3>';
            for (var j = 0; j < q.options.length; j++) {
                var o = q.options[j];
                html += '<label class="quiz-option"><input type="radio" name="q' + q.id + '" value="' + o.id + '"><span>' + esc(o.text) + '</span></label>';
            }
            html += '</div>';
        }
        html += '<button type="button" class="btn btn-primary btn-block" id="quizSubmit">Submit Quiz</button>';
        quizRoot.innerHTML = html;

        quizRoot.addEventListener("change", function(){updateProgress();saveDraft();});
        document.getElementById("quizSubmit").addEventListener("click", function(){submitQuiz(false);});
        deadline=Date.now()+Math.max(0,Number.isFinite(Number(data.secondsRemaining))?Number(data.secondsRemaining):360)*1000;timer=setInterval(tickTimer,250);tickTimer();
        updateProgress();
    }

    function submitQuiz(auto) {
        if (submitting) { return; }
        var left = quizQuestions.length - countAnswered();
        if (!auto && !expired && left > 0 && !window.confirm("You have " + left + " unanswered question(s). Submit anyway?")) { return; }

        var answers = {};
        for (var i = 0; i < quizQuestions.length; i++) {
            var picked = document.querySelector('input[name="q' + quizQuestions[i].id + '"]:checked');
            if (picked) { answers[quizQuestions[i].id] = parseInt(picked.value, 10); }
        }

        submitting = true;
        var btn = document.getElementById("quizSubmit");
        btn.disabled = true;
        btn.textContent = "Checking your answers...";

        saveQueue.then(function(){return postJSON(API_BASE + "quiz.php?action=submit", { attemptId: attemptId, answers: answers });}).then(function (result) {
            submitting = false;
            if (result.data.error) { messageBox("Could not submit", esc(result.data.error)); return; }
            clearInterval(timer);renderResult(result.data);
        }).catch(function () {
            submitting = false;
            btn.disabled = false;
            btn.textContent = expired ? "Retry submission (time expired)" : "Submit Quiz";
            showToast("Server not reachable. Is XAMPP running?");
        });
    }

    function renderResult(r) {
        var passed = r.passed;
        var html = '<div class="quiz-result ' + (passed ? "passed" : "failed") + '">' +
            '<div class="result-circle"><span>' + Math.round(r.percent) + '%</span></div>' +
            '<h2>' + (passed ? "Congratulations, you passed!" : "Not passed this time") + '</h2>' +
            '<p>You scored <strong>' + r.score + ' / ' + r.total + '</strong>. The pass mark is ' + r.passPercent + '%.</p>';

        if(r.timedOut)html+='<p>Time expired. Only answers saved before the deadline were graded.</p>';
        if (r.certificate) {
            html += '<p>' + (passed ? "Your certificate is ready." : "You already earned a certificate for this course.") + '</p>' +
                '<a href="certificate.html?code=' + encodeURIComponent(r.certificate) + '" class="btn btn-primary">View Certificate</a> ';
        } else {
            html += '<p>Review the course lessons and try again. The questions will be in a new order.</p>';
        }
        html += '<a href="quiz.html?course=' + encodeURIComponent(quizSlug) + '" class="btn btn-outline">' + (passed ? "Retake Quiz" : "Try Again") + '</a> ' +
            '<a href="course-details/' + encodeURIComponent(quizSlug) + '.html" class="btn btn-outline">Back to Course</a></div>';

        html += '<h3 class="result-title">Your answers</h3><ul class="result-list">';
        for (var i = 0; i < r.results.length; i++) {
            var q = null;
            for (var k = 0; k < quizQuestions.length; k++) { if (quizQuestions[k].id === r.results[i].id) { q = quizQuestions[k]; } }
            var ok = r.results[i].correct;
            html += '<li class="' + (ok ? "ok" : "wrong") + '"><span class="mark">' + (ok ? "&#10003;" : "&#10007;") + '</span>' +
                '<span>Q' + (i + 1) + '. ' + esc(q ? q.text : "") + '</span></li>';
        }
        html += '</ul>';
        quizRoot.innerHTML = html;
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    // ---------- Start: ask the server for a fresh shuffled quiz ----------
    if (!quizSlug) {
        messageBox("No course selected", 'Open a course and click <strong>Take Final Quiz</strong>. <a href="courses.html" style="color:#2563eb;text-decoration:underline">Browse courses</a>');
    } else {
        getJSON(API_BASE + "quiz.php?course=" + encodeURIComponent(quizSlug)).then(function (result) {
            var d = result.data;
            var back = "course-details/" + encodeURIComponent(quizSlug) + ".html";
            if (result.status === 401) { messageBox("Please log in", 'You must be logged in to take a quiz. <a href="login.html" style="color:#2563eb;text-decoration:underline">Login</a> or <a href="signup.html" style="color:#2563eb;text-decoration:underline">create an account</a>.'); }
            else if (result.status === 403) { messageBox("Enroll first", 'You need to enroll in this course before taking its quiz. <a href="' + back + '" style="color:#2563eb;text-decoration:underline">Go to the course</a>.'); }
            else if (result.status >= 500) { messageBox("Quiz could not load", esc(d.error || "Server error.") + ' <a href="setup-check.php">Check database setup</a>.'); }
            else if (!d.questions) { messageBox("Quiz not available", esc(d.error || "Please try again later.")); }
            else { renderQuiz(d); }
        }).catch(function () { quizRoot.innerHTML = dbErrorHTML(); });
    }
}
