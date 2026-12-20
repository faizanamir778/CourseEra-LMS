# CourseEra — Learning Management System

**Live demo:** https://courseera-lms.free.nf  
**Stack:** HTML5, CSS3, JavaScript · PHP 8 · MySQL (XAMPP)

A Coursera-inspired LMS built as an individual academic project (Web Technologies) by **Faizan Aamir**, BS Computer Science, The University of Faisalabad.

- 33 courses in 11 categories · 132 modules · 396 lessons · 330 quiz questions
- Student & admin dashboards, enrollment, progress tracking, timed quizzes
- AI Tutor, QR-verifiable certificates, course reviews, light/dark mode
- 33 illustrated PDF study-note sets with a scrolling reader

> Academic demo project. Not affiliated with Coursera.

---

# CourseEra - A Coursera-Inspired Learning Platform
**HTML5 + CSS3 + JavaScript (frontend) | PHP 8 + MySQL (backend, runs on XAMPP)**

All course data (categories, 33 courses, instructors, syllabus, lessons, reviews), user accounts,
enrollments and contact messages live in a **MySQL database**. The pages load them through a small PHP JSON API.

## Visual Pro and study notes update

- Redesigned the homepage with an original split hero, light editorial gradients, a student photograph, linked floating lesson/notes cards, subtle reduced-motion-aware animations, and a PDF notes showcase. The 33 courses, 396 lessons and 33 notes counts reflect the shipped catalog. Existing course and LMS functionality is retained.
- All 33 courses have original English syllabus-aligned PDF revision notes: 4 module pages per course (132 pages total), covering all 396 lesson titles, with concise summaries, illustrated concept maps and self-check prompts. These are not full lecture transcripts or textbooks. The diagrams are original schematic illustrations, not screenshots of external videos.
- Open Study Notes on the homepage, use the link in a course syllabus, or open Course Notes in the dedicated learning workspace. The built-in reader supports continuous scrolling, module navigation, zoom, selectable text view and opening or downloading the actual PDF. Notes are public static resources and work offline once the XAMPP server is running; no database changes or external PDF library are required for them.
- If you already installed the LMS version and imported lms-update.sql, back up your project and replace files while preserving any customized database configuration. Do not import SQL again for Visual Pro. If updating from Premium or an earlier version, follow the LMS migration below first.
- Notes are aligned to the included seed syllabus; if you change modules or lessons in MySQL you must update the corresponding PDFs and js/notes-catalog.js.

## LMS update — IMPORTANT for your existing XAMPP installation

