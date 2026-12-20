<?php
/**
 * GET api/course.php?id=html-css-bootcamp -> full details of ONE course (JSON)
 * Includes: what you will learn, requirements, syllabus, reviews and related courses.
 */
require __DIR__ . '/../config/database.php';

$slug = $_GET['id'] ?? '';
$pdo = db();

$stmt = $pdo->prepare(
    "SELECT c.id AS cid, c.slug AS id, c.title, cat.slug AS category, cat.name AS categoryName,
            c.short_desc AS `desc`, i.name AS instructor, i.role_title AS instructorRole, i.bio AS instructorBio,
            c.rating, c.hours, c.level, c.price, c.image_url AS image, c.students, c.reviews_count AS reviewCount
     FROM courses c
     JOIN categories cat ON cat.id = c.category_id
     JOIN instructors i  ON i.id = c.instructor_id
     WHERE c.slug = :slug"
);
$stmt->execute([':slug' => $slug]);
$course = $stmt->fetch();
if (!$course) {
    json_out(['error' => 'Course not found.'], 404);
}
$cid = (int) $course['cid'];
unset($course['cid']);
$course['rating']      = (float) $course['rating'];
$course['hours']       = (int) $course['hours'];
$course['price']       = (int) round($course['price']);
$course['students']    = (int) $course['students'];
$course['reviewCount'] = (int) $course['reviewCount'];

// Learning points and requirements
$s = $pdo->prepare("SELECT point_text FROM course_learn_points WHERE course_id = :c ORDER BY sort_order");
$s->execute([':c' => $cid]);
$course['learn'] = $s->fetchAll(PDO::FETCH_COLUMN);

$s = $pdo->prepare("SELECT requirement_text FROM course_requirements WHERE course_id = :c ORDER BY sort_order");
$s->execute([':c' => $cid]);
$course['requirements'] = $s->fetchAll(PDO::FETCH_COLUMN);

// Syllabus: modules, then their lessons
$s = $pdo->prepare("SELECT id, title, hours FROM modules WHERE course_id = :c ORDER BY sort_order");
$s->execute([':c' => $cid]);
$modules = $s->fetchAll();
$ls = $pdo->prepare("SELECT title FROM lessons WHERE module_id = :m ORDER BY sort_order");
foreach ($modules as &$m) {
    $ls->execute([':m' => $m['id']]);
    $m['lessons'] = $ls->fetchAll(PDO::FETCH_COLUMN);
    $m['hours'] = (int) $m['hours'];
    unset($m['id']);
}
unset($m);
$course['modules'] = $modules;

// Reviews
$s = $pdo->prepare("SELECT reviewer_name AS name, rating, comment_text AS comment FROM reviews WHERE course_id = :c ORDER BY id LIMIT 6");
$s->execute([':c' => $cid]);
$course['reviews'] = $s->fetchAll();
foreach ($course['reviews'] as &$rv) { $rv['rating'] = (int) $rv['rating']; }
unset($rv);

// Related courses: same category first, then the best-rated courses elsewhere
$cols = "c.slug AS id, c.title, cat.slug AS category, cat.name AS categoryName, c.short_desc AS `desc`,
         i.name AS instructor, c.rating, c.hours, c.level, c.price, c.image_url AS image";
$from = "FROM courses c JOIN categories cat ON cat.id = c.category_id JOIN instructors i ON i.id = c.instructor_id";

$s = $pdo->prepare("SELECT $cols $from WHERE cat.slug = :cat AND c.slug <> :slug ORDER BY c.rating DESC LIMIT 3");
$s->execute([':cat' => $course['category'], ':slug' => $slug]);
$related = $s->fetchAll();

if (count($related) < 3) {
    $have = array_column($related, 'id');
    $have[] = $slug;
    $marks = [];
    $p = [];
    foreach ($have as $n => $h) { $marks[] = ':h' . $n; $p[':h' . $n] = $h; }
    $need = 3 - count($related);
    $s = $pdo->prepare("SELECT $cols $from WHERE c.slug NOT IN (" . implode(',', $marks) . ") ORDER BY c.rating DESC LIMIT $need");
    $s->execute($p);
    $related = array_merge($related, $s->fetchAll());
}
foreach ($related as &$r) {
    $r['rating'] = (float) $r['rating'];
    $r['hours']  = (int) $r['hours'];
    $r['price']  = (int) round($r['price']);
}
unset($r);

json_out(['course' => $course, 'related' => $related]);
