const socket=io();const $=id=>document.getElementById(id);const show=id=>$(id).classList.remove('hidden');const hide=id=>$(id).classList.add('hidden');
let room='',role='',stream=null,ctx=null,analyser=null,raf=0,running=false,lastSend=0,myName='',clockTick=null,endsAt=0,carList=[],selectedCar=null;
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
// 50 distinct Formula-style liveries: 10 chassis silhouettes x 5 aero packages.
// Each car gets its own body proportions, sidepods, wings, cockpit, stripe and sponsor marks.
function carSvg(c){
 const id=Number(c.carId||c.id||1), color=c.color||'#ef4444', n=c.number||id;
 const archetype=(id-1)%10, aero=Math.floor((id-1)/10);
 const palettes=['#f8fafc','#101827','#facc15','#38bdf8','#f97316'];
 const accent=palettes[(id*3+aero)%palettes.length];
 const noseTips=[
  'M169 40 L210 45 L169 50Z','M166 39 L214 45 L166 51Z','M173 40 L218 45 L173 50Z',
  'M163 38 L207 45 L163 52Z','M170 37 L215 45 L170 53Z','M160 40 L205 45 L160 50Z',
  'M175 41 L219 45 L175 49Z','M164 36 L211 45 L164 54Z','M168 39 L216 45 L168 51Z','M158 41 L204 45 L158 49Z'];
 const chassis=[
  'M30 31 Q49 22 75 26 L103 30 L155 34 L174 40 L174 50 L155 56 L103 60 L75 64 Q49 68 30 59Z',
  'M27 29 Q55 19 83 27 L111 32 L158 35 L171 40 L171 50 L158 55 L111 58 L83 63 Q55 71 27 61Z',
  'M34 30 L65 24 L91 28 L118 31 L164 36 L180 41 L180 49 L164 54 L118 59 L91 62 L65 66 L34 60Z',
  'M24 33 Q45 23 70 27 L100 29 L150 33 L177 39 L177 51 L150 57 L100 61 L70 63 Q45 67 24 57Z',
  'M31 28 Q60 25 82 29 L111 27 L160 35 L174 41 L174 49 L160 55 L111 63 L82 61 Q60 65 31 62Z',
  'M28 32 L56 22 L88 27 L115 32 L162 34 L182 40 L182 50 L162 56 L115 58 L88 63 L56 68 L28 58Z',
  'M36 29 Q59 22 80 26 L108 31 L151 34 L170 40 L170 50 L151 56 L108 59 L80 64 Q59 68 36 61Z',
  'M25 30 Q48 18 78 26 L106 29 L154 34 L179 40 L179 50 L154 56 L106 61 L78 64 Q48 72 25 60Z',
  'M32 32 L61 25 L90 27 L120 30 L159 34 L176 40 L176 50 L159 56 L120 60 L90 63 L61 65 L32 58Z',
  'M22 34 Q49 24 74 27 L103 31 L157 33 L173 40 L173 50 L157 57 L103 59 L74 63 Q49 66 22 56Z'];
 const sidepods=[
  'M70 25 Q94 19 119 29 L127 36 L126 54 L119 61 Q94 71 70 64Z',
  'M75 26 L119 28 L137 36 L137 54 L119 62 L75 64 L86 52 L86 38Z',
  'M64 27 Q93 16 126 30 L132 37 L132 53 L126 60 Q93 74 64 63Z',
  'M78 26 L125 31 L143 39 L143 51 L125 59 L78 64 L91 52 L91 38Z',
  'M67 28 Q101 20 130 32 L136 39 L136 51 L130 58 Q101 70 67 62Z'];
 const wings=[
  '<path d="M8 23 L43 27 L43 33 L8 30Z M8 67 L43 63 L43 57 L8 60Z"/>',
  '<path d="M4 19 L48 25 L48 32 L4 28Z M4 71 L48 65 L48 58 L4 62Z"/>',
  '<path d="M12 26 L46 29 L46 34 L12 32Z M12 64 L46 61 L46 56 L12 58Z"/>',
  '<path d="M2 22 L39 26 L39 34 L2 31Z M2 68 L39 64 L39 56 L2 59Z"/>',
  '<path d="M7 17 L51 24 L51 31 L7 27Z M7 73 L51 66 L51 59 L7 63Z"/>'
 ];
 const wheelX=[48+(archetype%3)*3,145-(archetype%4)*2];
 const wheelR=7+(archetype%3)*.6;
 const stripeY=30+(archetype%3)*2;
 const stripe=`<path d="M${64+(archetype%4)*2} ${stripeY} L${158-(archetype%3)*2} 39 L158 42 L${64+(archetype%4)*2} ${stripeY+4}Z" fill="${accent}" opacity=".95"/>`;
 const wheels=wheelX.map(x=>`<g><rect x="${x-9}" y="13" width="18" height="19" rx="5" fill="#080b12" stroke="#778397" stroke-width="1.4"/><rect x="${x-9}" y="58" width="18" height="19" rx="5" fill="#080b12" stroke="#778397" stroke-width="1.4"/><path d="M${x-5} 17h10 M${x-5} 73h10" stroke="#cbd5e1" stroke-width="1" opacity=".6"/></g>`).join('');
 const cockpitX=94+(archetype%5)*3;
 const cockpit=`<path d="M${cockpitX-13} 31 Q${cockpitX} ${18+(archetype%3)*2} ${cockpitX+15} 31 L${cockpitX+20} 59 Q${cockpitX} 70 ${cockpitX-14} 59Z" fill="#07111f" stroke="#dbeafe" stroke-width="1.5"/><path d="M${cockpitX-7} 32 Q${cockpitX} 25 ${cockpitX+8} 32 L${cockpitX+11} 43 L${cockpitX-9} 43Z" fill="#67d9ff" opacity=".8"/>`;
 const vents=Array.from({length:1+(id%3)},(_,j)=>`<path d="M${112+j*7} 29l4 4 M${112+j*7} 61l4-4" stroke="#101827" stroke-width="2"/>`).join('');
 const decals=`<path d="M${54+(id%8)} 34h12v3H${54+(id%8)}z M${54+(id%8)} 53h12v3H${54+(id%8)}z" fill="${accent}"/><text x="${120+(id%4)*3}" y="49" font-size="10" font-weight="900" text-anchor="middle" fill="#fff">${n}</text>`;
 return `<svg class="f1car" viewBox="0 0 220 90" role="img" aria-label="${esc(c.model||'Болід')} №${n}"><g fill="#070b12" stroke="#aab4c5" stroke-width="1.1">${wheels}${wings[aero]}</g><path d="${chassis[archetype]}" fill="${color}" stroke="#f8fafc" stroke-width="1.6" stroke-linejoin="round"/><path d="${noseTips[archetype]}" fill="${color}" stroke="#f8fafc" stroke-width="1.2"/><path d="${sidepods[aero]}" fill="${color}" stroke="#dbeafe" stroke-width="1.1"/>${stripe}${cockpit}${vents}${decals}<path d="M16 45h24 M177 45h29" stroke="${accent}" stroke-width="2.5" opacity=".9"/></svg>`;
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
function tick(){if(!analyser)return;const data=new Uint8Array(analyser.fftSize);analyser.getByteTimeDomainData(data);let sum=0;for(const x of data){const n=(x-128)/128;sum+=n*n;}const rms=Math.sqrt(sum/data.length);const level=Math.max(0,Math.min(1,(rms-.0035)*24));$('meterFillLobby').style.width=level*100+'%';const now=Date.now();if(running&&role==='player'&&level>.012&&now-lastSend>145){socket.emit('volume',level);lastSend=now;}raf=requestAnimationFrame(tick);}
function stopMic(){cancelAnimationFrame(raf);if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;analyser=null;if(ctx){ctx.close();ctx=null;}}
const params=new URLSearchParams(location.search);if(params.get('room')){$('roomInput').value=params.get('room');show('joinForm');socket.emit('get-cars');}
window.addEventListener('beforeunload',stopMic);