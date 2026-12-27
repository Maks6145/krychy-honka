const socket=io();
const $=id=>document.getElementById(id);
let room="", role="", audioCtx=null, analyser=null, stream=null, raf=0, running=false, scores=[];
const show=id=>$(id).classList.remove("hidden"), hide=id=>$(id).classList.add("hidden");
$("hostBtn").onclick=()=>socket.emit("create-room",{name:"КРИЧИ — ГОНКА"});
$("joinBtn").onclick=()=>show("joinForm");
$("joinSubmit").onclick=()=>socket.emit("join-room",{room:$("roomInput").value,name:$("nameInput").value});
$("startBtn").onclick=()=>socket.emit("start-race");
$("stopBtn").onclick=()=>socket.emit("stop-race");
socket.on("room-created",d=>{room=d.id;role="host";hide("home");show("host");$("roomCode").textContent=room;const url=location.origin+"?room="+room;$("qr").innerHTML='<img alt="QR-код" src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data='+encodeURIComponent(url)+'">';});
socket.on("joined",d=>{room=d.room;role="player";hide("home");show("player");$("playerName").textContent=d.name;$("playerStatus").textContent=d.started?"Гонка вже триває":"Очікуємо старту ведучого…";});
socket.on("join-error",m=>$("error").textContent=m);
socket.on("players",list=>{$("playerCount").textContent="Гравців: "+list.length;$("hostPlayers").innerHTML=list.map(p=>'<span class="player-chip">'+esc(p.name)+'</span>').join("")||"Поки нікого немає";});
socket.on("race-started",()=>{running=true;$("playerStatus").textContent="ГОНКА ПОЧАЛАСЯ! КРИЧИ!";show("stopBtn");});
socket.on("race-stopped",()=>{running=false;$("playerStatus").textContent="Гонку завершено!";hide("stopBtn");stopMic();});
socket.on("room-closed",()=>{alert("Ведучий завершив кімнату.");location.reload();});
socket.on("leaderboard",list=>{scores=list;render(list);});
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function render(list){$("ranking").innerHTML=list.length?list.map((p,i)=>'<div class="rank"><b>'+(i+1)+'. '+esc(p.name)+'</b><span>'+p.score+' очок</span></div>').join(""):"Очікуємо учасників…";const html=list.map((p,i)=>'<div class="lane"><div class="lanehead"><b>'+esc(p.name)+'</b><span>'+p.score+'</span></div><div class="track"><span class="car" style="left:'+Math.min(90,p.score/Math.max(1,...list.map(x=>x.score))*90)+'%">🏎️</span></div></div>').join("");$("hostBoard").innerHTML=html;$("playerBoard").innerHTML=html;}
$("micBtn").onclick=async()=>{try{stream=await navigator.mediaDevices.getUserMedia({audio:true});audioCtx=new(window.AudioContext||window.webkitAudioContext)();analyser=audioCtx.createAnalyser();analyser.fftSize=512;audioCtx.createMediaStreamSource(stream).connect(analyser);show("micBtn");$("micBtn").textContent="МІКРОФОН УВІМКНЕНО";tick();}catch(e){$("playerStatus").textContent="Не вдалося отримати доступ до мікрофона. Дозволь його в налаштуваннях браузера.";}}
function tick(){if(!analyser)return;const data=new Uint8Array(analyser.fftSize);analyser.getByteTimeDomainData(data);let sum=0;for(const x of data){const n=(x-128)/128;sum+=n*n;}const rms=Math.sqrt(sum/data.length);const level=Math.max(0,Math.min(1,(rms-.015)*8));$("meterFill").style.width=(level*100)+"%";if(running&&level>.035)socket.emit("volume",level);raf=requestAnimationFrame(tick);}
function stopMic(){cancelAnimationFrame(raf);if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;analyser=null;}
const params=new URLSearchParams(location.search);if(params.get("room")){$("roomInput").value=params.get("room");show("joinForm");}
window.addEventListener("beforeunload",stopMic);