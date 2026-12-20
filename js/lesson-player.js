// Lesson videos are independent of enrollment, quiz, and database code.
(function () {
    "use strict";
    var catalog = window.CourseEraVideoCatalog || {};
    function key(course, module, lesson) { return JSON.stringify([course, module, lesson]); }
    function el(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text) n.textContent = text;
        return n;
    }
    function link(url, text) {
        var a = el("a", "lesson-source", text);
        a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
        return a;
    }
    function closePlayers(except) {
        document.querySelectorAll(".lesson-watch[aria-expanded=true]").forEach(function (b) {
            if (b !== except) {
                b.setAttribute("aria-expanded", "false");
                var p = document.getElementById(b.getAttribute("aria-controls"));
                if (p) { p.replaceChildren(); p.hidden = true; }
            }
        });
    }
    window.CourseEraLessons = {
        markup: function(course, mod, mi) {
            return mod.lessons.map(function (lesson, li) {
                var id = "lesson-player-" + mi + "-" + li;
                var entry = catalog[key(course.id, mod.title, lesson)];
                var mode = entry && entry.local ? "Offline MP4" : entry && entry.videoId ? "YouTube" : "Find video";
                return '<li class="video-lesson"><button type="button" class="lesson-watch" data-module="' + mi + '" data-lesson="' + li +
                    '" aria-expanded="false" aria-controls="' + id + '"><span class="lesson-play-icon" aria-hidden="true">▶</span><span class="lesson-name">' +
                    esc(lesson) + '</span><span class="lesson-mode">' + mode +
                    '</span></button><div class="lesson-player" id="' + id + '" hidden></div></li>';
            }).join("");
        },
        bind: function(course, root) {
            root.addEventListener("click", function (event) {
                var b = event.target.closest(".lesson-watch");
                if (!b || !root.contains(b)) return;
                var p = document.getElementById(b.getAttribute("aria-controls"));
                if (!p) return;
                if (b.getAttribute("aria-expanded") === "true") {
                    b.setAttribute("aria-expanded", "false"); p.replaceChildren(); p.hidden = true; return;
                }
                var mod = course.modules[Number(b.dataset.module)];
                var lesson = mod && mod.lessons[Number(b.dataset.lesson)];
                if (!lesson) return;
                var entry = catalog[key(course.id, mod.title, lesson)] || {};
                closePlayers(b);
                p.replaceChildren(); p.hidden = false; b.setAttribute("aria-expanded", "true");
                var search = "https://www.youtube.com/results?search_query=" + encodeURIComponent(course.title + " " + lesson + " English tutorial");
                if (entry.local && /^videos\/html-css\/lesson-\d{2}\.mp4$/.test(entry.local)) {
                    var video = el("video", "lesson-media");
                    video.controls = true; video.preload = "none"; video.playsInline = true;
                    video.src = "../" + entry.local;
                    video.setAttribute("aria-label", lesson + " offline video");
                    video.addEventListener("error", function () { p.append(el("p", "lesson-note", "Local video could not load. Check that the videos folder was extracted.")); });
                    p.append(video, el("p", "lesson-note", "Original English narrated mini-lesson · works offline on your local server."));
                } else if (/^[A-Za-z0-9_-]{11}$/.test(entry.videoId || "")) {
                    var frame = el("iframe", "lesson-media");
                    var start = Number.isInteger(entry.start) && entry.start > 0 ? "&start=" + entry.start : "";
                    frame.src = "https://www.youtube-nocookie.com/embed/" + entry.videoId + "?rel=0" + start;
                    frame.title = entry.title || lesson;
                    frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
                    frame.allowFullscreen = true; frame.referrerPolicy = "strict-origin-when-cross-origin";
                    var watch = "https://www.youtube.com/watch?v=" + entry.videoId + (start ? "&t=" + entry.start + "s" : "");
                    p.append(frame, el("p","lesson-note", (entry.scope === "course" ? "Related resource (may cover more than this lesson). " : "") + (entry.title || "YouTube tutorial") + (entry.channel ? " · " + entry.channel : "")),link(watch,"Open on YouTube"),link(search,"Find more about this lesson"));
                } else {
                    p.append(el("p","lesson-note","No verified video match is available for this lesson yet."),link(search,"Search YouTube for this lesson"));
                }
            });
            root.addEventListener("toggle", function(e) {
                if (e.target.matches && e.target.matches(".module") && !e.target.open) {
                    e.target.querySelectorAll(".lesson-watch[aria-expanded=true]").forEach(function(b) {
                        b.setAttribute("aria-expanded","false");
                        var p = document.getElementById(b.getAttribute("aria-controls"));
                        if(p) {p.replaceChildren();p.hidden=true;}
                    });
                }
            }, true);
        }
    };
})();
