const socket=io();const $=id=>document.getElementById(id);const show=id=>$(id).classList.remove('hidden');const hide=id=>$(id).classList.add('hidden');
let room='',role='',stream=null,ctx=null,analyser=null,raf=0,running=false,lastSend=0,myName='',clockTick=null,endsAt=0,carList=[],selectedCar=null;
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const CAR_SHAPES=[
'<path d="M8 34 L24 30 L39 15 L91 15 L108 29 L150 33 L145 46 L15 46Z"/>',
'<path d="M5 36 L28 34 L45 12 L83 9 L111 28 L155 35 L150 48 L8 48Z"/>',
'<path d="M10 32 L36 28 L50 18 L97 18 L119 31 L149 32 L142 45 L18 45Z"/>',
'<path d="M6 35 L20 31 L32 20 L102 12 L125 30 L154 34 L148 47 L12 47Z"/>',
'<path d="M9 34 L31 32 L42 11 L88 11 L102 24 L151 33 L146 46 L13 46Z"/>',
'<path d="M4 36 L26 30 L42 17 L94 17 L116 26 L156 35 L150 48 L8 48Z"/>',
'<path d="M8 33 L26 29 L47 13 L89 13 L105 29 L151 32 L145 46 L15 46Z"/>',
'<path d="M5 35 L32 32 L44 19 L100 10 L118 29 L155 34 L148 47 L10 47Z"/>',
'<path d="M8 34 L25 31 L42 14 L96 14 L113 29 L151 33 L145 47 L13 47Z"/>',
'<path d="M6 36 L27 32 L39 18 L92 18 L110 27 L154 35 L149 48 L9 48Z"/>'
];
function carSvg(c){
 const id=Number(c.carId||c.id||1),color=c.color||'#ef4444',n=c.number||id;
 const shape=(id-1)%10,kit=Math.floor((id-1)/10);
 const noses=[
 '<path d="M8 34 L2 32 L2 39 L13 40"/>',
 '<path d="M8 34 L1 29 L4 41 L14 42"/>',
 '<path d="M8 34 L0 34 L7 43 L15 43"/>',
 '<path d="M8 34 L2 27 L2 42 L15 43"/>',
 '<path d="M8 34 L0 31 L5 45 L16 44"/>'
 ];
 const wings=[
 '<path d="M5 24h25v5H5z M132 24h23v5h-23z"/>',
 '<path d="M4 21h31v4H4z M129 21h28v4h-28z"/>',
 '<path d="M3 25h28v3H3z M133 25h24v3h-24z"/>',
 '<path d="M4 19h35v5H4z M125 19h32v5h-32z"/>',
 '<path d="M3 23h33v4H3z M127 23h30v4h-30z"/>'
 ];
 const stripe=[
 '<path d="M44 19 L105 19 L118 24 L38 24Z" fill="#fff" opacity=".9"/>',
 '<path d="M42 28 L117 28 L122 32 L37 32Z" fill="#111827" opacity=".8"/>',
 '<path d="M51 15 L62 15 L49 44 L38 44Z" fill="#fff" opacity=".8"/>',
 '<path d="M83 15 L94 15 L111 44 L98 44Z" fill="#111827" opacity=".75"/>',
 '<path d="M40 22 L115 22 L115 26 L40 26Z" fill="#facc15"/>'
 ];
 return '<svg class="f1car" viewBox="0 0 160 58" role="img" aria-label="'+esc(c.model||'Болід')+' №'+n+'">'+
 '<g fill="'+color+'" stroke="#e5e7eb" stroke-width="1.4" stroke-linejoin="round">'+CAR_SHAPES[shape]+'</g>'+
 '<g fill="'+color+'" stroke="#e5e7eb" stroke-width="1.2">'+wings[kit]+'</g>'+
 '<path d="M58 18 L67 7 L91 7 L101 19Z" fill="#111827" stroke="#cbd5e1" stroke-width="1.5"/>'+
 '<path d="M70 11h16l5 6H65Z" fill="#6dd5ff" opacity=".85"/>'+stripe[kit]+noses[kit]+
 '<circle cx="29" cy="45" r="8" fill="#070a12" stroke="#9ca3af" stroke-width="2"/><circle cx="126" cy="45" r="8" fill="#070a12" stroke="#9ca3af" stroke-width="2"/>'+
 '<text x="80" y="39" text-anchor="middle" font-size="10" font-weight="900" fill="#fff" stroke="#111827" stroke-width=".5">'+n+'</text></svg>';
}
$('hostBtn').onclick=()=>socket.emit('create-room');$('joinBtn').onclick=()=>{show('joinForm');socket.emit('get-cars');};$('joinSubmit').onclick=()=>socket.emit('join-room',{room:$('roomInput').value,name:$('nameInput').value,carId:$('carSelect').value});$('startBtn').onclick=()=>socket.emit('start-race');$('stopBtn').onclick=()=>socket.emit('stop-race');$('micLobbyBtn').onclick=startMic;
socket.emit('get-cars');
socket.on('cars-list',cars=>{carList=cars;$('carSelect').innerHTML=cars.map(c=>'<option value="'+c.id+'">№'+c.number+' · '+esc(c.model)+' — '+esc(c.team)+'</option>').join('');updateCarPreview();});
$('carSelect').onchange=updateCarPreview;
function updateCarPreview(){const c=carList.find(x=>x.id===Number($('carSelect').value))||carList[0];if(!c)return;selectedCar=c;$('carPreview').innerHTML=carSvg(c)+' <b>№'+c.number+' · '+esc(c.team)+'</b>'; }
socket.on('room-created',d=>{room=d.id;role='host';hide('home');show('host');$('roomCode').textContent=room;const url=location.origin+'/?room='+room;$('qr').innerHTML='<img alt="QR-код" src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data='+encodeURIComponent(url)+'">';});
socket.on('joined',d=>{room=d.room;role='player';myName=d.name;hide('home');show('player');$('playerName').textContent=d.name;const c=carList.find(x=>x.id===Number($('carSelect').value));if(c)$('selectedCarPreview').innerHTML=carSvg(c)+' <b>№'+c.number+' · '+esc(c.team)+'</b>';});
socket.on('join-error',m=>$('error').textContent=m);
socket.on('players',list=>{$('playerCount').textContent='Пілотів: '+list.length+' / 50';$('hostPlayers').innerHTML=list.map(p=>'<span class="player-chip">'+carSvg(p)+' №'+p.number+' '+esc(p.name)+' · '+esc(p.model||p.team)+'</span>').join('')||'Поки нікого немає';$('startBtn').disabled=!list.length||running;});
socket.on('race-started',d=>{running=true;endsAt=Date.now()+(d.duration||300000);hide('host');hide('player');hide('results');show('raceScreen');$('raceTitle').textContent='ЗАЇЗД · 5 ХВИЛИН · 50 ПІЛОТІВ';$('raceMessage').textContent='ТРИМАЙ ГАЗ!';if(role==='host')show('stopBtn');$('micRaceStatus').textContent=role==='player'?(analyser?'🎙 МІКРОФОН УВІМКНЕНО':'⚠️ УВІМКНИ МІКРОФОН'):'КОНТРОЛЬ ГОНОК';startClock();});
socket.on('race-state',d=>{render(d.players||[]);if(d.started)running=true;});
socket.on('race-finished',d=>{running=false;clearInterval(clockTick);$('clock').textContent='00:00';$('raceMessage').textContent='ФІНІШ!';showPodium(d.top||[]);if(role==='host'){hide('stopBtn');show('host');$('startBtn').disabled=false;}});
socket.on('room-closed',()=>{stopMic();alert('Ведучий завершив кімнату.');location.reload();});
function startClock(){clearInterval(clockTick);const tick=()=>{const left=Math.max(0,endsAt-Date.now());const sec=Math.ceil(left/1000);$('clock').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');};tick();clockTick=setInterval(tick,200);}
function render(list){const html=list.map(p=>'<div class="lane"><div class="lanehead"><b>№'+p.number+' '+esc(p.name)+'</b><small>'+esc(p.team||'FORMULA GP')+' · '+Math.round(p.progress)+'%</small></div><div class="track"><span class="car" style="left:'+Math.min(100,p.progress)+'%">'+carSvg(p)+'</span></div></div>').join('');$('raceBoard').innerHTML=html;$('raceBoard').style.setProperty('--player-count',list.length);const mine=list.find(p=>p.id===socket.id);if(mine)$('raceMyProgress').textContent='Твій прогрес: '+Math.round(mine.progress)+'%';$('ranking').innerHTML=list.length?list.map((p,i)=>'<div class="rank"><b>'+(i+1)+'. №'+p.number+' '+esc(p.name)+' · '+esc(p.team)+'</b><span>'+Math.round(p.progress)+'%</span></div>').join(''):'Очікуємо пілотів…';}
function showPodium(top){$('podium').innerHTML=top.length?'<h2>🏆 ПОДІУМ FORMULA GP</h2><div class="podium-row">'+top.map((p,i)=>'<div class="podium-place place-'+(i+1)+'"><div class="medal">'+['🥇','🥈','🥉'][i]+'</div><div class="podium-car">🏎️</div><b>'+esc(p.name)+'</b><small>№'+p.number+' · '+esc(p.team)+' · '+Math.round(p.progress)+'%</small></div>').join('')+'</div>':'<h2>🏁 Гонку завершено</h2><p>Дякуємо всім пілотам!</p>';show('podium');$('raceMessage').textContent='ВІТАЄМО ПЕРЕМОЖЦІВ!';}
async function startMic(){try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:false}});ctx=new(window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')await ctx.resume();analyser=ctx.createAnalyser();analyser.fftSize=512;ctx.createMediaStreamSource(stream).connect(analyser);$('micLobbyBtn').textContent='🎙 МІКРОФОН УВІМКНЕНО';$('micLobbyBtn').disabled=true;$('micStatus').textContent='Мікрофон готовий. Можеш перевірити голос до старту!';$('micRaceStatus').textContent='🎙 МІКРОФОН УВІМКНЕНО — МОЖНА КРИЧАТИ';tick();}catch(e){$('playerStatus').textContent='Не вдалося ввімкнути мікрофон. Дозволь доступ у браузері та спробуй ще раз.';}}
function tick(){if(!analyser)return;const data=new Uint8Array(analyser.fftSize);analyser.getByteTimeDomainData(data);let sum=0;for(const x of data){const n=(x-128)/128;sum+=n*n;}const rms=Math.sqrt(sum/data.length);const level=Math.max(0,Math.min(1,(rms-.012)*9));$('meterFillLobby').style.width=level*100+'%';const now=Date.now();if(running&&role==='player'&&level>.035&&now-lastSend>180){socket.emit('volume',level);lastSend=now;}raf=requestAnimationFrame(tick);}
function stopMic(){cancelAnimationFrame(raf);if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;analyser=null;if(ctx){ctx.close();ctx=null;}}
const params=new URLSearchParams(location.search);if(params.get('room')){$('roomInput').value=params.get('room');show('joinForm');socket.emit('get-cars');}
window.addEventListener('beforeunload',stopMic);