1. Back up your existing `C:\xampp\htdocs\CourseEra` folder and export the existing `courseera` database from phpMyAdmin.
2. Extract this ZIP, replace the CourseEra project files, and preserve your existing `config/database.php` if you changed its port, credentials, or host.
3. Start Apache and MySQL. Select the existing `courseera` database in phpMyAdmin, open Import, select **lms-update.sql**, then Go. This creates six new tables without dropping data. Do NOT re-import database.sql, quiz-update.sql, or quiz-repair-safe.sql for this update.
4. Check http://localhost/CourseEra/setup-check.php and refresh the website using Ctrl+F5.
5. Log in as a student; enroll, use My Learning > Start/Continue learning, mark lessons complete, update your profile, and write reviews from course details. Completion is self-reported via Mark complete, not proof of watching the full video.
6. Admin: if your original seeded admin account exists, sign in with admin@courseera.test / Demo@123. You must change the demo password in **My Profile** first (10+ characters; choose a unique password), then go to Admin or http://localhost/CourseEra/admin.html. If there is no admin account, create your own account and use phpMyAdmin to change only that account's role to admin. Do not share admin credentials. The student directory shows account names/emails, registration, successful sign-in timestamps/counts recorded after migration, current enrollments, marked lesson completion, quiz scores and certificates, and ratings. Passwords remain one-way hashes, are never displayed, and are not recoverable.
7. Quiz timer: each new attempt lasts 360 seconds server-side. Choices save to the database as selected. At timeout, the browser submits automatically; the server grades only the snapshot saved before the deadline, even if submission arrives later. Reloading starts a new attempt; abandoned attempts are not counted as completed. Internet is not necessary for local XAMPP requests.
8. Optional lesson AI: install Ollama (https://ollama.com/download), run `ollama pull qwen2.5:1.5b`, ensure Ollama is running and PHP cURL is enabled. Open the enrolled learning workspace and ask the Lesson AI Tutor. It sends the question and public lesson title to the local model only on the same computer. Without AI the glossary answers recognized terms. The actual video transcripts are not available to the tutor.
9. Certificates: public verification remains based on the unique certificate ID in MySQL; QR is generated locally, encodes the actual page verification URL, and is printable. A localhost QR only works on the computer running XAMPP unless a reachable network host address is used to open the certificate. No external QR service is used. Certificate is for the demonstration platform, not an accredited qualification.
10. The moon/sun control in the navbar persists light/dark theme locally. The FAQ is expandable on the homepage.

Fresh installation only: the updated database.sql creates all tables, including the LMS tables. Do not use it on your working database because it drops/recreates original tables.

## Premium UI and free Course Guide update

- New full-width homepage photograph, dark overlay for readable text, redesigned category cards, catalog header and quick filters.
- Removed the Top Universities & Partners section.
- The student banner applies a 50% display discount to paid courses. Original MySQL prices and enrollment are unchanged; free courses remain free. No actual payments are collected.
- The floating Course Guide works immediately without accounts, API fees or external AI; it matches questions to the live catalog by subject, learning level, price, and budget. It can answer common quiz and certificate questions. The included catalog fallback works even if MySQL is temporarily unavailable. Type "reset" to clear preferences.
- Optional local generative AI: install Ollama for Windows from https://ollama.com/download and run `ollama pull qwen2.5:1.5b` in Command Prompt. Make sure Ollama is running and PHP cURL is enabled. Open the CourseEra Guide and check "Optional local AI (Ollama)" before asking a question. The small model requires approximately 1 GB of initial download plus local RAM; it may be slow on older computers. The guide sends the question and public course catalog only to Ollama on the same machine (127.0.0.1 port 11434); no API key or cloud service is needed. If the model is unavailable the catalog assistant remains usable. Model answers may be imperfect; use the linked course details as the source of truth. The optional local model was not installed or executed in the build environment.
- Hero asset: `images/hero/learning-commons.webp`, original AI-generated photograph of students collaborating in a modern university learning commons with dark negative space for text.

**Existing users:** Back up your old project and keep your working database configuration. Extract this update over the project folder and import only lms-update.sql.

## Video update — existing working installation

If you are already using CourseEra with XAMPP and the database is working, **back up the old folder and replace the project files only**. Keep your existing database and working `config/database.php` if you customized credentials or port. **Do not import database.sql, quiz-update.sql or quiz-repair-safe.sql just for this video update.** For this combined LMS version import lms-update.sql once.

Open a course, expand a syllabus module, and click a lesson. The HTML & CSS Complete Bootcamp has 12 original English narrated mini-lesson MP4s (about 30–44 seconds each), stored in `videos/html-css/`. They are short revision/demo resources, not full-length lectures. No unauthorized third-party downloads were used. XAMPP must still be running locally to serve the course data. The other 32 courses have 384 YouTube video assignments (363 lesson-focused and 21 broader related resources). Sources were checked against indexed search results; the actual video playback, embedding permission, spoken language, and availability in your location were not independently tested. The player loads only when clicked and includes a source link and a topic search link. Online videos require an internet connection. See `VIDEO-SOURCES.csv` for all 396 assignments.

## Fresh installation on XAMPP (Windows)
1. Install XAMPP (PHP 7.4 or newer; PHP 8 recommended).
2. Open the **XAMPP Control Panel** and **Start** both **Apache** and **MySQL**.
3. Unzip this project and copy the folder **CourseEra** into `C:\xampp\htdocs\`
   (final path: `C:\xampp\htdocs\CourseEra\index.html`).
4. Open **http://localhost/phpmyadmin** > **Import** tab > **Choose File** > select `database.sql` > **Go**.
   This creates the database `courseera` with all tables and data (including the quizzes).
   *Already imported an older version and want to keep your users?* Select the `courseera` database and import
   `lms-update.sql` instead. The existing quiz and certificate tables must already be installed; use quiz-repair-safe.sql only after backing up and only if a repair is needed.
5. Open **http://localhost/CourseEra/setup-check.php**. Every row should say OK.
6. Open the website: **http://localhost/CourseEra/**

> Do NOT open the pages by double-clicking the files or with Live Server. They must be opened through
> `http://localhost/...` so that PHP and MySQL can run.

**If your MySQL has a password** (XAMPP default is none), edit `config/database.php` (`DB_USER`, `DB_PASS`).

## Demo accounts (password for both: `Demo@123`)
- Student: `demo@courseera.test`
- Admin row: `admin@courseera.test` (administrator; change demo password before viewing student records)
You can also create your own account on the Sign Up page.

## Project structure
```
CourseEra/
  index.html, courses.html, about.html, contact.html, login.html, signup.html
  11 category pages (web-development.html, programming.html, ...)
  course-details/   33 course pages (thin pages; content is loaded from MySQL)
  api/              courses.php, course.php, auth.php, enroll.php, contact.php, quiz.php, certificate.php, mylearning.php
  config/           database.php (connection + helpers)
  css/              style, home, courses, categories, details, auth, responsive
  js/               main (helpers), search, home, details, enroll, forms, quiz, certificate, mylearning
  images/           empty folders for your own images
  quiz.html, certificate.html, my-learning.html
  database.sql      database structure + all sample data (+ quizzes)
  quiz-update.sql   only the quiz/certificate tables (for an existing install)
  setup-check.php   tests PHP / MySQL / database
```

## Database tables
`categories`, `instructors`, `courses`, `course_learn_points`, `course_requirements`, `modules`, `lessons`,
`reviews`, `users`, `enrollments`, `contact_messages`, `quiz_questions`, `quiz_options`, `quiz_attempts`, `certificates` (with primary keys, foreign keys, indexes, UNIQUE rules).

## Quiz and certificate system
- **Every course has its own quiz** (10 questions each, 330 in total) stored in MySQL (`quiz_questions`, `quiz_options`).
- **Shuffled every attempt:** the question order AND the answer order are randomized on the server each time you start a quiz.
- **Pass mark 75%.** With 10 questions you need at least 8 correct (80%) because 7/10 = 70% is below 75%.
- **Graded on the server:** the browser never receives the correct answers, so students cannot cheat by reading the page source.
  Each attempt is saved in `quiz_attempts` and can be submitted only once.
- **Certificate** is created automatically when the student passes: unique ID like `CE-1A2B3C4D5E`, saved in `certificates`.
- **Public verification page:** `certificate.html` (enter the ID, or open `certificate.html?code=CE-...`). Print / Save as PDF button included.
- **My Learning page** (`my-learning.html`): enrolled courses, best score, Take Quiz and Certificate buttons.
- Flow: Log in > Enroll in a course > click **Take Final Quiz** on the course page > score 75%+ > certificate.
- Unlimited retakes are allowed. To make a quiz longer/harder, add rows in `quiz_questions` and `quiz_options`
  (mark the right option with `is_correct = 1`) and change `QUIZ_SIZE` in `api/quiz.php`.

## What works
- Search (title, topic, instructor, category) and filters (category, level, price) - done by MySQL queries
- 33 course detail pages, built from the database (syllabus, instructor, reviews, related courses)
- Sign Up / Login / Logout with PHP sessions and hashed passwords (`password_hash`)
- Enroll Now / Cancel enrollment saved per student in the `enrollments` table (login required)
- Contact form validated in the browser AND on the server, saved in `contact_messages`
- Responsive layout for desktop, tablet and mobile

## Security used
PDO prepared statements (no SQL injection), password hashing, session ID regeneration on login,
HttpOnly + SameSite session cookie, server-side validation, JSON-only POST requests, output escaping in JavaScript (XSS).

## Demo limits (be honest in your report)
- Paid courses: enrolling does NOT take real payment. There is no payment gateway. The quiz is a timed final exam; lessons use the dedicated learning workspace.
- Forgot-password email is not part of this version. The admin panel is read-only for student tracking.
- Contact messages are saved in the database, not emailed. View them in phpMyAdmin > courseera > contact_messages.
- Delete `setup-check.php` before putting the site online.

## Adding or editing a course
Use phpMyAdmin: add rows to `courses` (then `course_learn_points`, `modules`, `lessons`, `reviews`).
Create `course-details/<slug>.html` by copying any existing detail page and changing the `data-course="..."` value and the title.

## Common problems
| Problem | Fix |
|---|---|
| "Could not load data" on pages | Apache/MySQL not running, or you opened the page without `http://localhost/CourseEra/` |
| setup-check says database not found | Import `database.sql` in phpMyAdmin |
| setup-check says MySQL connection problem | Start MySQL in XAMPP, or fix user/password in `config/database.php` |
| Port 80 busy (Skype/IIS) | Change Apache port in XAMPP, then use `http://localhost:8080/CourseEra/` |
| Login always fails | Check whether the account exists and the database configuration is correct; do not overwrite a working database. |
