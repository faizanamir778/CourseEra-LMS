<?php
require __DIR__ . '/../config/database.php';
$uid = current_user_id();
if (!$uid) json_out(['error'=>'Please log in.'],401);
$pdo=db();
if ($_SERVER['REQUEST_METHOD']==='GET') {
 $s=$pdo->prepare("SELECT u.name,u.email,u.role,u.created_at,COALESCE(p.bio,'') AS bio,COALESCE(p.learning_goal,'') AS learning_goal,(SELECT MAX(logged_in_at) FROM student_login_events WHERE user_id=u.id) AS last_login FROM users u LEFT JOIN student_profiles p ON p.user_id=u.id WHERE u.id=?");
 $s->execute([$uid]);json_out(['profile'=>$s->fetch()]);
}
$d=body_json();
if (($d['action']??'')==='password') {
 $old=(string)($d['oldPassword']??'');$new=(string)($d['newPassword']??'');
 $s=$pdo->prepare("SELECT password_hash FROM users WHERE id=?");$s->execute([$uid]);
 if (!password_verify($old,(string)$s->fetchColumn())) json_out(['error'=>'Current password is incorrect.'],403);
 if(strlen($new)<10||strlen($new)>72||$new==='Demo@123') json_out(['error'=>'Choose a different password of 10–72 bytes.'],422);
 $pdo->prepare("UPDATE users SET password_hash=? WHERE id=?")->execute([password_hash($new,PASSWORD_DEFAULT),$uid]);
 session_regenerate_id(true);json_out(['ok'=>true]);
}
$name=trim((string)($d['name']??''));$bio=trim((string)($d['bio']??''));$goal=trim((string)($d['goal']??''));
if(mb_strlen($name)<2||mb_strlen($name)>100||mb_strlen($bio)>500||mb_strlen($goal)>180) json_out(['error'=>'Please check the field lengths.'],422);
$pdo->beginTransaction();
$pdo->prepare("UPDATE users SET name=? WHERE id=?")->execute([$name,$uid]);
$pdo->prepare("INSERT INTO student_profiles(user_id,bio,learning_goal) VALUES(?,?,?) ON DUPLICATE KEY UPDATE bio=VALUES(bio),learning_goal=VALUES(learning_goal)")->execute([$uid,$bio,$goal]);
$pdo->commit();json_out(['ok'=>true]);
