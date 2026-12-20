(function(){
 const root=document.getElementById("workspaceRoot");if(!root)return;
 const slug=new URLSearchParams(location.search).get("course")||"";
 let data,current=null,busy=false,openQueue=Promise.resolve();
 const lookup=window.CourseEraVideoCatalog||{};
 function request(action,id){return postJSON(API_BASE+"progress.php",{course:slug,lessonId:id,action:action});}
 function error(msg,href,label){root.innerHTML='<div class="lms-panel"><h2>Learning workspace</h2><p>'+esc(msg)+'</p><a class="btn btn-primary" href="'+esc(href)+'">'+esc(label)+'</a></div>';}
 if(!slug){error("Choose a course to start learning.","courses.html","Browse courses");return;}
 getJSON(API_BASE+"progress.php?course="+encodeURIComponent(slug)).then(function(r){
 if(r.status>=400){error(r.data.error||"Could not load workspace.",r.status===401?"login.html":"course-details/"+encodeURIComponent(slug)+".html",r.status===401?"Log in":"Open course");return;}
 data=r.data;if(!data.lessons.length){error("No lessons available.","my-learning.html","My Learning");return;}
 root.innerHTML='<div class="workspace-top"><a href="my-learning.html">← My dashboard</a><strong>'+esc(data.course.title)+'</strong><a href="quiz.html?course='+encodeURIComponent(slug)+'" class="btn btn-primary btn-small">Final quiz</a></div><div class="workspace-layout"><aside class="workspace-sidebar lms-panel"><div class="workspace-progress"><h3>Course content</h3><div id="lessonProgress"></div></div><div id="lessonNav"></div></aside><div class="workspace-main"><div class="lms-panel workspace-video"><div class="workspace-lesson-heading"><p id="moduleTitle"></p><h2 id="lessonTitle"></h2></div><div id="videoArea"></div><div class="workspace-actions"><button class="btn btn-outline" id="prevLesson">← Previous</button><button class="btn btn-primary" id="doneLesson">Mark complete</button><button class="btn btn-outline" id="nextLesson">Next →</button></div><p id="workspaceStatus" class="lms-muted" role="status"></p></div><section id="workspaceNotes" class="lms-panel notes-workspace"><div class="notes-workspace-heading"><div><h3>Course notes</h3><p>Read the illustrated module guide alongside your lesson.</p></div><button type="button" id="showNotes" class="btn btn-outline" aria-expanded="false">Open notes</button></div><div id="notesEmbedded" hidden></div></section><section class="lms-panel tutor-panel"><div class="lms-panel-heading"><div><h3>Lesson AI Tutor</h3><p>Ask about a word or concept from this lesson.</p></div><span class="profile-role">Local AI</span></div><div id="tutorMessages" class="tutor-messages" role="log" aria-live="polite"><p class="tutor-reply">Ask me to explain a concept, give an example or suggest a practice exercise. The local AI needs Ollama; built-in glossary answers work without it.</p></div><form id="tutorForm"><input id="tutorQuestion" maxlength="300" required placeholder="e.g. Explain this concept with an example" aria-label="Ask lesson tutor"><button class="btn btn-primary">Ask tutor</button></form><label class="tutor-opt"><input type="checkbox" id="tutorAI" checked> Use optional local Ollama AI (free, if installed)</label><p class="lms-muted">Tutor sees the lesson title, not the video transcript. Check important explanations against the actual lesson.</p></section></div></div>';
 const notesButton=root.querySelector("#showNotes"),notesHost=root.querySelector("#notesEmbedded");
 notesButton.onclick=function(){const opening=notesHost.hidden;notesHost.hidden=!opening;notesButton.setAttribute("aria-expanded",String(opening));notesButton.textContent=opening?"Close notes":"Open notes";if(opening&&window.CourseEraNotesReader){if(!notesHost.firstChild)CourseEraNotesReader.mount(notesHost,slug,current?current.moduleTitle:null);else CourseEraNotesReader.go(notesHost,current?current.moduleTitle:null);}};
 const initial=data.lessons.find(l=>l.id===data.resume)||data.lessons.find(l=>!l.completed)||data.lessons[0];select(initial.id);
 root.querySelector("#prevLesson").onclick=()=>move(-1);root.querySelector("#nextLesson").onclick=()=>move(1);
 root.querySelector("#doneLesson").onclick=function(){if(busy||!current)return;const id=current.id;busy=true;refresh();openQueue.then(()=>request(current.completed?"undo":"complete",id)).then(r=>{if(r.status>=400)throw Error(r.data.error);data=r.data;current=data.lessons.find(l=>l.id===id);root.querySelector("#workspaceStatus").textContent=current.completed?"Progress saved to your account.":"Lesson marked incomplete.";}).catch(e=>{root.querySelector("#workspaceStatus").textContent=e.message||"Could not save progress.";}).finally(()=>{busy=false;refresh();});};
 root.querySelector("#tutorForm").onsubmit=function(e){e.preventDefault();let inp=root.querySelector("#tutorQuestion"),q=inp.value.trim();if(!q)return;inp.value="";ask(q);};
 }).catch(()=>error("Could not connect. Import lms-update.sql if you haven't yet.","my-learning.html","My Learning"));
 function select(id){
 if(busy)return;const item=data.lessons.find(x=>x.id===id);if(!item)return;current=item;
 root.querySelector("#moduleTitle").textContent=item.moduleTitle;root.querySelector("#lessonTitle").textContent=item.title;
 const area=root.querySelector("#videoArea"),entry=lookup[JSON.stringify([slug,item.moduleTitle,item.title])]||{};area.replaceChildren();
 const note=document.createElement("p");note.className="lms-muted";
 if(entry.local&&/^videos\/html-css\/lesson-\d{2}\.mp4$/.test(entry.local)){
 const v=document.createElement("video");v.src=entry.local;v.controls=true;v.preload="metadata";v.className="workspace-media";v.playsInline=true;area.append(v);note.textContent="Offline mini-lesson · English";
 }else if(/^[\w-]{11}$/.test(entry.videoId||"")){
 const f=document.createElement("iframe");f.src="https://www.youtube-nocookie.com/embed/"+entry.videoId+"?rel=0"+(entry.start?"&start="+Number(entry.start):"");f.className="workspace-media";f.title=entry.title||item.title;f.allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";f.allowFullscreen=true;f.referrerPolicy="strict-origin-when-cross-origin";area.append(f);const a=document.createElement("a");a.href="https://www.youtube.com/watch?v="+entry.videoId;a.target="_blank";a.rel="noopener noreferrer";a.textContent=" Open on YouTube ↗";note.textContent=entry.title||"Online resource";note.append(a);
 }else{note.textContent="Video unavailable. Check this topic on YouTube.";}
 area.append(note);if(window.CourseEraNotesReader&&!root.querySelector("#notesEmbedded").hidden)CourseEraNotesReader.go(root.querySelector("#notesEmbedded"),item.moduleTitle);root.querySelector("#workspaceStatus").textContent="";refresh();
 // Serialize resume writes so rapid navigation cannot restore the wrong lesson.
 openQueue=openQueue.then(()=>request("open",id)).then(r=>{if(r.status>=400)throw Error();}).catch(()=>{root.querySelector("#workspaceStatus").textContent="Resume position could not be saved.";});
 }
 function refresh(){
 let progress=data.lessons.filter(x=>x.completed).length,pct=Math.round(100*progress/data.lessons.length);
 root.querySelector("#lessonProgress").innerHTML='<p>'+progress+' of '+data.lessons.length+' lessons · '+pct+'%</p><progress value="'+pct+'" max="100"></progress>';
 const nav=root.querySelector("#lessonNav");let groups=new Map();data.lessons.forEach(l=>{if(!groups.has(l.moduleId))groups.set(l.moduleId,[]);groups.get(l.moduleId).push(l);});
 nav.replaceChildren();groups.forEach((ls,i)=>{let det=document.createElement("details");det.className="workspace-module";det.open=ls.some(x=>x.id===current.id);let sum=document.createElement("summary");sum.textContent=ls[0].moduleTitle;det.append(sum);ls.forEach(l=>{let b=document.createElement("button");b.type="button";b.className="workspace-nav-item"+(l.id===current.id?" active":"");b.setAttribute("aria-current",l.id===current.id?"step":"false");b.textContent=(l.completed?"✓ ":"▷ ")+l.title;b.disabled=busy;b.onclick=()=>select(l.id);det.append(b);});nav.append(det);});
 let i=data.lessons.findIndex(l=>l.id===current.id);root.querySelector("#prevLesson").disabled=busy||i===0;root.querySelector("#nextLesson").disabled=busy||i===data.lessons.length-1;let b=root.querySelector("#doneLesson");b.disabled=busy;b.textContent=busy?"Saving…":current.completed?"✓ Completed · Undo":"Mark complete";
 }
 function move(n){let i=data.lessons.findIndex(x=>x.id===current.id)+n;if(data.lessons[i])select(data.lessons[i].id);}
 const glossary={
 "html":"HTML defines a web page's content and structure. For example, <h1>Welcome</h1> is a heading.",
 "css":"CSS styles HTML elements. For example, p { color: blue; } sets paragraph text to blue.",
 "flexbox":"Flexbox arranges elements in a row or column. Set display: flex; on a container and use gap for spacing.",
 "grid":"CSS Grid organizes content in rows and columns. Try display: grid; grid-template-columns: 1fr 1fr;",
 "javascript":"JavaScript is a programming language used to add interactive behavior to websites.",
 "python":"Python is a general-purpose programming language. Example: print('Hello') outputs text.",
 "variable":"A variable is a named value that can be stored and reused. Example: score = 10.",
 "function":"A function is a reusable block of code that takes inputs and optionally returns an output.",
 "loop":"A loop repeats instructions. A for loop often repeats for each item in a list.",
 "database":"A database stores organized information. A relational database uses tables, rows and relationships.",
 "sql":"SQL is used to query relational databases. SELECT name FROM users; retrieves names.",
 "api":"An API is an interface that lets software communicate. A web API commonly returns JSON data.",
 "machine learning":"Machine learning trains models to find patterns in data and make predictions.",
 "neural network":"A neural network learns patterns using layers of mathematical operations with trainable weights.",
 "react":"React builds user interfaces from reusable components. State represents changing data.",
 "responsive":"Responsive design adapts layouts to different screen sizes using flexible layouts and breakpoints.",
 "algorithm":"An algorithm is a finite sequence of steps for solving a problem.",
 "encryption":"Encryption transforms readable information into ciphertext so that authorized parties can recover it.",
 "seo":"Search engine optimization improves the visibility and usefulness of web pages for search users.",
 "wireframe":"A wireframe is a simple structural sketch of a user interface, before detailed visual styling."
 };
 function fallback(q){let lower=q.toLowerCase();let key=Object.keys(glossary).sort((a,b)=>b.length-a.length).find(k=>new RegExp("(^|[^a-z])"+k+"([^a-z]|$)","i").test(lower));return key?glossary[key]:"The offline glossary does not have an explanation for this question. Enable Ollama for a more detailed answer, or review the lesson and search its topic.";}
 function ask(q){let log=root.querySelector("#tutorMessages"),u=document.createElement("p"),reply=document.createElement("p");u.className="tutor-user";u.textContent=q;reply.className="tutor-reply";reply.textContent="Thinking…";log.append(u,reply);log.scrollTop=log.scrollHeight;
 if(!root.querySelector("#tutorAI").checked){reply.textContent=fallback(q);return;}
 let b=root.querySelector("#tutorForm button");b.disabled=true;postJSON(API_BASE+"tutor.php",{lessonId:current.id,question:q}).then(r=>{reply.textContent=r.status===200&&r.data.answer?r.data.answer:"Local AI unavailable. "+fallback(q);}).catch(()=>{reply.textContent="Local AI unavailable. "+fallback(q);}).finally(()=>{b.disabled=false;log.scrollTop=log.scrollHeight;});
 }
})();
