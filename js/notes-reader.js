(function(){
"use strict";
const entries=window.CourseEraNotes||{},states=new WeakMap();
function element(tag,cls,text){const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;}
function button(text,fn){const b=element("button","note-control",text);b.type="button";b.onclick=fn;return b;}
function go(host,module){
 const s=states.get(host);if(!s)return;
 const idx=typeof module==="number"?module:s.entry.modules.findIndex(m=>m.title===module);
 if(idx<0||idx>=s.pages.length)return;
 const page=s.pages[idx];s.viewport.scrollTo({top:s.viewport.scrollTop+page.getBoundingClientRect().top-s.viewport.getBoundingClientRect().top-12,behavior:"auto"});
 s.select.value=String(idx);s.status.textContent="Page "+(idx+1)+" of "+s.pages.length;
}
function mount(host,slug,module){
 const entry=Object.prototype.hasOwnProperty.call(entries,slug)?entries[slug]:null;
 host.replaceChildren();
 if(!entry){host.append(element("p","lms-muted","Notes are not available for this course yet."));return;}
 const shell=element("div","note-reader"),top=element("div","note-reader-top"),heading=element("div","note-reader-heading");
 heading.append(element("h3","",entry.title),element("p","","Illustrated PDF · "+entry.modules.length+" pages · English"));
 const actions=element("div","note-reader-actions");
 const download=element("a","btn btn-primary","Download PDF");download.href=entry.pdf;download.download=slug+"-notes.pdf";
 const pdf=element("a","note-control","Open PDF");pdf.href=entry.pdf;pdf.target="_blank";pdf.rel="noopener";
 actions.append(pdf,download);top.append(heading,actions);
 const toolbar=element("div","note-toolbar"),select=element("select","note-select");select.setAttribute("aria-label","Jump to module");
 entry.modules.forEach((m,i)=>{const option=element("option","",(i+1)+". "+m.title);option.value=i;select.append(option);});
 select.onchange=()=>go(host,Number(select.value));
 const status=element("span","note-page-status","Page 1 of "+entry.modules.length);status.setAttribute("aria-live","polite");
 const viewport=element("div","note-viewport");viewport.tabIndex=0;viewport.setAttribute("aria-label","Scrollable illustrated notes");
 const pages=[];let zoom=100,reading=false;
 function resize(){viewport.style.setProperty("--note-zoom",zoom+"%");zoomLabel.textContent=zoom+"%";}
 const zoomLabel=element("span","note-zoom","100%");
 const minus=button("−",()=>{zoom=Math.max(75,zoom-25);resize();});minus.setAttribute("aria-label","Zoom out");
 const plus=button("+",()=>{zoom=Math.min(200,zoom+25);resize();});plus.setAttribute("aria-label","Zoom in");
 const mode=button("Text view",()=>{reading=!reading;viewport.classList.toggle("text-view",reading);mode.textContent=reading?"PDF pages":"Text view";mode.setAttribute("aria-pressed",String(reading));go(host,Number(select.value));});mode.setAttribute("aria-pressed","false");
 toolbar.append(select,status,minus,zoomLabel,plus,mode);
 entry.modules.forEach((m,i)=>{
  const page=element("article","note-page");page.setAttribute("aria-label","Module "+(i+1)+": "+m.title);
  const img=element("img","note-page-image");img.src=m.image;img.alt="Illustrated notes, module "+(i+1)+": "+m.title+". Select Text view for the full lesson text.";img.width=953;img.height=1348;img.loading=i===0?"eager":"lazy";img.decoding="async";
  const readable=element("div","note-readable");readable.append(element("p","note-eyebrow","MODULE "+(i+1)),element("h3","",m.title));m.lessons.forEach(l=>readable.append(element("h4","",l.title),element("p","",l.text)));
  readable.append(element("h4","","Concept map"));const concepts=element("ul","note-concepts");m.diagram.forEach(d=>concepts.append(element("li","",d)));readable.append(concepts);
  page.append(img,readable);viewport.append(page);pages.push(page);
 });
 shell.append(top,toolbar,viewport);host.append(shell);
 states.set(host,{entry,pages,viewport,select,status});
 let pending=false;
 viewport.addEventListener("scroll",()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;const top=viewport.getBoundingClientRect().top;let closest=0,dist=Infinity;pages.forEach((p,i)=>{const d=Math.abs(p.getBoundingClientRect().top-top);if(d<dist){dist=d;closest=i;}});select.value=String(closest);status.textContent="Page "+(closest+1)+" of "+pages.length;});},{passive:true});
 if(module!==null&&module!==undefined)requestAnimationFrame(()=>go(host,module));
}
window.CourseEraNotesReader={mount,go};
const root=document.getElementById("standaloneNotesRoot");
if(root){
 const params=new URLSearchParams(location.search),slug=params.get("course"),module=Number(params.get("module")||1)-1;
 root.replaceChildren();
 if(slug&&Object.prototype.hasOwnProperty.call(entries,slug)){
  const back=element("div","notes-back");const course=element("a","btn btn-outline","← Course details");course.href="course-details/"+encodeURIComponent(slug)+".html";const learn=element("a","btn btn-outline","Learning workspace");learn.href="learn.html?course="+encodeURIComponent(slug);back.append(course,learn);root.append(back);const pane=element("div");root.append(pane);mount(pane,slug,Math.max(0,module));
 }else{
  const heading=element("div","note-directory-heading");heading.append(element("h2","","Choose your course"),element("p","","Read or download all 33 original course revision guides."));root.append(heading);
  const grid=element("div","note-directory");Object.entries(entries).forEach(([id,item])=>{const a=element("a","note-directory-item");a.href="notes.html?course="+encodeURIComponent(id);const im=element("img");im.src=item.modules[0].image;im.alt="";im.loading="lazy";const copy=element("div");copy.append(element("h3","",item.title),element("p","","4 modules · PDF notes"),element("span","","Read notes →"));a.append(im,copy);grid.append(a);});root.append(grid);
 }
}
})();
