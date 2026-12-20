<?php
/** GET api/mylearning.php -> the logged-in student's courses, best quiz score and certificates */
require __DIR__ . '/../config/database.php';

$uid = current_user_id();
if (!$uid) { json_out(['error' => 'Please log in.'], 401); }

$s = db()->prepare(
    "SELECT c.slug AS id, c.title, cat.name AS categoryName, c.image_url AS image, c.level, c.hours, e.enrolled_at,
            (SELECT COUNT(*) FROM lessons l JOIN modules m ON m.id=l.module_id WHERE m.course_id=c.id) AS totalLessons,
            (SELECT COUNT(*) FROM lesson_progress lp JOIN lessons l ON l.id=lp.lesson_id JOIN modules m ON m.id=l.module_id WHERE lp.user_id=e.user_id AND m.course_id=c.id) AS completedLessons,
            (SELECT lesson_id FROM learning_resume lr WHERE lr.user_id=e.user_id AND lr.course_id=c.id) AS resumeLesson,
            (SELECT MAX(a.percentage) FROM quiz_attempts a
              WHERE a.user_id = e.user_id AND a.course_id = c.id AND a.submitted_at IS NOT NULL) AS bestScore,
            (SELECT COUNT(*) FROM quiz_attempts a
              WHERE a.user_id = e.user_id AND a.course_id = c.id AND a.submitted_at IS NOT NULL) AS attempts,
            (SELECT ce.code FROM certificates ce WHERE ce.user_id = e.user_id AND ce.course_id = c.id) AS certificate
     FROM enrollments e
     JOIN courses c      ON c.id = e.course_id
     JOIN categories cat ON cat.id = c.category_id
     WHERE e.user_id = :u
     ORDER BY e.enrolled_at DESC"
);
$s->execute([':u' => $uid]);
$rows = $s->fetchAll();
foreach ($rows as &$r) {
    $r['hours'] = (int) $r['hours'];
    $r['bestScore'] = $r['bestScore'] === null ? null : (float) $r['bestScore'];
    $r['attempts'] = (int) $r['attempts'];
    $r['enrolledDate'] = date('M j, Y', strtotime($r['enrolled_at']));
    unset($r['enrolled_at']);
}
unset($r);
json_out(['courses' => $rows]);
