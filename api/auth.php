<?php
/**
 * api/auth.php?action=register | login | logout | me
 * Passwords are stored ONLY as hashes (password_hash) and checked with password_verify.
 */
require __DIR__ . '/../config/database.php';

$action = $_GET['action'] ?? '';

// ---------- Who is logged in? ----------
if ($action === 'me') {
    $id = current_user_id();
    if (!$id) { json_out(['user' => null]); }
    $s = db()->prepare("SELECT name, email, role FROM users WHERE id = :id");
    $s->execute([':id' => $id]);
    json_out(['user' => $s->fetch() ?: null]);
}

// ---------- Logout ----------
if ($action === 'logout') {
    body_json();
    $_SESSION = [];
    session_destroy();
    json_out(['ok' => true]);
}

// ---------- Register ----------
if ($action === 'register') {
    $d = body_json();
    $name  = trim((string) ($d['name'] ?? ''));
    $email = strtolower(trim((string) ($d['email'] ?? '')));
    $pass  = (string) ($d['password'] ?? '');

    $errors = [];
    if (mb_strlen($name) < 2 || mb_strlen($name) > 100) { $errors['name'] = 'Please enter your full name.'; }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 150) { $errors['email'] = 'Please enter a valid email address.'; }
    if (strlen($pass) < 6 || strlen($pass) > 100) { $errors['password'] = 'Password must be at least 6 characters.'; }
    if ($errors) { json_out(['error' => 'Please fix the highlighted fields.', 'fields' => $errors], 422); }

    $pdo = db();
    $s = $pdo->prepare("SELECT id FROM users WHERE email = :e");
    $s->execute([':e' => $email]);
    if ($s->fetch()) {
        json_out(['error' => 'An account with this email already exists.', 'fields' => ['email' => 'An account with this email already exists.']], 409);
    }

    $s = $pdo->prepare("INSERT INTO users (name, email, password_hash) VALUES (:n, :e, :p)");
    $s->execute([':n' => $name, ':e' => $email, ':p' => password_hash($pass, PASSWORD_DEFAULT)]);
    json_out(['ok' => true]);
}

// ---------- Login ----------
if ($action === 'login') {
    $d = body_json();
    $email = strtolower(trim((string) ($d['email'] ?? '')));
    $pass  = (string) ($d['password'] ?? '');

    $s = db()->prepare("SELECT id, name, email, password_hash, role FROM users WHERE email = :e");
    $s->execute([':e' => $email]);
    $user = $s->fetch();

    if (!$user || !password_verify($pass, $user['password_hash'])) {
        json_out(['error' => 'Wrong email or password.'], 401);
    }

    session_regenerate_id(true);               // protects against session fixation
    $_SESSION['user_id'] = (int) $user['id'];
    db()->prepare("INSERT INTO student_login_events (user_id) VALUES (?)")->execute([(int)$user['id']]);
    json_out(['ok' => true, 'user' => ['name' => $user['name'], 'email' => $user['email'], 'role' => $user['role']]]);
}

json_out(['error' => 'Unknown action.'], 400);
