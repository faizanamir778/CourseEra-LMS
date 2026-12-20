<?php
/**
 * api/enroll.php
 *   GET  -> {loggedIn, courses:[slugs], certificates:{slug: code}}
 *   POST {course: slug, action: "enroll" | "cancel"}
 * DEMO: no real payment is taken for paid courses.
 */
require __DIR__ . '/../config/database.php';

$uid = current_user_id();
$pdo = db();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (!$uid) { json_out(['loggedIn' => false, 'courses' => [], 'certificates' => new stdClass()]); }
    $s = $pdo->prepare("SELECT c.slug FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE e.user_id = :u");
    $s->execute([':u' => $uid]);
    $courses = $s->fetchAll(PDO::FETCH_COLUMN);
    $s = $pdo->prepare("SELECT c.slug, ce.code FROM certificates ce JOIN courses c ON c.id = ce.course_id WHERE ce.user_id = :u");
    $s->execute([':u' => $uid]);
    $certs = new stdClass();
    foreach ($s->fetchAll() as $row) { $certs->{$row['slug']} = $row['code']; }
    json_out(['loggedIn' => true, 'courses' => $courses, 'certificates' => $certs]);
}

$d = body_json();
if (!$uid) { json_out(['error' => 'Please log in first.'], 401); }

$s = $pdo->prepare("SELECT id FROM courses WHERE slug = :s");
$s->execute([':s' => (string) ($d['course'] ?? '')]);
$course = $s->fetch();
if (!$course) { json_out(['error' => 'Course not found.'], 404); }

if (($d['action'] ?? '') === 'cancel') {
    $s = $pdo->prepare("DELETE FROM enrollments WHERE user_id = :u AND course_id = :c");
    $s->execute([':u' => $uid, ':c' => $course['id']]);
    json_out(['ok' => true, 'enrolled' => false]);
}

// INSERT IGNORE: enrolling twice does nothing (UNIQUE key on user_id + course_id)
$s = $pdo->prepare("INSERT IGNORE INTO enrollments (user_id, course_id) VALUES (:u, :c)");
$s->execute([':u' => $uid, ':c' => $course['id']]);
json_out(['ok' => true, 'enrolled' => true]);
