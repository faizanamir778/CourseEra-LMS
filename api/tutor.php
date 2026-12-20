<?php
// Local AI study tutor: no paid API, no private account data sent to model.
require __DIR__ . '/../config/database.php';
$uid=current_user_id();if(!$uid)json_out(['error'=>'Please log in.'],401);
if(!in_array($_SERVER['REMOTE_ADDR']??'', ['127.0.0.1','::1'],true))json_out(['error'=>'Local tutor runs on the XAMPP host only.'],403);
$d=body_json();$q=trim((string)($d['question']??''));$lid=(int)($d['lessonId']??0);
if($q===''||strlen($q)>1200)json_out(['error'=>'Please enter a short question.'],422);
$s=db()->prepare("SELECT c.title AS course,m.title AS module,l.title AS lesson FROM lessons l JOIN modules m ON m.id=l.module_id JOIN courses c ON c.id=m.course_id JOIN enrollments e ON e.course_id=c.id AND e.user_id=? WHERE l.id=?");$s->execute([$uid,$lid]);$context=$s->fetch();if(!$context)json_out(['error'=>'Enroll in this course first.'],403);
session_write_close();
if(!function_exists('curl_init'))json_out(['error'=>'Local AI needs PHP cURL enabled.'],503);
$payload=json_encode(['model'=>'qwen2.5:1.5b','stream'=>false,'messages'=>[
 ['role'=>'system','content'=>'You are a study tutor for CourseEra. Explain concepts in simple English or Roman Urdu if asked. Use the lesson title only as context; you do not have the video transcript. Give a short accurate definition, example and practice tip. If unsure say so. Do not invent details of the lecture or provide answers to active course quizzes. Context: '.json_encode($context,JSON_UNESCAPED_UNICODE)],
 ['role'=>'user','content'=>$q]],'options'=>['temperature'=>0.3,'num_predict'=>260,'num_ctx'=>4096]],JSON_UNESCAPED_UNICODE);
$ch=curl_init('http://127.0.0.1:11434/api/chat');
curl_setopt_array($ch,[CURLOPT_POST=>true,CURLOPT_POSTFIELDS=>$payload,CURLOPT_HTTPHEADER=>['Content-Type: application/json'],CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>2,CURLOPT_TIMEOUT=>35,CURLOPT_FOLLOWLOCATION=>false]);
$raw=curl_exec($ch);$status=curl_getinfo($ch,CURLINFO_HTTP_CODE);curl_close($ch);
if($status!==200||!is_string($raw))json_out(['error'=>'Local AI unavailable. Start Ollama and pull qwen2.5:1.5b.'],503);
$r=json_decode($raw,true);$answer=trim((string)($r['message']['content']??''));if(!$answer)json_out(['error'=>'No response from the local tutor.'],503);
json_out(['answer'=>$answer]);
