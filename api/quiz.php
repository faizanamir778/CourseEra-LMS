<?php
/**
 * api/quiz.php
 *   GET  ?course=slug              -> starts a NEW attempt: shuffled questions + shuffled options
 *                                     (correct answers are NEVER sent to the browser)
 *   POST ?action=submit            -> {attemptId, answers:{questionId: optionId}} grades on the SERVER
 * Pass mark: 75%. A certificate is created automatically when the student passes.
 */
require __DIR__ . '/../config/database.php';

const QUIZ_SIZE    = 10;   // questions per attempt
const PASS_PERCENT = 75;
const QUIZ_SECONDS = 360;   // pass mark

$uid = current_user_id();
if (!$uid) {
    json_out(['error' => 'Please log in to take the quiz.'], 401);
}
$pdo = db();
$action = $_GET['action'] ?? 'start';

// =====================================================
// START A NEW ATTEMPT
// =====================================================
if ($action === 'start') {
    $s = $pdo->prepare("SELECT id, slug, title FROM courses WHERE slug = :s");
    $s->execute([':s' => (string) ($_GET['course'] ?? '')]);
    $course = $s->fetch();
    if (!$course) { json_out(['error' => 'Course not found.'], 404); }

    // Only enrolled students can take the quiz
    $s = $pdo->prepare("SELECT 1 FROM enrollments WHERE user_id = :u AND course_id = :c");
    $s->execute([':u' => $uid, ':c' => $course['id']]);
    if (!$s->fetch()) { json_out(['error' => 'Please enroll in this course first.'], 403); }

    // All question ids of this course, shuffled, then take QUIZ_SIZE of them
    $s = $pdo->prepare("SELECT id FROM quiz_questions WHERE course_id = :c");
    $s->execute([':c' => $course['id']]);
    $ids = array_map('intval', $s->fetchAll(PDO::FETCH_COLUMN));
    if (!$ids) { json_out(['error' => 'This course has no quiz yet.'], 404); }
    shuffle($ids);
    $ids = array_slice($ids, 0, QUIZ_SIZE);

    // Remember exactly which questions this attempt contains (used when grading)
    $s = $pdo->prepare("INSERT INTO quiz_attempts (user_id, course_id, total_questions, question_order)
                        VALUES (:u, :c, :t, :o)");
    $s->execute([':u' => $uid, ':c' => $course['id'], ':t' => count($ids), ':o' => json_encode($ids)]);
    $attemptId = (int) $pdo->lastInsertId();

    // Load question texts and options (WITHOUT is_correct)
    $marks = implode(',', array_fill(0, count($ids), '?'));
    $s = $pdo->prepare("SELECT id, question_text FROM quiz_questions WHERE id IN ($marks)");
    $s->execute($ids);
    $texts = [];
    foreach ($s->fetchAll() as $row) { $texts[(int) $row['id']] = $row['question_text']; }

    $s = $pdo->prepare("SELECT id, question_id, option_text FROM quiz_options WHERE question_id IN ($marks)");
    $s->execute($ids);
    $options = [];
    foreach ($s->fetchAll() as $row) {
        $options[(int) $row['question_id']][] = ['id' => (int) $row['id'], 'text' => $row['option_text']];
    }

    $questions = [];
    foreach ($ids as $qid) {                      // $ids is already in random order
        $opts = $options[$qid] ?? [];
        shuffle($opts);                           // options are shuffled too
        $questions[] = ['id' => $qid, 'text' => $texts[$qid] ?? '', 'options' => $opts];
    }

    $clock = $pdo->prepare("SELECT GREATEST(0,360-TIMESTAMPDIFF(SECOND,started_at,NOW())) FROM quiz_attempts WHERE id=?");
    $clock->execute([$attemptId]);
    $secondsRemaining=(int)$clock->fetchColumn();
    json_out([
        'attemptId' => $attemptId,
        'course'      => ['slug' => $course['slug'], 'title' => $course['title']],
        'passPercent' => PASS_PERCENT,
        'secondsRemaining' => $secondsRemaining,
        'questions'   => $questions,
    ]);
}

// Save draft answers before the server deadline. A late submission grades only this saved snapshot.
if ($action === 'save') {
    $d = body_json();
    $attemptId = (int)($d['attemptId'] ?? 0);
    $answers = is_array($d['answers'] ?? null) ? array_slice($d['answers'],0,QUIZ_SIZE,true) : [];
    $pdo->beginTransaction();
    $s = $pdo->prepare("SELECT id, submitted_at, TIMESTAMPDIFF(SECOND,started_at,NOW()) AS elapsed FROM quiz_attempts WHERE id=? AND user_id=? FOR UPDATE");
    $s->execute([$attemptId,$uid]);$attempt=$s->fetch();
    if (!$attempt || $attempt['submitted_at'] !== null || (int)$attempt['elapsed'] >= QUIZ_SECONDS) {
        $pdo->rollBack();json_out(['error'=>'Quiz is closed or time has expired.'],409);
    }
    $pdo->prepare("INSERT INTO quiz_saved_answers(attempt_id,answers_json) VALUES (?,?) ON DUPLICATE KEY UPDATE answers_json=VALUES(answers_json)")->execute([$attemptId,json_encode($answers)]);
    $pdo->commit();json_out(['ok'=>true]);
}

// =====================================================
// SUBMIT AND GRADE
// =====================================================
if ($action === 'submit') {
    $d = body_json();
    $attemptId = (int) ($d['attemptId'] ?? 0);
    $answers   = is_array($d['answers'] ?? null) ? $d['answers'] : [];

    $pdo->beginTransaction();
    $s = $pdo->prepare("SELECT id, course_id, total_questions, question_order, submitted_at,
                        TIMESTAMPDIFF(SECOND,started_at,NOW()) AS elapsed
                        FROM quiz_attempts WHERE id = :a AND user_id = :u FOR UPDATE");
    $s->execute([':a' => $attemptId, ':u' => $uid]);
    $attempt = $s->fetch();
    if (!$attempt) { $pdo->rollBack(); json_out(['error' => 'Attempt not found.'], 404); }
    if ($attempt['submitted_at'] !== null) { $pdo->rollBack(); json_out(['error' => 'This attempt was already submitted.'], 409); }

    $expired = (int)$attempt['elapsed'] >= QUIZ_SECONDS;
    if ($expired) {
        $s = $pdo->prepare("SELECT answers_json FROM quiz_saved_answers WHERE attempt_id=?");
        $s->execute([$attemptId]);
        $answers = json_decode((string)$s->fetchColumn(),true) ?: [];
    }
    $ids = array_map('intval', json_decode($attempt['question_order'], true) ?: []);
    $total = count($ids);
    if ($total === 0) { $pdo->rollBack(); json_out(['error' => 'Invalid attempt.'], 400); }

    // The correct option of every question in this attempt
    $marks = implode(',', array_fill(0, $total, '?'));
    $s = $pdo->prepare("SELECT question_id, id FROM quiz_options WHERE is_correct = 1 AND question_id IN ($marks)");
    $s->execute($ids);
    $correct = [];
    foreach ($s->fetchAll() as $row) { $correct[(int) $row['question_id']] = (int) $row['id']; }

    $score = 0;
    $results = [];
    foreach ($ids as $qid) {
        $given = $answers[$qid] ?? null;
        $ok = ($given !== null && isset($correct[$qid]) && (int) $given === $correct[$qid]);
        if ($ok) { $score++; }
        $results[] = ['id' => $qid, 'correct' => $ok];
    }
    $percent = round($score * 100 / $total, 2);
    $passed  = ($score * 100 >= PASS_PERCENT * $total);

    $u = $pdo->prepare("UPDATE quiz_attempts SET score = :s, percentage = :p, passed = :ps, submitted_at = NOW()
                        WHERE id = :a AND submitted_at IS NULL");
    $u->execute([':s' => $score, ':p' => $percent, ':ps' => $passed ? 1 : 0, ':a' => $attemptId]);
    if ($u->rowCount() === 0) {
        $pdo->rollBack();
        json_out(['error' => 'This attempt was already submitted.'], 409);
    }

    // Existing certificate (if the student passed before)
    $s = $pdo->prepare("SELECT code FROM certificates WHERE user_id = :u AND course_id = :c");
    $s->execute([':u' => $uid, ':c' => $attempt['course_id']]);
    $certificate = $s->fetchColumn() ?: null;

    // New certificate with a unique random code
    if ($passed && !$certificate) {
        for ($i = 0; $i < 5 && !$certificate; $i++) {
            $code = 'CE-' . strtoupper(bin2hex(random_bytes(5)));
            try {
                $ins = $pdo->prepare("INSERT INTO certificates (code, user_id, course_id, attempt_id, score_percent)
                                      VALUES (:code, :u, :c, :a, :p)");
                $ins->execute([':code' => $code, ':u' => $uid, ':c' => $attempt['course_id'], ':a' => $attemptId, ':p' => $percent]);
                $certificate = $code;
            } catch (PDOException $e) {
                if ($e->getCode() !== '23000') { throw $e; }   // duplicate code: try another one
            }
        }
        if (!$certificate) {                                    // rare race: fetch the existing one
            $s->execute([':u' => $uid, ':c' => $attempt['course_id']]);
            $certificate = $s->fetchColumn() ?: null;
        }
    }
    $pdo->commit();

    json_out([
        'score'       => $score,
        'total'       => $total,
        'percent'     => $percent,
        'passed'      => $passed,
        'passPercent' => PASS_PERCENT,
        'certificate' => $certificate,
        'results'     => $results,
        'timedOut' => $expired,
    ]);
}

json_out(['error' => 'Unknown action.'], 400);
