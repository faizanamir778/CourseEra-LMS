<?php
require __DIR__ . '/../config/database.php';
$uid=current_user_id();if(!$uid)json_out(['error'=>'Please log in as an administrator.'],401);
$pdo=db();
$s=$pdo->prepare("SELECT role,password_hash FROM users WHERE id=?");$s->execute([$uid]);$actor=$s->fetch();
if(!$actor||$actor['role']!=='admin')json_out(['error'=>'Administrator access required.'],403);
if(password_verify('Demo@123',$actor['password_hash']))json_out(['error'=>'Change the default demo admin password in Profile before viewing student data.','changePassword'=>true],403);
$students=$pdo->query("SELECT u.id,u.name,u.email,u.created_at,p.learning_goal,(SELECT MAX(logged_in_at) FROM student_login_events WHERE user_id=u.id) AS last_login,(SELECT COUNT(*) FROM student_login_events WHERE user_id=u.id) AS login_count FROM users u LEFT JOIN student_profiles p ON p.user_id=u.id WHERE u.role='student' ORDER BY u.created_at DESC")->fetchAll();
$courses=$pdo->query("SELECT e.user_id,c.slug,c.title,e.enrolled_at,
(SELECT COUNT(*) FROM lessons l JOIN modules m ON m.id=l.module_id WHERE m.course_id=c.id) AS total,
(SELECT COUNT(*) FROM lesson_progress lp JOIN lessons l ON l.id=lp.lesson_id JOIN modules m ON m.id=l.module_id WHERE lp.user_id=e.user_id AND m.course_id=c.id) AS completed,
(SELECT MAX(percentage) FROM quiz_attempts a WHERE a.user_id=e.user_id AND a.course_id=c.id AND a.submitted_at IS NOT NULL) AS best_score,
(SELECT COUNT(*) FROM quiz_attempts a WHERE a.user_id=e.user_id AND a.course_id=c.id AND a.submitted_at IS NOT NULL) AS attempts,
(SELECT code FROM certificates ce WHERE ce.user_id=e.user_id AND ce.course_id=c.id) AS certificate,
(SELECT rating FROM student_course_reviews r WHERE r.user_id=e.user_id AND r.course_id=c.id) AS rating
FROM enrollments e JOIN courses c ON c.id=e.course_id JOIN users u ON u.id=e.user_id WHERE u.role='student' ORDER BY c.title")->fetchAll();
$by=[];foreach($courses as $c)$by[$c['user_id']][]=$c;
foreach($students as &$s){$s['courses']=$by[$s['id']]??[];unset($s['id']);}unset($s);
json_out(['students'=>$students]);
