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
const CARS = [{"id": 1, "emoji": "🏎️", "team": "STREET 01", "color": "#e53935", "number": 1, "model": "MCL Pixel · 01"}, {"id": 2, "emoji": "🏎️", "team": "STREET 02", "color": "#1565c0", "number": 2, "model": "MCL Pixel · 02"}, {"id": 3, "emoji": "🏎️", "team": "STREET 03", "color": "#fdd835", "number": 3, "model": "MCL Pixel · 03"}, {"id": 4, "emoji": "🏎️", "team": "STREET 04", "color": "#eeeeee", "number": 4, "model": "MCL Pixel · 04"}, {"id": 5, "emoji": "🏎️", "team": "STREET 05", "color": "#212121", "number": 5, "model": "MCL Pixel · 05"}, {"id": 6, "emoji": "🏎️", "team": "STREET 06", "color": "#00a86b", "number": 6, "model": "MCL Pixel · 06"}, {"id": 7, "emoji": "🏎️", "team": "STREET 07", "color": "#7b1fa2", "number": 7, "model": "MCL Pixel · 07"}, {"id": 8, "emoji": "🏎️", "team": "STREET 08", "color": "#ff6d00", "number": 8, "model": "MCL Pixel · 08"}, {"id": 9, "emoji": "🏎️", "team": "STREET 09", "color": "#00acc1", "number": 9, "model": "MCL Pixel · 09"}, {"id": 10, "emoji": "🏎️", "team": "STREET 10", "color": "#ec407a", "number": 10, "model": "MCL Pixel · 10"}, {"id": 11, "emoji": "🏎️", "team": "STREET 11", "color": "#8d6e63", "number": 11, "model": "MCL Pixel · 11"}, {"id": 12, "emoji": "🏎️", "team": "STREET 12", "color": "#9e9e9e", "number": 12, "model": "MCL Pixel · 12"}, {"id": 13, "emoji": "🏎️", "team": "STREET 13", "color": "#64dd17", "number": 13, "model": "MCL Pixel · 13"}, {"id": 14, "emoji": "🏎️", "team": "STREET 14", "color": "#304ffe", "number": 14, "model": "MCL Pixel · 14"}, {"id": 15, "emoji": "🏎️", "team": "STREET 15", "color": "#ff1744", "number": 15, "model": "MCL Pixel · 15"}, {"id": 16, "emoji": "🏎️", "team": "STREET 16", "color": "#00bfa5", "number": 16, "model": "MCL Pixel · 16"}, {"id": 17, "emoji": "🏎️", "team": "STREET 17", "color": "#ffab00", "number": 17, "model": "MCL Pixel · 17"}, {"id": 18, "emoji": "🏎️", "team": "STREET 18", "color": "#5e35b1", "number": 18, "model": "MCL Pixel · 18"}, {"id": 19, "emoji": "🏎️", "team": "STREET 19", "color": "#546e7a", "number": 19, "model": "MCL Pixel · 19"}, {"id": 20, "emoji": "🏎️", "team": "STREET 20", "color": "#f5f5f5", "number": 20, "model": "MCL Pixel · 20"}, {"id": 21, "emoji": "🏎️", "team": "STREET 21", "color": "#d50000", "number": 21, "model": "MCL Pixel · 21"}, {"id": 22, "emoji": "🏎️", "team": "STREET 22", "color": "#2962ff", "number": 22, "model": "MCL Pixel · 22"}, {"id": 23, "emoji": "🏎️", "team": "STREET 23", "color": "#aeea00", "number": 23, "model": "MCL Pixel · 23"}, {"id": 24, "emoji": "🏎️", "team": "STREET 24", "color": "#6200ea", "number": 24, "model": "MCL Pixel · 24"}, {"id": 25, "emoji": "🏎️", "team": "STREET 25", "color": "#ff6e40", "number": 25, "model": "MCL Pixel · 25"}, {"id": 26, "emoji": "🏎️", "team": "STREET 26", "color": "#e53935", "number": 26, "model": "M3 E46 · 26"}, {"id": 27, "emoji": "🏎️", "team": "STREET 27", "color": "#1565c0", "number": 27, "model": "M3 E46 · 27"}, {"id": 28, "emoji": "🏎️", "team": "STREET 28", "color": "#fdd835", "number": 28, "model": "M3 E46 · 28"}, {"id": 29, "emoji": "🏎️", "team": "STREET 29", "color": "#eeeeee", "number": 29, "model": "M3 E46 · 29"}, {"id": 30, "emoji": "🏎️", "team": "STREET 30", "color": "#212121", "number": 30, "model": "M3 E46 · 30"}, {"id": 31, "emoji": "🏎️", "team": "STREET 31", "color": "#00a86b", "number": 31, "model": "M3 E46 · 31"}, {"id": 32, "emoji": "🏎️", "team": "STREET 32", "color": "#7b1fa2", "number": 32, "model": "M3 E46 · 32"}, {"id": 33, "emoji": "🏎️", "team": "STREET 33", "color": "#ff6d00", "number": 33, "model": "M3 E46 · 33"}, {"id": 34, "emoji": "🏎️", "team": "STREET 34", "color": "#00acc1", "number": 34, "model": "M3 E46 · 34"}, {"id": 35, "emoji": "🏎️", "team": "STREET 35", "color": "#ec407a", "number": 35, "model": "M3 E46 · 35"}, {"id": 36, "emoji": "🏎️", "team": "STREET 36", "color": "#8d6e63", "number": 36, "model": "M3 E46 · 36"}, {"id": 37, "emoji": "🏎️", "team": "STREET 37", "color": "#9e9e9e", "number": 37, "model": "M3 E46 · 37"}, {"id": 38, "emoji": "🏎️", "team": "STREET 38", "color": "#64dd17", "number": 38, "model": "M3 E46 · 38"}, {"id": 39, "emoji": "🏎️", "team": "STREET 39", "color": "#304ffe", "number": 39, "model": "M3 E46 · 39"}, {"id": 40, "emoji": "🏎️", "team": "STREET 40", "color": "#ff1744", "number": 40, "model": "M3 E46 · 40"}, {"id": 41, "emoji": "🏎️", "team": "STREET 41", "color": "#00bfa5", "number": 41, "model": "M3 E46 · 41"}, {"id": 42, "emoji": "🏎️", "team": "STREET 42", "color": "#ffab00", "number": 42, "model": "M3 E46 · 42"}, {"id": 43, "emoji": "🏎️", "team": "STREET 43", "color": "#5e35b1", "number": 43, "model": "M3 E46 · 43"}, {"id": 44, "emoji": "🏎️", "team": "STREET 44", "color": "#546e7a", "number": 44, "model": "M3 E46 · 44"}, {"id": 45, "emoji": "🏎️", "team": "STREET 45", "color": "#f5f5f5", "number": 45, "model": "M3 E46 · 45"}, {"id": 46, "emoji": "🏎️", "team": "STREET 46", "color": "#d50000", "number": 46, "model": "M3 E46 · 46"}, {"id": 47, "emoji": "🏎️", "team": "STREET 47", "color": "#2962ff", "number": 47, "model": "M3 E46 · 47"}, {"id": 48, "emoji": "🏎️", "team": "STREET 48", "color": "#aeea00", "number": 48, "model": "M3 E46 · 48"}, {"id": 49, "emoji": "🏎️", "team": "STREET 49", "color": "#6200ea", "number": 49, "model": "M3 E46 · 49"}, {"id": 50, "emoji": "🏎️", "team": "STREET 50", "color": "#ff6e40", "number": 50, "model": "M3 E46 · 50"}];
const ROOM_TTL = 4 * 60 * 60 * 1000;
const RACE_MS = 300000;
const FINISH = 100;
const makeCode = () => crypto.randomBytes(3).toString('hex').toUpperCase();
function publicPlayers(r) { return [...r.players.values()].sort((a,b)=>b.progress-a.progress).map(({id,name,progress,car,carId,number,team,color,model,finished})=>({id,name,progress,car,carId,number,team,color,model,finished})); }
function emitState(room,r) { io.to(room).emit('race-state',{players:publicPlayers(r),started:r.started,endsAt:r.endsAt}); }
function finishRace(room,r) {
  if (!r || !r.started) return;
  r.started=false; clearTimeout(r.timer);
  const ranked=publicPlayers(r).sort((a,b)=>b.progress-a.progress || a.name.localeCompare(b.name,'uk'));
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
    const player={id:socket.id,name:String(name||'Гравець').trim().slice(0,24)||'Гравець',progress:0,car:selectedCar.emoji,carId:selectedCar.id,number:selectedCar.number,team:selectedCar.team,color:selectedCar.color,model:selectedCar.model,lastAt:0,finished:false};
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
    const now=Date.now(); if(now-p.lastAt<150)return; p.lastAt=now;
    const level=Math.max(0,Math.min(1,Number(raw)||0));
    // Server-side rate limit and bounded progress per sample.
    if(level>0.012){const effort=Math.max(0,Math.min(1,(level-0.012)/0.48));p.progress=Math.min(FINISH,p.progress+0.075+effort*0.18);}
    if(p.progress>=FINISH){p.progress=FINISH;p.finished=true;finishRace(room,r);return;}
    emitState(room,r);
  });
  socket.on('stop-race',()=>{const room=socket.data.room,r=rooms.get(room);if(r&&r.host===socket.id)finishRace(room,r);});
  socket.on('disconnect',()=>{const room=socket.data.room,r=rooms.get(room);if(!r)return;if(r.host===socket.id){io.to(room).emit('room-closed');clearTimeout(r.timer);rooms.delete(room);}else{r.players.delete(socket.id);if(r.host)io.to(r.host).emit('players',publicPlayers(r));emitState(room,r);}});
});
const port=process.env.PORT||3000;server.listen(port,()=>console.log('КРИЧИ — ГОНКА запущена на порту '+port));
