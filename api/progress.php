<?php
require __DIR__ . '/../config/database.php';
$uid=current_user_id();if(!$uid)json_out(['error'=>'Please log in to start learning.'],401);
$pdo=db();
$d=$_SERVER['REQUEST_METHOD']==='POST'?body_json():$_GET;
$s=$pdo->prepare("SELECT c.id,c.slug,c.title FROM courses c JOIN enrollments e ON e.course_id=c.id AND e.user_id=? WHERE c.slug=?");
$s->execute([$uid,(string)($d['course']??'')]);$course=$s->fetch();
if(!$course)json_out(['error'=>'Enroll in this course first.'],403);
$cid=(int)$course['id'];
if($_SERVER['REQUEST_METHOD']==='POST'){
 $lid=(int)($d['lessonId']??0);
 $s=$pdo->prepare("SELECT l.id FROM lessons l JOIN modules m ON m.id=l.module_id WHERE l.id=? AND m.course_id=?");$s->execute([$lid,$cid]);
 if(!$s->fetchColumn())json_out(['error'=>'Invalid lesson.'],422);
 $action=$d['action']??'';
 if(!in_array($action,['open','complete','undo'],true))json_out(['error'=>'Invalid action.'],422);
 $pdo->beginTransaction();
 if($action==='complete')$pdo->prepare("INSERT IGNORE INTO lesson_progress(user_id,lesson_id) VALUES (?,?)")->execute([$uid,$lid]);
 if($action==='undo')$pdo->prepare("DELETE FROM lesson_progress WHERE user_id=? AND lesson_id=?")->execute([$uid,$lid]);
 $pdo->prepare("INSERT INTO learning_resume(user_id,course_id,lesson_id) VALUES (?,?,?) ON DUPLICATE KEY UPDATE lesson_id=VALUES(lesson_id),updated_at=CURRENT_TIMESTAMP")->execute([$uid,$cid,$lid]);
 $pdo->commit();
}
$s=$pdo->prepare("SELECT m.id AS moduleId,m.title AS moduleTitle,l.id,l.title,CASE WHEN p.lesson_id IS NULL THEN 0 ELSE 1 END AS completed FROM modules m JOIN lessons l ON l.module_id=m.id LEFT JOIN lesson_progress p ON p.lesson_id=l.id AND p.user_id=? WHERE m.course_id=? ORDER BY m.sort_order,l.sort_order,l.id");$s->execute([$uid,$cid]);$lessons=$s->fetchAll();
$s=$pdo->prepare("SELECT lesson_id FROM learning_resume WHERE user_id=? AND course_id=?");$s->execute([$uid,$cid]);$resume=$s->fetchColumn();
foreach($lessons as &$l){$l['id']=(int)$l['id'];$l['moduleId']=(int)$l['moduleId'];$l['completed']=(bool)$l['completed'];}unset($l);
json_out(['course'=>$course,'lessons'=>$lessons,'resume'=>$resume?(int)$resume:null,'completed'=>count(array_filter($lessons,function($l){return $l['completed'];})),'total'=>count($lessons)]);
