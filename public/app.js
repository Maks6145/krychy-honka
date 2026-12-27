const socket=io();const $=id=>document.getElementById(id);const show=id=>$(id).classList.remove('hidden');const hide=id=>$(id).classList.add('hidden');
let room='',role='',stream=null,ctx=null,analyser=null,raf=0,running=false,lastSend=0,myName='',clockTick=null,endsAt=0,carList=[],selectedCar=null;
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
// 50 distinct Formula-style liveries: 10 chassis silhouettes x 5 aero packages.
// Each car gets its own body proportions, sidepods, wings, cockpit, stripe and sponsor marks.
function carSvg(c){
 const id=Number(c.carId||c.id||1);
 const src='/cars/car'+String(id).padStart(2,'0')+'.png';
 return `<img class="streetcar" src="${src}" alt="Авто №${id}" loading="lazy">`;
}
$('hostBtn').onclick=()=>socket.emit('create-room');$('joinBtn').onclick=()=>{show('joinForm');socket.emit('get-cars');};$('joinSubmit').onclick=()=>socket.emit('join-room',{room:$('roomInput').value,name:$('nameInput').value,carId:$('carSelect').value});$('startBtn').onclick=()=>socket.emit('start-race');$('stopBtn').onclick=()=>socket.emit('stop-race');$('micLobbyBtn').onclick=startMic;
socket.emit('get-cars');
socket.on('cars-list',cars=>{carList=cars;$('carSelect').innerHTML=cars.map(c=>'<option value="'+c.id+'">№'+c.number+' · '+esc(c.model)+' — '+esc(c.team)+'</option>').join('');updateCarPreview();});
$('carSelect').onchange=updateCarPreview;
function updateCarPreview(){const c=carList.find(x=>x.id===Number($('carSelect').value))||carList[0];if(!c)return;selectedCar=c;$('carPreview').innerHTML=carSvg(c)+' <b>№'+c.number+' · '+esc(c.team)+'</b>'; }
socket.on('room-created',d=>{room=d.id;role='host';hide('home');show('host');$('roomCode').textContent=room;const url=location.origin+'/?room='+room;$('qr').innerHTML='<img alt="QR-код" src="https://api.qrserver.com/v1/create-qr-code/?size=360x360&data='+encodeURIComponent(url)+'">';});
socket.on('joined',d=>{room=d.room;role='player';myName=d.name;hide('home');show('player');$('playerName').textContent=d.name;const c=carList.find(x=>x.id===Number($('carSelect').value));if(c)$('selectedCarPreview').innerHTML=carSvg(c)+' <b>№'+c.number+' · '+esc(c.team)+'</b>';});
socket.on('join-error',m=>$('error').textContent=m);
socket.on('players',list=>{$('playerCount').textContent='Пілотів: '+list.length+' / 50';$('hostPlayers').innerHTML=list.map(p=>'<span class="player-chip">'+carSvg(p)+' №'+p.number+' '+esc(p.name)+' · '+esc(p.model||p.team)+'</span>').join('')||'Поки нікого немає';$('startBtn').disabled=!list.length||running;});
socket.on('race-started',d=>{running=true;endsAt=Date.now()+(d.duration||300000);hide('host');hide('player');show('raceScreen');$('raceTitle').textContent=role==='host'?'ЗАЇЗД · LIVE':'ТВОЯ ГОНКА';$('raceMessage').textContent=role==='host'?'ПЕРШИЙ НА ФІНІШІ ЗАВЕРШУЄ ГОНКУ':'КРИЧИ — РУХАЙСЯ ДО ФІНІШУ!';if(role==='host'){show('stopBtn');show('trackShell');show('raceControls');}else{hide('stopBtn');hide('trackShell');hide('raceControls');$('raceMyProgress').classList.add('player-progress');} $('micRaceStatus').textContent=role==='player'?'🎙 МІКРОФОН АКТИВНИЙ':'КОНТРОЛЬ ГОНОК';startClock();});
socket.on('race-state',d=>{render(d.players||[]);if(d.started)running=true;});
socket.on('race-finished',d=>{running=false;clearInterval(clockTick);$('clock').textContent='ФІНІШ';$('raceMessage').textContent='ФІНІШ!';showPodium(d.top||[],d.players||[]);if(role==='host'){hide('stopBtn');show('host');$('startBtn').disabled=false;}});
socket.on('room-closed',()=>{stopMic();alert('Ведучий завершив кімнату.');location.reload();});
function startClock(){clearInterval(clockTick);const tick=()=>{const left=Math.max(0,endsAt-Date.now());const sec=Math.ceil(left/1000);$('clock').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');};tick();clockTick=setInterval(tick,200);}
function render(list){const html=list.map(p=>'<div class="lane"><div class="lanehead"><b>№'+p.number+' '+esc(p.name)+'</b><small>'+esc(p.team||'FORMULA GP')+' · '+Math.round(p.progress)+'%</small></div><div class="track"><span class="car" style="left:'+Math.min(100,p.progress)+'%">'+carSvg(p)+'</span></div></div>').join('');$('raceBoard').innerHTML=html;$('raceBoard').style.setProperty('--player-count',list.length);const mine=list.find(p=>p.id===socket.id);if(mine)$('raceMyProgress').textContent='Твій прогрес: '+Math.round(mine.progress)+'%';}
function showPodium(top,players=[]){
 const medals=['🥇','🥈','🥉'];
 const first=top.length?'<h2>🏆 ТОП-3 ПІЛОТІВ</h2><div class="podium-row">'+top.map((p,i)=>'<div class="podium-place place-'+(i+1)+'"><div class="medal">'+medals[i]+'</div><div class="podium-car">'+carSvg(p)+'</div><b>'+esc(p.name)+'</b><small>№'+p.number+' · '+Math.round(p.progress)+'%</small></div>').join('')+'</div>':'<h2>🏁 Гонку завершено</h2>';
 const rest=players.length?'<h3>УСІ РЕЗУЛЬТАТИ</h3><div class="final-ranking">'+players.map((p,i)=>'<div class="rank"><b>'+(i+1)+'. '+esc(p.name)+' <small>№'+p.number+'</small></b><strong>'+Math.round(p.progress)+'%</strong></div>').join('')+'</div>':'';
 $('podium').innerHTML=first+rest;show('podium');$('raceMessage').textContent='ВІТАЄМО ПЕРЕМОЖЦЯ!';
}
async function startMic(){try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:false}});ctx=new(window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')await ctx.resume();analyser=ctx.createAnalyser();analyser.fftSize=512;ctx.createMediaStreamSource(stream).connect(analyser);$('micLobbyBtn').textContent='🎙 МІКРОФОН УВІМКНЕНО';$('micLobbyBtn').disabled=true;$('micStatus').textContent='Мікрофон готовий. Можеш перевірити голос до старту!';$('micRaceStatus').textContent='🎙 МІКРОФОН УВІМКНЕНО — МОЖНА КРИЧАТИ';tick();}catch(e){$('playerStatus').textContent='Не вдалося ввімкнути мікрофон. Дозволь доступ у браузері та спробуй ще раз.';}}
function tick(){if(!analyser)return;const data=new Uint8Array(analyser.fftSize);analyser.getByteTimeDomainData(data);let sum=0;for(const x of data){const n=(x-128)/128;sum+=n*n;}const rms=Math.sqrt(sum/data.length);const level=Math.max(0,Math.min(1,(rms-.0035)*24));$('meterFillLobby').style.width=level*100+'%';const now=Date.now();if(running&&role==='player'&&level>.012&&now-lastSend>145){socket.emit('volume',level);lastSend=now;}raf=requestAnimationFrame(tick);}
function stopMic(){cancelAnimationFrame(raf);if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;analyser=null;if(ctx){ctx.close();ctx=null;}}
const params=new URLSearchParams(location.search);if(params.get('room')){$('roomInput').value=params.get('room');show('joinForm');socket.emit('get-cars');}
window.addEventListener('beforeunload',stopMic);