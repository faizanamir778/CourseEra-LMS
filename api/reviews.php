<?php
require __DIR__ . '/../config/database.php';
$pdo=db();$uid=current_user_id();$d=$_SERVER['REQUEST_METHOD']==='POST'?body_json():$_GET;
$s=$pdo->prepare("SELECT id FROM courses WHERE slug=?");$s->execute([(string)($d['course']??'')]);$cid=$s->fetchColumn();
if(!$cid)json_out(['error'=>'Course not found.'],404);
$enrolled=false;
if($uid){$s=$pdo->prepare("SELECT 1 FROM enrollments WHERE user_id=? AND course_id=?");$s->execute([$uid,$cid]);$enrolled=(bool)$s->fetchColumn();}
if($_SERVER['REQUEST_METHOD']==='POST'){
 if(!$uid)json_out(['error'=>'Log in first.'],401);
 if(!$enrolled)json_out(['error'=>'Enroll before writing a review.'],403);
 $rating=filter_var($d['rating']??null,FILTER_VALIDATE_INT);$comment=trim((string)($d['comment']??''));
 if($rating===false||$rating<1||$rating>5||mb_strlen($comment)<3||mb_strlen($comment)>500)json_out(['error'=>'Choose 1–5 stars and write 3–500 characters.'],422);
 $pdo->prepare("INSERT INTO student_course_reviews(user_id,course_id,rating,comment_text) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE rating=VALUES(rating),comment_text=VALUES(comment_text)")->execute([$uid,$cid,$rating,$comment]);
}
$s=$pdo->prepare("SELECT u.name,r.rating,r.comment_text AS comment,r.updated_at FROM student_course_reviews r JOIN users u ON u.id=r.user_id WHERE course_id=? ORDER BY r.updated_at DESC LIMIT 50");$s->execute([$cid]);$reviews=$s->fetchAll();
$mine=null;if($uid){$s=$pdo->prepare("SELECT rating,comment_text AS comment FROM student_course_reviews WHERE course_id=? AND user_id=?");$s->execute([$cid,$uid]);$mine=$s->fetch()?:null;}
$s=$pdo->prepare("SELECT COUNT(*) AS count,AVG(rating) AS average FROM student_course_reviews WHERE course_id=?");$s->execute([$cid]);
json_out(['reviews'=>$reviews,'mine'=>$mine,'canReview'=>$enrolled,'stats'=>$s->fetch()]);
