<?php
/** POST api/contact.php {name, email, subject, message} -> saved in the contact_messages table */
require __DIR__ . '/../config/database.php';

$d = body_json();
$name    = trim((string) ($d['name'] ?? ''));
$email   = trim((string) ($d['email'] ?? ''));
$subject = (string) ($d['subject'] ?? '');
$message = trim((string) ($d['message'] ?? ''));

$errors = [];
if (mb_strlen($name) < 2 || mb_strlen($name) > 100)            { $errors['name'] = 'Please enter your full name.'; }
if (!filter_var($email, FILTER_VALIDATE_EMAIL))                 { $errors['email'] = 'Please enter a valid email address.'; }
if (!in_array($subject, ['course', 'account', 'feedback', 'other'], true)) { $errors['subject'] = 'Please choose a subject.'; }
if (mb_strlen($message) < 10 || mb_strlen($message) > 3000)     { $errors['message'] = 'Message must be 10 to 3000 characters.'; }
if ($errors) { json_out(['error' => 'Please fix the highlighted fields.', 'fields' => $errors], 422); }

$s = db()->prepare("INSERT INTO contact_messages (name, email, subject, message) VALUES (:n, :e, :s, :m)");
$s->execute([':n' => $name, ':e' => $email, ':s' => $subject, ':m' => $message]);
json_out(['ok' => true]);
