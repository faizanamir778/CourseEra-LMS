<?php
/**
 * config/database.php - Database connection + small helper functions.
 * XAMPP defaults: user "root", empty password. Change them here if yours differ.
 */
const DB_HOST = 'localhost';
const DB_NAME = 'courseera';
const DB_USER = 'root';
const DB_PASS = '';

// ---------- Secure session (used for login) ----------
if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'httponly' => true,      // JavaScript cannot read the session cookie
        'samesite' => 'Lax',     // blocks most cross-site request attacks
    ]);
    session_start();
}

// ---------- Send a JSON answer and stop ----------
function json_out($data, int $code = 200): void
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

// ---------- Read JSON sent by fetch() (POST only) ----------
function body_json(): array
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        json_out(['error' => 'POST request required.'], 405);
    }
    // Requiring this header makes simple cross-site form posts fail (basic CSRF protection)
    if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') === false) {
        json_out(['error' => 'Invalid request.'], 415);
    }
    $data = json_decode(file_get_contents('php://input'), true);
    return is_array($data) ? $data : [];
}

// ---------- One shared PDO connection ----------
function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $pdo = new PDO(
            'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
            DB_USER,
            DB_PASS,
            [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,   // real prepared statements
            ]
        );
    }
    return $pdo;
}

// ---------- Never show technical errors to visitors ----------
set_exception_handler(function (Throwable $e) {
    error_log('CourseEra error: ' . $e->getMessage());
    json_out(['error' => 'Server error. Make sure Apache and MySQL are running and database.sql is imported.'], 500);
});

// ---------- Logged-in user id (or null) ----------
function current_user_id(): ?int
{
    return isset($_SESSION['user_id']) ? (int) $_SESSION['user_id'] : null;
}
