(function(){
 window.CourseEraReviews={mount:function(course,root){
 var box=root.querySelector("#studentReviews");if(!box){box=document.createElement("div");box.id="studentReviews";root.append(box);}
 function load(){
 getJSON(API_BASE+"reviews.php?course="+encodeURIComponent(course.id)).then(function(r){
 if(r.status>=400){box.innerHTML='<p class="lms-alert">Student reviews unavailable. Check LMS database migration.</p>';return;}
 var d=r.data,stats=d.stats||{},items=d.reviews||[];
 box.innerHTML='<div class="lms-panel review-live"><div class="lms-panel-heading"><div><h3>Verified student reviews</h3><p>Reviews submitted by enrolled CourseEra students.</p></div><strong class="review-score">'+(Number(stats.count)?Number(stats.average).toFixed(1)+' / 5':'No ratings yet')+'</strong></div>'+
 (items.length?'<div class="live-reviews">'+items.map(function(x){return '<article><strong>'+esc(x.name)+'</strong><span class="review-stars">'+ '★'.repeat(Math.max(0,Math.min(5,Number(x.rating))))+' '+Number(x.rating)+'/5</span><p>'+esc(x.comment)+'</p><small>'+esc(x.updated_at)+'</small></article>';}).join("")+'</div>':'<p>No enrolled students have reviewed this course yet.</p>')+
 (d.canReview?'<form id="reviewForm" class="review-form"><h4>'+(d.mine?'Edit your review':'Write your review')+'</h4><label for="reviewRating">Rating</label><select id="reviewRating">'+[5,4,3,2,1].map(function(x){return '<option value="'+x+'" '+(d.mine&&Number(d.mine.rating)===x?'selected':'')+'>'+x+' star'+(x>1?'s':'')+'</option>';}).join("")+'</select><label for="reviewComment">Comment</label><textarea id="reviewComment" maxlength="500" minlength="3" required>'+esc(d.mine?d.mine.comment:"")+'</textarea><button class="btn btn-primary" type="submit">Save review</button><p id="reviewStatus" role="status"></p></form>':'<p class="lms-muted">Log in and enroll to review this course.</p>')+'</div>';
 var form=box.querySelector("#reviewForm");
 if(form)form.addEventListener("submit",function(e){e.preventDefault();var b=form.querySelector("button");b.disabled=true;postJSON(API_BASE+"reviews.php",{course:course.id,rating:Number(form.querySelector("select").value),comment:form.querySelector("textarea").value}).then(function(res){if(res.status<400){showToast("Review saved.");load();}else{form.querySelector("#reviewStatus").textContent=res.data.error;}}).catch(function(){form.querySelector("#reviewStatus").textContent="Could not save review.";}).finally(function(){b.disabled=false;});});
 }).catch(function(){box.textContent="Reviews unavailable.";});
 }
 load();
 }};
})();
