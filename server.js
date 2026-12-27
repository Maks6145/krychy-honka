const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const crypto = require('crypto');
const path = require('path');
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: false }, maxHttpBufferSize: 1e4 });
app.use(express.static(path.join(__dirname, 'public')));
const rooms = new Map();
const CARS = [
  {emoji:'🏎️',team:'SCUDERIA ROSSA',color:'#ef4444'},
  {emoji:'🏎️',team:'NEON GP',color:'#22d3ee'},
  {emoji:'🏎️',team:'VOLT RACING',color:'#a3e635'},
  {emoji:'🏎️',team:'PURPLE SPEED',color:'#c084fc'},
  {emoji:'🏎️',team:'GOLDEN ARROW',color:'#fbbf24'},
  {emoji:'🏎️',team:'PINK PANTHER',color:'#f472b6'},
  {emoji:'🏎️',team:'MIDNIGHT',color:'#94a3b8'},
  {emoji:'🏎️',team:'ORANGE STORM',color:'#fb923c'},
  {emoji:'🏎️',team:'ICE WOLF',color:'#60a5fa'},
  {emoji:'🏎️',team:'GREEN LIGHT',color:'#4ade80'},
  {emoji:'🏎️',team:'WHITE COMET',color:'#e5e7eb'},
  {emoji:'🏎️',team:'FIREBIRD',color:'#f87171'}
];
const ROOM_TTL = 4 * 60 * 60 * 1000;
const RACE_MS = 120000;
const FINISH = 100;
const makeCode = () => crypto.randomBytes(3).toString('hex').toUpperCase();
function publicPlayers(r) { return [...r.players.values()].sort((a,b)=>b.progress-a.progress).map(({id,name,progress,car,team,color,finished})=>({id,name,progress,car,team,color,finished})); }
function emitState(room,r) { io.to(room).emit('race-state',{players:publicPlayers(r),started:r.started,endsAt:r.endsAt}); }
function finishRace(room,r) {
  if (!r || !r.started) return;
  r.started=false; clearTimeout(r.timer);
  const ranked=publicPlayers(r);
  io.to(room).emit('race-finished',{top:ranked.slice(0,3),players:ranked});
}
const cleanup=setInterval(()=>{const now=Date.now();for(const [id,r] of rooms){if(now-r.createdAt>ROOM_TTL){io.to(id).emit('room-closed');rooms.delete(id);}}},60000);
cleanup.unref();
io.on('connection', socket => {
  socket.on('create-room', () => {
    let id; do{id=makeCode()}while(rooms.has(id));
    const r={host:socket.id,players:new Map(),started:false,createdAt:Date.now(),timer:null,endsAt:0};
    rooms.set(id,r);socket.join(id);socket.data.room=id;socket.data.role='host';socket.emit('room-created',{id});
  });
  socket.on('join-room', ({room,name}={}) => {
    room=String(room||'').toUpperCase(); const r=rooms.get(room);
    if(!r)return socket.emit('join-error','Кімнату не знайдено. Перевір код у ведучого.');
    if(r.started)return socket.emit('join-error','Гонка вже почалася. Дочекайся наступного заїзду.');
    if(r.players.size>=150)return socket.emit('join-error','У кімнаті вже 150 учасників.');
    const player={id:socket.id,name:String(name||'Гравець').trim().slice(0,24)||'Гравець',progress:0,car:CARS[r.players.size%CARS.length].emoji,team:CARS[r.players.size%CARS.length].team,color:CARS[r.players.size%CARS.length].color,lastAt:0,finished:false};
    r.players.set(socket.id,player);socket.join(room);socket.data.room=room;socket.data.role='player';
    socket.emit('joined',{room,name:player.name});io.to(r.host).emit('players',publicPlayers(r));emitState(room,r);
  });
  socket.on('start-race',()=>{
    const room=socket.data.room,r=rooms.get(room);if(!r||r.host!==socket.id||r.started||!r.players.size)return;
    r.started=true;r.endsAt=Date.now()+RACE_MS;
    for(const p of r.players.values()){p.progress=0;p.finished=false;p.lastAt=0;}
    io.to(room).emit('race-started',{duration:RACE_MS,finish:FINISH});emitState(room,r);
    r.timer=setTimeout(()=>finishRace(room,r),RACE_MS);
  });
  socket.on('volume',raw=>{
    const room=socket.data.room,r=rooms.get(room);if(!r||!r.started||socket.data.role!=='player')return;
    const p=r.players.get(socket.id);if(!p||p.finished)return;
    const now=Date.now(); if(now-p.lastAt<220)return; p.lastAt=now;
    const level=Math.max(0,Math.min(1,Number(raw)||0));
    // Server-side rate limit and bounded progress per sample.
    if(level>0.045){const effort=Math.max(0,Math.min(1,(level-0.045)/0.42));p.progress=Math.min(FINISH,p.progress+0.05+effort*0.48);}
    if(p.progress>=FINISH){p.progress=FINISH;p.finished=true;}
    emitState(room,r);
  });
  socket.on('stop-race',()=>{const room=socket.data.room,r=rooms.get(room);if(r&&r.host===socket.id)finishRace(room,r);});
  socket.on('disconnect',()=>{const room=socket.data.room,r=rooms.get(room);if(!r)return;if(r.host===socket.id){io.to(room).emit('room-closed');clearTimeout(r.timer);rooms.delete(room);}else{r.players.delete(socket.id);if(r.host)io.to(r.host).emit('players',publicPlayers(r));emitState(room,r);}});
});
const port=process.env.PORT||3000;server.listen(port,()=>console.log('КРИЧИ — ГОНКА запущена на порту '+port));
