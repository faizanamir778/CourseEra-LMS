<?php
/**
 * Optional local AI explanation for CourseEra Guide.
 * Only accepted from the local computer. No API key, no external service, no account data.
 * Install Ollama and pull qwen2.5:1.5b to use it; the JS catalog guide is the fallback.
 */
require __DIR__ . '/../config/database.php';

if (!in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)) {
    json_out(['error' => 'Local AI is only available on the XAMPP host.'], 403);
}
$data = body_json();
$q = trim(is_string($data['question'] ?? null) ? $data['question'] : '');
if ($q === '' || strlen($q) > 1000) {
    json_out(['error' => 'Please ask a short course question.'], 400);
}
// Release the PHP session while waiting for the model.
session_write_close();
try {
    $rows = db()->query("SELECT c.title, cat.name AS category, c.level, c.hours, c.price
        FROM courses c JOIN categories cat ON cat.id=c.category_id ORDER BY c.id LIMIT 100")->fetchAll();
    $catalog = [];
    foreach ($rows as $row) {
        $catalog[] = (string)$row['title'] . ' | ' . $row['category'] . ' | ' . $row['level'] .
            ' | ' . $row['hours'] . ' hours | ' . ((float)$row['price'] === 0.0 ? 'Free' : '$' . number_format(round((float)$row['price']) / 2, 2) . ' demo student price');
    }
    $payload = json_encode([
        'model' => 'qwen2.5:1.5b',
        'stream' => false,
        'messages' => [
            ['role' => 'system', 'content' => "You are CourseEra's course guide. Answer only questions about choosing courses and learning on this demo platform. Use only the catalog below for course names, prices and durations. Respond in at most four short sentences. Do not claim guarantees or invent courses, accreditation, payments, jobs or policies. Passing a course quiz with 75% earns a certificate. HTML/CSS has short original offline MP4 lessons; other courses use online YouTube videos. No real payments are collected. If a question is unrelated, explain your scope. Catalog:\n" . implode("\n", $catalog)],
            ['role' => 'user', 'content' => $q]
        ],
        'options' => ['temperature' => 0.2, 'num_predict' => 175, 'num_ctx' => 4096]
    ], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    // Fixed loopback URL. Do not accept endpoints, models or headers from clients.
    if (function_exists('curl_init')) {
        $ch = curl_init('http://127.0.0.1:11434/api/chat');
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $payload,
            CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 2,
            CURLOPT_TIMEOUT => 25,
            CURLOPT_FOLLOWLOCATION => false,
        ]);
        $raw = curl_exec($ch);
        $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($status !== 200 || !is_string($raw)) {
            json_out(['error' => 'Local AI is unavailable.'], 503);
        }
    } else {
        json_out(['error' => 'Enable the PHP cURL extension for optional local AI.'], 503);
    }
    $reply = json_decode($raw, true);
    $answer = trim(is_string($reply['message']['content'] ?? null) ? $reply['message']['content'] : '');
    if ($answer === '') json_out(['error' => 'Local AI returned no answer.'], 503);
    json_out(['answer' => $answer]);
} catch (Throwable $e) {
    error_log('CourseEra local guide: ' . $e->getMessage());
    json_out(['error' => 'Local AI is unavailable.'], 503);
}
