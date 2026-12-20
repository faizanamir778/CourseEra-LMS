/* Free course advisor; optional local Ollama model, no external AI service. */
(function () {
    "use strict";
    var root = typeof inDetails !== "undefined" && inDetails ? "../" : "";
    var catalog = window.CourseEraGuideCatalog || [];
    var state = {category:null, level:null, free:false, budget:null};
    var catalogRequested = false;
    var keywords = {
        "web-development": ["web development","website","web app","html","css","react","node","frontend","front end","full stack","fullstack","backend","back end","web design"],
        "programming": ["programming","coding","python","javascript","algorithm","data structure","code","software"],
        "data-science": ["data science","data analysis","analytics","statistics","tableau","data analyst","pandas","numpy","visualization"],
        "artificial-intelligence": ["artificial intelligence","ai","chatgpt","generative ai","prompt","computer vision"],
        "machine-learning": ["machine learning","ml","scikit","deep learning","neural network","prediction"],
        "cybersecurity": ["cybersecurity","cyber security","ethical hacking","network security","security","hacking"],
        "graphic-design": ["graphic design","ui ux","ux","figma","photoshop","design","logo","graphic"],
        "digital-marketing": ["digital marketing","marketing","seo","social media","advertising"],
        "business-management": ["business","management","project management","startup","entrepreneur","leadership"],
        "database-management": ["database","mysql","sql","mongodb","nosql"],
        "mobile-development": ["mobile app","mobile development","android","flutter","swift","ios","app development"]
    };
    function normalized(s){return String(s).toLowerCase().replace(/[^a-z0-9]+/g," ").trim();}
    function has(q,p){return (" "+q+" ").includes(" "+normalized(p)+" ");}
    function detectCategory(q) {
        var best=null,score=0;
        Object.keys(keywords).forEach(function (k) {
            var n=keywords[k].reduce(function (sum,p) { return sum + (has(q,p) ? 1+p.split(" ").length*2 : 0); },0);
            if(n>score){score=n;best=k;}
        });
        return best;
    }
    function recommend(message, list, preferences) {
        var q=normalized(message);
        if (/\b(reset|start over|clear chat)\b/.test(q)) {preferences.category=null;preferences.level=null;preferences.free=false;preferences.budget=null; return {message:"Preferences reset. What subject are you interested in?",courses:[]};}
        if (/\b(certificates?|certification|quizzes|quiz|passing|pass mark|marks)\b/.test(q)) return {message:"Enroll in a course and take its final quiz. Score at least 75% to earn your certificate. You can retake the quiz if needed.",courses:[]};
        if (/\b(video|videos|offline|youtube|lecture|lectures)\b/.test(q)&&!detectCategory(q)) return {message:"Open a course, expand a syllabus module, and select a lesson. HTML & CSS Bootcamp has 12 short offline MP4 mini-lessons. The other courses use YouTube resources and need internet access.",courses:[]};
        if (/\b(enroll|enrollment|signup|sign up|register|login|log in)\b/.test(q)&&!detectCategory(q)) return {message:"Create a free account or log in, open a course, then choose Enroll. Your courses and certificates appear in My Learning. This university demo does not collect real payments.",courses:[]};
        if (/\b(discount|offer|sale|50 percent|50 off)\b/.test(q)&&!detectCategory(q)) return {message:"The student promotion displays 50% off paid course prices. Free courses remain free. This is a demo; no real payment is collected.",courses:list.filter(c=>Number(c.price)>0).sort((a,b)=>Number(a.price)-Number(b.price)).slice(0,3)};
        var category=detectCategory(q);
        if(category) preferences.category=category;
        if(/\b(beginner|beginners|basic|basics|new|start|starting|shuru|bilkul|no experience)\b/.test(q)) preferences.level="Beginner";
        if(has(q,"intermediate"))preferences.level="Intermediate";
        if(has(q,"advanced")||has(q,"expert"))preferences.level="Advanced";
        if(has(q,"any level")||has(q,"all levels"))preferences.level=null;
        if(/\b(free|muft|without payment)\b/.test(q))preferences.free=true;
        if(/\b(paid|any price|all prices)\b/.test(q))preferences.free=false;
        if(/\b(any price|all prices|no budget)\b/.test(q))preferences.budget=null;
        var budget=message.match(/(?:under|below|budget(?: of)?|less than|max(?:imum)?)\s*\$?\s*(\d+(?:\.\d+)?)/i);
        if(budget)preferences.budget=Number(budget[1]);
        if(!preferences.category&&!preferences.level&&!preferences.free&&preferences.budget===null&& !/\b(course|recommend|learn|skill|suggest|career|guide|best)\b/.test(q))return {message:"I can help you choose from CourseEra’s 33 courses. Tell me a subject, your learning level, or budget. For example: “Free beginner Python courses”.",courses:[]};
        var selected=list.filter(function(c){
            return (!preferences.category||c.category===preferences.category)&&(!preferences.level||c.level===preferences.level)&&(!preferences.free||Number(c.price)===0)&&(preferences.budget===null||Number(c.price)*.5<=preferences.budget);
        });
        if(!selected.length)return {message:"No exact course matches those preferences. Try another subject, say “any level” or “any price”, or reset your preferences.",courses:[]};
        var ranked=selected.slice().sort(function(a,b){
            function score(c){var name=normalized(c.title);return normalized(q).split(" ").filter(w=>w.length>2&&has(name,w)).length*5+(c.level==="Beginner"&&!preferences.level?2:0)+Number(c.rating||0);}
            return score(b)-score(a);
        }).slice(0,3);
        var filter=[preferences.category?ranked[0].categoryName:null,preferences.level,preferences.free?"free":null,preferences.budget!==null?"under $"+preferences.budget:null].filter(Boolean).join(" · ");
        return {message:"Here "+(ranked.length===1?"is a course":"are courses")+" matching your preferences"+(filter?": "+filter:"")+". Open one to see its syllabus, lessons and quiz.",courses:ranked};
    }
    // Expose the pure recommendation function so it can be tested without a browser.
    window.CourseEraGuide = {recommend:recommend};
    function el(tag,cls,txt){var n=document.createElement(tag);if(cls)n.className=cls;if(txt)n.textContent=txt;return n;}
    var launch=el("button","guide-launch");launch.type="button";launch.setAttribute("aria-expanded","false");launch.setAttribute("aria-controls","courseGuide");launch.setAttribute("aria-label","Open Course Guide");
    launch.append(el("span","guide-launch-icon","✦"),el("span","guide-launch-text","Course Guide"));
    var panel=el("section","guide-panel");panel.id="courseGuide";panel.hidden=true;panel.setAttribute("role","dialog");panel.setAttribute("aria-label","Course Guide");
    var header=el("div","guide-header"),heading=el("div","guide-heading");
    heading.append(el("strong","","CourseEra Guide"),el("span","","Free catalog assistant"));
    var close=el("button","guide-close","×");close.type="button";close.setAttribute("aria-label","Close course guide");
    header.append(el("span","guide-avatar","✦"),heading,close);
    var body=el("div","guide-body");body.setAttribute("role","log");body.setAttribute("aria-live","polite");body.setAttribute("aria-relevant","additions");
    var initial=el("div","guide-message guide-bot","Hi! I can help you find the right course. Tell me your interests, experience or budget.");
    body.append(initial);
    var chips=el("div","guide-chips");
    ["Free beginner courses","Web development","UI/UX design","How do certificates work?"].forEach(function(q){var b=el("button","",q);b.type="button";b.addEventListener("click",function(){state={category:null,level:null,free:false,budget:null};send(q);});chips.append(b);});
    body.append(chips);
    var form=el("form","guide-form"),input=el("input","guide-input");input.type="text";input.placeholder="Ask about courses...";input.maxLength=250;input.required=true;input.setAttribute("aria-label","Ask about courses");
    var submit=el("button","guide-send","Send");submit.type="submit";
    form.append(input,submit);form.addEventListener("submit",function(e){e.preventDefault();var q=input.value.trim();if(q){input.value="";send(q);}});
    var aiLabel=el("label","guide-ai-option"), aiToggle=el("input","");
    aiToggle.type="checkbox";aiLabel.append(aiToggle,el("span","","Optional local AI (Ollama)"));
    var note=el("p","guide-footnote","Catalog assistant works without an API key or AI setup.");
    panel.append(header,body,form,aiLabel,note);document.body.append(launch,panel);
    function refreshCatalog(){
        if(catalogRequested)return;catalogRequested=true;
        if(typeof getJSON==="function")getJSON(API_BASE+"courses.php").then(function(result){if(result.status===200&&Array.isArray(result.data.courses)&&result.data.courses.length)catalog=result.data.courses;}).catch(function(){});
    }
    function openGuide(){
        panel.hidden=false;launch.setAttribute("aria-expanded","true");refreshCatalog();input.focus();body.scrollTop=body.scrollHeight;
    }
    function closeGuide(){
        panel.hidden=true;launch.setAttribute("aria-expanded","false");launch.focus();
    }
    launch.addEventListener("click",function(){panel.hidden?openGuide():closeGuide();});close.addEventListener("click",closeGuide);
    document.addEventListener("click",function(e){if(e.target.closest("[data-open-guide]"))openGuide();});
    document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!panel.hidden)closeGuide();});
    function send(q){
        body.append(el("div","guide-message guide-user",q));
        var ans=recommend(q,catalog,state),box=el("div","guide-message guide-bot",ans.message);
        ans.courses.forEach(function(c){
            var a=el("a","guide-course");a.href=root+"course-details/"+encodeURIComponent(c.id)+".html";
            a.append(el("strong","",c.title),el("span","",c.level+" · "+c.hours+" h · "+(Number(c.price)===0?"Free":"$"+(Number(c.price)*.5).toFixed(2)+" (demo offer)")),el("span","guide-course-link","View course →"));
            box.append(a);
        });
        body.append(box);while(body.children.length>32)body.firstChild.remove();
        body.scrollTop=body.scrollHeight;
        // Catalog recommendations always work. Optional local AI provides extra explanation.
        if(aiToggle.checked && !aiToggle.disabled && typeof postJSON === "function") {
            aiToggle.disabled=true;
            var status=el("div","guide-message guide-bot","Checking the local AI model...");
            body.append(status);body.scrollTop=body.scrollHeight;
            postJSON(API_BASE+"guide.php",{question:q}).then(function(result){
                if(result.status===200 && typeof result.data.answer==="string" && result.data.answer.trim()){
                    status.textContent="Local AI: "+result.data.answer;
                } else {
                    status.textContent="Local AI unavailable. Your catalog recommendations above still work. See README for Ollama setup.";
                }
            }).catch(function(){status.textContent="Local AI unavailable. Your catalog recommendations above still work.";}).finally(function(){
                aiToggle.disabled=false;body.scrollTop=body.scrollHeight;
            });
        }
    }
})();
