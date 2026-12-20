(function(){
 var theme="light";try{theme=localStorage.getItem("courseera-theme")==="dark"?"dark":"light";}catch(e){}
 document.documentElement.dataset.theme=theme;
 document.addEventListener("DOMContentLoaded",function(){
   var navbar=document.querySelector(".navbar-inner");if(!navbar)return;
   var button=document.createElement("button");button.type="button";button.className="theme-switch";
   function render(){var dark=document.documentElement.dataset.theme==="dark";button.textContent=dark?"☀":"☾";button.setAttribute("aria-label",dark?"Switch to light mode":"Switch to dark mode");button.title=button.getAttribute("aria-label");button.setAttribute("aria-pressed",String(dark));}
   button.addEventListener("click",function(){var next=document.documentElement.dataset.theme==="dark"?"light":"dark";document.documentElement.dataset.theme=next;try{localStorage.setItem("courseera-theme",next);}catch(e){}render();});
   navbar.append(button);render();
 });
})();
