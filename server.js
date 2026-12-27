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
const CARS = [{"id": 1, "emoji": "🏎️", "team": "AMBULANCE", "color": "#ffffff", "number": 1, "model": "Ambulance"}, {"id": 2, "emoji": "🏎️", "team": "LOW RIDER", "color": "#ffffff", "number": 2, "model": "Low Rider"}, {"id": 3, "emoji": "🏎️", "team": "PICKUP", "color": "#ffffff", "number": 3, "model": "Pickup"}, {"id": 4, "emoji": "🏎️", "team": "RIOT VAN", "color": "#ffffff", "number": 4, "model": "Riot Van"}, {"id": 5, "emoji": "🏎️", "team": "SPORTS CAR", "color": "#ffffff", "number": 5, "model": "Sports Car"}, {"id": 6, "emoji": "🏎️", "team": "TAXI", "color": "#ffffff", "number": 6, "model": "Taxi"}, {"id": 7, "emoji": "🏎️", "team": "GREEN CAR", "color": "#ffffff", "number": 7, "model": "Green Car"}, {"id": 8, "emoji": "🏎️", "team": "ORANGE MOPED", "color": "#ffffff", "number": 8, "model": "Orange Moped"}, {"id": 9, "emoji": "🏎️", "team": "BLUE MOTORCYCLE", "color": "#ffffff", "number": 9, "model": "Blue Motorcycle"}, {"id": 10, "emoji": "🏎️", "team": "RED MOTORCYCLE", "color": "#ffffff", "number": 10, "model": "Red Motorcycle"}, {"id": 11, "emoji": "🏎️", "team": "RED CAR", "color": "#ffffff", "number": 11, "model": "Red Car"}, {"id": 12, "emoji": "🏎️", "team": "PIXEL CAR 01", "color": "#ffffff", "number": 12, "model": "Pixel Car 01"}, {"id": 13, "emoji": "🏎️", "team": "PIXEL CAR 02", "color": "#ffffff", "number": 13, "model": "Pixel Car 02"}, {"id": 14, "emoji": "🏎️", "team": "PIXEL CAR 03", "color": "#ffffff", "number": 14, "model": "Pixel Car 03"}, {"id": 15, "emoji": "🏎️", "team": "PIXEL CAR 04", "color": "#ffffff", "number": 15, "model": "Pixel Car 04"}, {"id": 16, "emoji": "🏎️", "team": "PIXEL CAR 05", "color": "#ffffff", "number": 16, "model": "Pixel Car 05"}, {"id": 17, "emoji": "🏎️", "team": "PIXEL CAR 06", "color": "#ffffff", "number": 17, "model": "Pixel Car 06"}, {"id": 18, "emoji": "🏎️", "team": "PIXEL CAR 07", "color": "#ffffff", "number": 18, "model": "Pixel Car 07"}, {"id": 19, "emoji": "🏎️", "team": "PIXEL CAR 08", "color": "#ffffff", "number": 19, "model": "Pixel Car 08"}, {"id": 20, "emoji": "🏎️", "team": "PIXEL CAR 09", "color": "#ffffff", "number": 20, "model": "Pixel Car 09"}, {"id": 21, "emoji": "🏎️", "team": "RED SPORTS COUPE", "color": "#ffffff", "number": 21, "model": "Red Sports Coupe"}, {"id": 22, "emoji": "🏎️", "team": "SILVER SUV", "color": "#ffffff", "number": 22, "model": "Silver SUV"}, {"id": 23, "emoji": "🏎️", "team": "GOLD SUV", "color": "#ffffff", "number": 23, "model": "Gold SUV"}, {"id": 24, "emoji": "🏎️", "team": "MCL 450", "color": "#ffffff", "number": 24, "model": "MCL 450"}, {"id": 25, "emoji": "🏎️", "team": "BMW M3 E46", "color": "#ffffff", "number": 25, "model": "BMW M3 E46"}, {"id": 26, "emoji": "🏎️", "team": "AMBULANCE", "color": "#ffffff", "number": 26, "model": "Ambulance · color variant"}, {"id": 27, "emoji": "🏎️", "team": "LOW RIDER", "color": "#ffffff", "number": 27, "model": "Low Rider · color variant"}, {"id": 28, "emoji": "🏎️", "team": "PICKUP", "color": "#ffffff", "number": 28, "model": "Pickup · color variant"}, {"id": 29, "emoji": "🏎️", "team": "RIOT VAN", "color": "#ffffff", "number": 29, "model": "Riot Van · color variant"}, {"id": 30, "emoji": "🏎️", "team": "SPORTS CAR", "color": "#ffffff", "number": 30, "model": "Sports Car · color variant"}, {"id": 31, "emoji": "🏎️", "team": "TAXI", "color": "#ffffff", "number": 31, "model": "Taxi · color variant"}, {"id": 32, "emoji": "🏎️", "team": "GREEN CAR", "color": "#ffffff", "number": 32, "model": "Green Car · color variant"}, {"id": 33, "emoji": "🏎️", "team": "ORANGE MOPED", "color": "#ffffff", "number": 33, "model": "Orange Moped · color variant"}, {"id": 34, "emoji": "🏎️", "team": "BLUE MOTORCYCLE", "color": "#ffffff", "number": 34, "model": "Blue Motorcycle · color variant"}, {"id": 35, "emoji": "🏎️", "team": "RED MOTORCYCLE", "color": "#ffffff", "number": 35, "model": "Red Motorcycle · color variant"}, {"id": 36, "emoji": "🏎️", "team": "RED CAR", "color": "#ffffff", "number": 36, "model": "Red Car · color variant"}, {"id": 37, "emoji": "🏎️", "team": "PIXEL CAR 01", "color": "#ffffff", "number": 37, "model": "Pixel Car 01 · color variant"}, {"id": 38, "emoji": "🏎️", "team": "PIXEL CAR 02", "color": "#ffffff", "number": 38, "model": "Pixel Car 02 · color variant"}, {"id": 39, "emoji": "🏎️", "team": "PIXEL CAR 03", "color": "#ffffff", "number": 39, "model": "Pixel Car 03 · color variant"}, {"id": 40, "emoji": "🏎️", "team": "PIXEL CAR 04", "color": "#ffffff", "number": 40, "model": "Pixel Car 04 · color variant"}, {"id": 41, "emoji": "🏎️", "team": "PIXEL CAR 05", "color": "#ffffff", "number": 41, "model": "Pixel Car 05 · color variant"}, {"id": 42, "emoji": "🏎️", "team": "PIXEL CAR 06", "color": "#ffffff", "number": 42, "model": "Pixel Car 06 · color variant"}, {"id": 43, "emoji": "🏎️", "team": "PIXEL CAR 07", "color": "#ffffff", "number": 43, "model": "Pixel Car 07 · color variant"}, {"id": 44, "emoji": "🏎️", "team": "PIXEL CAR 08", "color": "#ffffff", "number": 44, "model": "Pixel Car 08 · color variant"}, {"id": 45, "emoji": "🏎️", "team": "PIXEL CAR 09", "color": "#ffffff", "number": 45, "model": "Pixel Car 09 · color variant"}, {"id": 46, "emoji": "🏎️", "team": "RED SPORTS COUPE", "color": "#ffffff", "number": 46, "model": "Red Sports Coupe · color variant"}, {"id": 47, "emoji": "🏎️", "team": "SILVER SUV", "color": "#ffffff", "number": 47, "model": "Silver SUV · color variant"}, {"id": 48, "emoji": "🏎️", "team": "GOLD SUV", "color": "#ffffff", "number": 48, "model": "Gold SUV · color variant"}, {"id": 49, "emoji": "🏎️", "team": "MCL 450", "color": "#ffffff", "number": 49, "model": "MCL 450 · color variant"}, {"id": 50, "emoji": "🏎️", "team": "BMW M3 E46", "color": "#ffffff", "number": 50, "model": "BMW M3 E46 · color variant"}, {"id": 51, "emoji": "🏎️", "team": "FERRARI TESTAROSSA", "color": "#ffffff", "number": 51, "model": "Ferrari Testarossa"}, {"id": 52, "emoji": "🏎️", "team": "BLUE TOURING WAGON", "color": "#ffffff", "number": 52, "model": "Blue Touring Wagon"}, {"id": 53, "emoji": "🏎️", "team": "AUDI R8", "color": "#ffffff", "number": 53, "model": "Audi R8"}, {"id": 54, "emoji": "🏎️", "team": "PORSCHE 911", "color": "#ffffff", "number": 54, "model": "Porsche 911"}, {"id": 55, "emoji": "🏎️", "team": "CLASSIC MUSCLE CAR", "color": "#ffffff", "number": 55, "model": "Classic Muscle Car"}];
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
