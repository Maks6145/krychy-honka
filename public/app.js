const socket=io();const $=id=>document.getElementById(id);const show=id=>$(id).classList.remove('hidden');const hide=id=>$(id).classList.add('hidden');
let room='',role='',stream=null,ctx=null,analyser=null,raf=0,running=false,lastSend=0,myName='',clockTick=null,endsAt=0,carList=[],selectedCar=null;
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
// 50 distinct Formula-style liveries: 10 chassis silhouettes x 5 aero packages.
// Each car gets its own body proportions, sidepods, wings, cockpit, stripe and sponsor marks.
function carSvg(c){
 const id=Number(c.carId||c.id||1), color=c.color||'#ef4444', n=c.number||id;
 const shape=(id-1)%10, kit=Math.floor((id-1)/10);
 const accents=['#f8fafc','#111827','#facc15','#38bdf8','#fb923c'];
 const accent=accents[(id*2+kit)%accents.length];
 const bodies=[
  'M22 72 L28 58 Q38 51 57 49 L78 30 Q91 20 117 22 L146 27 Q160 31 174 49 L203 54 L218 64 L216 75 L22 78Z',
  'M18 72 L27 58 Q43 51 69 49 L91 29 Q105 19 132 23 L159 31 L180 51 L213 57 L224 68 L220 77 L18 78Z',
  'M18 71 L25 58 L53 52 L74 39 Q90 31 116 31 L152 34 Q168 39 184 54 L216 59 L226 69 L222 78 L18 78Z',
  'M20 72 L27 57 L61 51 L81 31 Q94 22 121 24 L153 30 L176 51 L211 56 L224 67 L220 78 L20 78Z',
  'M17 72 L25 59 L54 52 L76 34 Q94 22 127 26 L157 31 L183 53 L216 58 L227 68 L223 78 L17 78Z',
  'M20 72 L27 57 L62 51 L83 37 Q100 28 129 29 L158 34 L181 52 L212 57 L224 68 L220 78 L20 78Z',
  'M16 72 L24 58 L54 51 L74 29 Q89 18 119 22 L151 29 L178 50 L214 57 L227 68 L222 78 L16 78Z',
  'M21 72 L28 58 L57 52 L79 35 Q93 27 119 28 L151 33 L178 52 L211 57 L225 68 L221 78 L21 78Z',
  'M18 72 L26 58 L57 50 L80 27 Q98 17 130 23 L161 31 L184 52 L216 58 L227 68 L223 78 L18 78Z',
  'M19 72 L26 58 L55 52 L75 34 Q91 25 118 27 L149 31 L174 51 L212 57 L224 68 L220 78 L19 78Z'
 ];
 const roofs=[
  'M76 49 L94 29 Q105 21 125 24 L151 31 L166 49Z',
  'M68 49 L92 27 Q106 19 132 24 L163 34 L178 50Z',
  'M77 50 L96 35 Q111 29 135 32 L161 39 L176 52Z',
  'M72 50 L91 30 Q106 22 128 26 L158 34 L175 51Z',
  'M73 50 L96 27 Q111 21 137 27 L166 39 L181 52Z'
 ];
 const spoilers=[
  '<path d="M27 55 L12 49 L12 45 L34 49 L40 54Z"/>',
  '<path d="M26 54 L8 48 L8 43 L36 48 L42 54Z"/><path d="M17 46V56"/>',
  '<path d="M28 54 L14 50 L14 46 L37 49Z"/>',
  '<path d="M27 53 L9 47 L9 42 L38 48 L43 54Z"/><path d="M12 44H35"/>',
  '<path d="M28 54 L15 51 L15 47 L39 49Z"/>'
 ];
 const skirt=kit===0?'':`<path d="M${48-kit} 75 L${190+kit} 75 L${185+kit} 79 L${50-kit} 79Z" fill="#111827"/>`;
 const stripe=kit===0?'':`<path d="M${70+kit*2} 55 L${194-kit} 65 L${198-kit} 69 L${66+kit*2} 60Z" fill="${accent}" opacity=".9"/>`;
 const scoop=kit===2||kit===4?'<path d="M112 28 L127 25 L138 29 L116 31Z" fill="#111827"/>':'';
 const wheel=(x)=>`<circle cx="${x}" cy="69" r="14" fill="#090d14" stroke="#9ca3af" stroke-width="2"/><circle cx="${x}" cy="69" r="7" fill="#aab4c3"/><circle cx="${x}" cy="69" r="3" fill="#252d3a"/>`;
 const windows=`<path d="${roofs[shape%5]}" fill="#101d2d" stroke="#dbeafe" stroke-width="1.4"/><path d="M${111+shape%4} 26 L${116+shape%4} 49" stroke="#dbeafe" stroke-width="1" opacity=".8"/>`;
 const sideDecal=`<path d="M${94+kit*3} 57h24v3H${94+kit*3}z" fill="${accent}"/><text x="145" y="62" font-size="9" font-weight="900" fill="#fff">${n}</text>`;
 const headlight='<path d="M203 57l12 3-2 5-13-2Z" fill="#fff4c2"/>';
 const taillight='<path d="M24 59l8 1-2 6-8-1Z" fill="#ff3158"/>';
 return `<svg class="streetcar" viewBox="0 0 240 100" role="img" aria-label="Street racer ${n}"><g stroke="#0a0d13" stroke-width="2" stroke-linejoin="round"><path d="${bodies[shape]}" fill="${color}"/><path d="M28 59 L${shape%2?54:61} 53 L${shape%2?67:75} 55 L58 63 L29 66Z" fill="${accent}" opacity=".8"/>${windows}<path d="M35 66 L205 66 L214 71 L34 73Z" fill="#111827" opacity=".8"/>${skirt}${stripe}${scoop}${spoilers[kit]}${wheel(65)}${wheel(184)}${sideDecal}${headlight}${taillight}</g><path d="M42 49L${shape%2?68:78} 45" stroke="#fff" stroke-width="1.4" opacity=".7"/><path d="M91 77H155" stroke="${accent}" stroke-width="2" opacity=".8"/></svg>`;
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