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
const CARS = [{"id":1,"emoji":"🏎️","team":"REDLINE","color":"#ff3b30","number":1},{"id":2,"emoji":"🏎️","team":"TURBO","color":"#00d4ff","number":2},{"id":3,"emoji":"🏎️","team":"NITRO","color":"#b7ff3c","number":3},{"id":4,"emoji":"🏎️","team":"APEX","color":"#c084fc","number":4},{"id":5,"emoji":"🏎️","team":"VORTEX","color":"#ffc247","number":5},{"id":6,"emoji":"🏎️","team":"PHOENIX","color":"#ff70b7","number":6},{"id":7,"emoji":"🏎️","team":"SHADOW","color":"#a3b1c6","number":7},{"id":8,"emoji":"🏎️","team":"BLAZE","color":"#ff8b38","number":8},{"id":9,"emoji":"🏎️","team":"ICEBERG","color":"#5cc8ff","number":9},{"id":10,"emoji":"🏎️","team":"ECLIPSE","color":"#4ade80","number":10},{"id":11,"emoji":"🏎️","team":"FALCON","color":"#f87171","number":11},{"id":12,"emoji":"🏎️","team":"THUNDER","color":"#38bdf8","number":12},{"id":13,"emoji":"🏎️","team":"VIPER","color":"#d9f99d","number":13},{"id":14,"emoji":"🏎️","team":"ORBIT","color":"#e879f9","number":14},{"id":15,"emoji":"🏎️","team":"COMET","color":"#facc15","number":15},{"id":16,"emoji":"🏎️","team":"PULSE","color":"#fb7185","number":16},{"id":17,"emoji":"🏎️","team":"TITAN","color":"#94a3b8","number":17},{"id":18,"emoji":"🏎️","team":"STORM","color":"#fdba74","number":18},{"id":19,"emoji":"🏎️","team":"NOVA","color":"#7dd3fc","number":19},{"id":20,"emoji":"🏎️","team":"RAPTOR","color":"#86efac","number":20},{"id":21,"emoji":"🏎️","team":"BULL","color":"#dc2626","number":21},{"id":22,"emoji":"🏎️","team":"CYCLONE","color":"#0284c7","number":22},{"id":23,"emoji":"🏎️","team":"MAVERICK","color":"#65a30d","number":23},{"id":24,"emoji":"🏎️","team":"VECTOR","color":"#9333ea","number":24},{"id":25,"emoji":"🏎️","team":"ROCKET","color":"#d97706","number":25},{"id":26,"emoji":"🏎️","team":"SPECTRE","color":"#db2777","number":26},{"id":27,"emoji":"🏎️","team":"FUSION","color":"#475569","number":27},{"id":28,"emoji":"🏎️","team":"DRAGON","color":"#ea580c","number":28},{"id":29,"emoji":"🏎️","team":"LIGHTNING","color":"#0369a1","number":29},{"id":30,"emoji":"🏎️","team":"WILDCARD","color":"#15803d","number":30},{"id":31,"emoji":"🏎️","team":"RUSH","color":"#f43f5e","number":31},{"id":32,"emoji":"🏎️","team":"ZENITH","color":"#06b6d4","number":32},{"id":33,"emoji":"🏎️","team":"HURRICANE","color":"#84cc16","number":33},{"id":34,"emoji":"🏎️","team":"QUANTUM","color":"#a855f7","number":34},{"id":35,"emoji":"🏎️","team":"COBRA","color":"#eab308","number":35},{"id":36,"emoji":"🏎️","team":"FROST","color":"#ec4899","number":36},{"id":37,"emoji":"🏎️","team":"REBEL","color":"#64748b","number":37},{"id":38,"emoji":"🏎️","team":"MONSTER","color":"#f97316","number":38},{"id":39,"emoji":"🏎️","team":"ARROW","color":"#0ea5e9","number":39},{"id":40,"emoji":"🏎️","team":"DYNAMO","color":"#22c55e","number":40},{"id":41,"emoji":"🏎️","team":"VANGUARD","color":"#be123c","number":41},{"id":42,"emoji":"🏎️","team":"AURORA","color":"#075985","number":42},{"id":43,"emoji":"🏎️","team":"TYPHOON","color":"#3f6212","number":43},{"id":44,"emoji":"🏎️","team":"INFERNO","color":"#6b21a8","number":44},{"id":45,"emoji":"🏎️","team":"PHANTOM","color":"#92400e","number":45},{"id":46,"emoji":"🏎️","team":"ATLAS","color":"#9d174d","number":46},{"id":47,"emoji":"🏎️","team":"BOLT","color":"#334155","number":47},{"id":48,"emoji":"🏎️","team":"RACER X","color":"#9a3412","number":48},{"id":49,"emoji":"🏎️","team":"SKYLINE","color":"#164e63","number":49},{"id":50,"emoji":"🏎️","team":"LEGEND","color":"#166534","number":50}];
const ROOM_TTL = 4 * 60 * 60 * 1000;
const RACE_MS = 120000;
const FINISH = 100;
const makeCode = () => crypto.randomBytes(3).toString('hex').toUpperCase();
function publicPlayers(r) { return [...r.players.values()].sort((a,b)=>b.progress-a.progress).map(({id,name,progress,car,carId,number,team,color,finished})=>({id,name,progress,car,carId,number,team,color,finished})); }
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
  socket.on('get-cars',()=>socket.emit('cars-list',CARS));
  socket.on('create-room', () => {
    let id; do{id=makeCode()}while(rooms.has(id));
    const r={host:socket.id,players:new Map(),started:false,createdAt:Date.now(),timer:null,endsAt:0};
    rooms.set(id,r);socket.join(id);socket.data.room=id;socket.data.role='host';socket.emit('room-created',{id});
  });
  socket.on('join-room', ({room,name,carId}={}) => {
    room=String(room||'').toUpperCase(); const r=rooms.get(room);
    if(!r)return socket.emit('join-error','Кімнату не знайдено. Перевір код у ведучого.');
    if(r.started)return socket.emit('join-error','Гонка вже почалася. Дочекайся наступного заїзду.');
    if(r.players.size>=50)return socket.emit('join-error','У кімнаті вже 50 учасників.');
    const selectedCar=CARS.find(c=>c.id===Number(carId))||CARS[r.players.size%CARS.length];
    const player={id:socket.id,name:String(name||'Гравець').trim().slice(0,24)||'Гравець',progress:0,car:selectedCar.emoji,carId:selectedCar.id,number:selectedCar.number,team:selectedCar.team,color:selectedCar.color,lastAt:0,finished:false};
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
