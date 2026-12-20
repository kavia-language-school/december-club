const API = "https://script.google.com/macros/s/AKfycbxs_dQC_O5PebsyeK9j4cLFokCXheEB18bWWjj9RImW2xez9sAhNw8OH4BsDqSA4K2NCw/exec";
const enc = new TextEncoder(), COOKIE = "__Host-dc_session", TTL = 4*60*60;
const PUB = new Set(["/gate.js","/christmas-desktop.jpeg","/christmas-loop.mp4","/invitation-background.jpg","/vinyl.png",...Array.from({length:8},(_,i)=>"/music/track-"+String(i+1).padStart(2,"0")+".mp3")]);
const font=/^\/fonts\/(?:cinzel|playfair-display|cormorant-garamond)-latin-(?:400|500|600)-(?:normal|italic)\.woff2$/;
const isPublic=p=>PUB.has(p)||font.test(p);
const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
function un64(s){if(!/^[A-Za-z0-9_-]+$/.test(s))throw Error("bad encoding");return Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0))}
const common = {"Cache-Control":"private, no-store, max-age=0","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow","X-Frame-Options":"DENY"};
const reply=(body,status=200,h={})=>new Response(body,{status,headers:{...common,...h}});
const json=(o,status=200,h={})=>reply(JSON.stringify(o),status,{"Content-Type":"application/json",...h});
const key=env=>crypto.subtle.importKey("raw",enc.encode(env.SESSION_SECRET),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);
const configured=env=>typeof env.SESSION_SECRET==="string"&&env.SESSION_SECRET.length>=32;
const cookie=(v,clear=false)=>COOKIE+"="+v+"; Path=/; Secure; HttpOnly; SameSite=Strict"+(clear?"; Max-Age=0":"");
async function issue(env){const p=String(Math.floor(Date.now()/1000)+TTL)+"."+b64(crypto.getRandomValues(new Uint8Array(18)));return p+"."+b64(await crypto.subtle.sign("HMAC",await key(env),enc.encode(p)))}
async function authorized(req,env){
 if(!configured(env))return false;
 const c=(req.headers.get("Cookie")||"").split(";").map(s=>s.trim()).find(s=>s.startsWith(COOKIE+"="));
 if(!c)return false;const value=c.slice(COOKIE.length+1);if(value.length>256)return false;
 const [exp,nonce,sig,...rest]=value.split(".");if(rest.length||!/^\d{10}$/.test(exp)||!/^[\w-]{24}$/.test(nonce||"")||!/^[\w-]{43}$/.test(sig||""))return false;
 const now=Math.floor(Date.now()/1000);if(+exp<=now||+exp>now+TTL)return false;
 try{return await crypto.subtle.verify("HMAC",await key(env),un64(sig),enc.encode(exp+"."+nonce))}catch{return false}
}
function sameOrigin(req,url){return req.headers.get("Origin")===url.origin}
async function bounded(req){const reader=req.body?.getReader();if(!reader)throw Error("no body");let out="",n=0;const decoder=new TextDecoder();while(true){const{done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>1024){await reader.cancel();throw Error("too long")}out+=decoder.decode(value,{stream:true})}return JSON.parse(out+decoder.decode())}
async function login(req,env,url){
 if(req.method!=="POST"||!sameOrigin(req,url)||!/^application\/json(?:;|$)/i.test(req.headers.get("Content-Type")||""))return json({success:false},403);
 if(!configured(env))return json({success:false},503);
 let code;try{code=(await bounded(req)).code}catch{return json({success:false},400)}
 if(typeof code!=="string"||!/^[a-f0-9]{64}$/.test(code))return json({success:false},401);
 let r,d;try{r=await fetch(API,{method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8"},body:JSON.stringify({action:"login",token:code}),redirect:"follow"});d=await r.json()}catch{return json({success:false},503)}
 if(!r.ok||d.success!==true||typeof d.studentId!=="string")return json({success:false},401)
 return json({success:true},200,{"Set-Cookie":cookie(await issue(env))});
}
function span(range,size){
 const m=/^bytes=(\d*)-(\d*)$/.exec(range);if(!m||(!m[1]&&!m[2])||!size)return null;
 let a,b;if(!m[1]){const n=Number(m[2]);if(!Number.isSafeInteger(n)||n<=0)return null;a=Math.max(0,size-n);b=size-1}else{a=Number(m[1]);b=m[2]?Math.min(Number(m[2]),size-1):size-1}
 return Number.isSafeInteger(a)&&Number.isSafeInteger(b)&&a>=0&&a<size&&b>=a?[a,b]:null
}
async function asset(req,env,path,root=false){
 const u=new URL(req.url);u.pathname=path;u.search="";u.hash="";
 const headers=new Headers(req.headers);for(const k of ["Cookie","Authorization","Range","If-Range","If-None-Match","If-Modified-Since","Accept-Encoding"])headers.delete(k);
 const r=await env.ASSETS.fetch(new Request(u,{method:req.method,headers}));
 const h=new Headers(r.headers);for(const [k,v] of Object.entries(common))h.set(k,v);h.delete("Set-Cookie");h.delete("ETag");
 if(root||path==="/gate.html"||path==="/index.html")h.set("Content-Type","text/html; charset=utf-8");
 if(r.status===200&&req.method==="GET"&&req.headers.has("Range")&&/\.(mp4|mp3)$/i.test(path)){
   const data=await r.arrayBuffer(),size=data.byteLength,part=span(req.headers.get("Range"),size);h.delete("Content-Encoding");h.set("Accept-Ranges","bytes");
   if(!part){h.set("Content-Range","bytes */"+size);h.set("Content-Length","0");return new Response(null,{status:416,headers:h})}
   const [a,b]=part;h.set("Content-Range",`bytes ${a}-${b}/${size}`);h.set("Content-Length",String(b-a+1));return new Response(data.slice(a,b+1),{status:206,headers:h})
 }
 if(/\.(mp4|mp3)$/i.test(path))h.set("Accept-Ranges","bytes");
 // Prevent an asset redirect from creating an unreviewed alternate public URL.
 if(r.status>=300&&r.status<400)return reply("Not found",404);
 return new Response(r.body,{status:r.status,headers:h});
}
export default {async fetch(req,env){
 try{
 const url=new URL(req.url),p=url.pathname;
 if(p==="/__dc/login")return login(req,env,url);
 if(p==="/__dc/logout"){if(req.method!=="POST"||!sameOrigin(req,url))return reply("Forbidden",403);return reply(null,303,{"Location":"/","Set-Cookie":cookie("",true)})}
 if(req.method!=="GET"&&req.method!=="HEAD")return reply("Method not allowed",405);
 const auth=await authorized(req,env);
 if(p==="/"||p==="/index.html")return asset(req,env,auth?"/index.html":"/gate.html",true);
 if(isPublic(p))return asset(req,env,p);
 if(!auth)return reply("Personal invitation required",401);
 return asset(req,env,p);
 }catch{return reply("Service temporarily unavailable",503)}
}};
