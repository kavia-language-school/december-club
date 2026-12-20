"use strict";
(() => {
 const $=id=>document.getElementById(id), body=document.body, welcome=document.querySelector('section[data-screen="welcome"]'), access=document.querySelector('[data-screen="access"]');
 const video=$("bgVideo"), canvas=$("fx"), ctx=canvas.getContext("2d"), frame=$("roomFrame");
 let calm=matchMedia("(prefers-reduced-motion: reduce)").matches, personal="";
 try{ const m=/(?:^#|&)access=([^&]*)/.exec(location.hash);if(m){personal=decodeURIComponent(m[1]);history.replaceState(null,"",location.pathname+location.search)}}catch{}
 function size(){canvas.width=innerWidth;canvas.height=innerHeight;document.documentElement.style.setProperty("--frame-top",frame.getBoundingClientRect().top+"px");document.documentElement.style.setProperty("--app-h",innerHeight+"px")}
 size(); addEventListener("resize",size);welcome.addEventListener("scroll",size);if(document.fonts)document.fonts.ready.then(size);
 video.addEventListener("playing",()=>$("bg").classList.add("is-video-ready"));video.addEventListener("error",()=>$("bg").classList.add("is-video-failed"));
 function syncCalm(){body.classList.toggle("is-calm",calm);$("motionToggle").setAttribute("aria-pressed",String(calm));if(calm||body.dataset.screen!=="welcome")video.pause();else video.play().catch(()=>{});}
 $("motionToggle").addEventListener("click",()=>{calm=!calm;syncCalm()});syncCalm();
 let flakes=Array.from({length:58},()=>({x:Math.random(),y:Math.random(),r:.6+Math.random()*2,s:.08+Math.random()*.17}));
 function snow(){if(ctx){ctx.clearRect(0,0,canvas.width,canvas.height);if(!calm&&body.dataset.screen==="welcome"){ctx.fillStyle="rgba(255,249,231,.62)";for(const f of flakes){f.y=(f.y+f.s/1000)%1;f.x=(f.x+.00009)%1;ctx.beginPath();ctx.arc(f.x*canvas.width,f.y*canvas.height,f.r,0,Math.PI*2);ctx.fill();}}}requestAnimationFrame(snow)}snow();
 setTimeout(()=>{body.classList.remove("is-intro");body.classList.add("is-ready");size()},2900);
 let track=0;const audio=new Audio();audio.preload="none";audio.volume=.6;
 function load(){audio.src="/music/track-"+String(track+1).padStart(2,"0")+".mp3"}load();
 const paint=()=>{$("player").classList.toggle("is-playing",!audio.paused);$("playBtn").setAttribute("aria-pressed",String(!audio.paused))};
 audio.addEventListener("play",paint);audio.addEventListener("pause",paint);audio.addEventListener("ended",()=>skip(1,true));
 function play(){audio.play().catch(()=>{$("playerNote").textContent="Tap to play music.";$("playerNote").classList.add("is-shown")})}
 function skip(d,force=false){let playing=force||!audio.paused;track=(track+d+8)%8;load();if(playing)play()}
 $("playBtn").onclick=()=>audio.paused?play():audio.pause();$("prevTrack").onclick=()=>skip(-1);$("nextTrack").onclick=()=>skip(1);
 $("volRange").oninput=e=>{audio.volume=Number(e.target.value)/100};$("muteBtn").onclick=()=>{audio.muted=!audio.muted;$("vol").classList.toggle("is-muted",audio.muted);$("muteBtn").setAttribute("aria-pressed",String(audio.muted))};
 function open(){welcome.hidden=true;welcome.classList.remove("is-active");access.hidden=false;access.classList.add("is-active");body.dataset.screen="access";syncCalm();$("accTitle").focus()}
 $("ctaBegin").onclick=()=>{open();if(personal){$("accCode").value=personal;personal="";login()}else $("accCode").focus()};
 $("accShow").onclick=()=>{const el=$("accCode");el.type=el.type==="password"?"text":"password";$("accShow").textContent=el.type==="password"?"Show":"Hide"};
 let busy=false;
 async function login(){if(busy)return;const input=$("accCode"),code=input.value.trim().replace(/[\s-]/g,"").toLowerCase();$("accMsg").hidden=true;
  if(!/^[a-f0-9]{64}$/.test(code)){error("Please enter your personal access code.");return}
  busy=true;$("accSubmit").disabled=true;$("accChecking").hidden=false;$("accFormWrap").hidden=true;
  try{const r=await fetch("/__dc/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code}),credentials:"same-origin",cache:"no-store"});
  if(!r.ok){error(r.status===401?"This code isn't valid. Please check your personal invitation.":"Unable to connect. Please try again or contact your teacher.");return}
  location.replace("/?enter=1#access="+encodeURIComponent(code)+"&dc_enter=1");
  }catch{error("Unable to connect. Please try again.")}finally{busy=false;$("accSubmit").disabled=false;$("accChecking").hidden=true;$("accFormWrap").hidden=false}
 }
 function error(msg){$("accMsg").textContent=msg;$("accMsg").hidden=false;}
 $("accForm").onsubmit=e=>{e.preventDefault();login()};
})();
