<?php
/** GET api/certificate.php?code=CE-XXXXXXXXXX -> public certificate verification */
require __DIR__ . '/../config/database.php';

$code = strtoupper(trim($_GET['code'] ?? ''));
if (!preg_match('/^CE-[A-F0-9]{10}$/', $code)) {
    json_out(['error' => 'Invalid certificate code format.'], 400);
}

$s = db()->prepare(
    "SELECT ce.code, ce.score_percent, ce.issued_at, u.name AS studentName,
            c.title AS courseTitle, c.hours, cat.name AS categoryName, i.name AS instructor
     FROM certificates ce
     JOIN users u        ON u.id = ce.user_id
     JOIN courses c      ON c.id = ce.course_id
     JOIN categories cat ON cat.id = c.category_id
     JOIN instructors i  ON i.id = c.instructor_id
     WHERE ce.code = :code"
);
$s->execute([':code' => $code]);
$row = $s->fetch();
if (!$row) {
    json_out(['error' => 'Certificate not found. It may be invalid.'], 404);
}
$row['score_percent'] = (float) $row['score_percent'];
$row['hours'] = (int) $row['hours'];
$row['issuedDate'] = date('F j, Y', strtotime($row['issued_at']));
unset($row['issued_at']);
json_out(['certificate' => $row]);
