const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");
const path = require("path");
const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static(path.join(__dirname, "public")));
const rooms = new Map();
const code = () => crypto.randomBytes(2).toString("hex").toUpperCase();

io.on("connection", socket => {
  socket.on("create-room", ({name}={}) => {
    let id; do { id = code(); } while (rooms.has(id));
    rooms.set(id, {host: socket.id, name: name || "Гонка", players: new Map(), started:false});
    socket.join(id); socket.data.room=id; socket.data.role="host";
    socket.emit("room-created", {id, players:[]});
  });
  socket.on("join-room", ({room, name}={}) => {
    room = String(room || "").toUpperCase();
    const r = rooms.get(room);
    if (!r) return socket.emit("join-error", "Кімнату не знайдено. Перевір код у ведучого.");
    const player = {id:socket.id, name:(name || "Гравець").slice(0,24), score:0};
    r.players.set(socket.id, player); socket.join(room);
    socket.data.room=room; socket.data.role="player";
    socket.emit("joined", {room, name:player.name, started:r.started});
    io.to(r.host).emit("players", [...r.players.values()]);
    io.to(room).emit("leaderboard", [...r.players.values()].sort((a,b)=>b.score-a.score));
  });
  socket.on("start-race", () => {
    const room=socket.data.room, r=rooms.get(room);
    if (!r || r.host!==socket.id) return;
    r.started=true; for (const p of r.players.values()) p.score=0;
    io.to(room).emit("race-started");
    io.to(r.host).emit("players", [...r.players.values()]);
  });
  socket.on("volume", value => {
    const room=socket.data.room, r=rooms.get(room);
    if (!r || !r.started || socket.data.role!=="player") return;
    const p=r.players.get(socket.id); if (!p) return;
    const v=Math.max(0, Math.min(1, Number(value)||0));
    p.score += Math.round(v*4);
    io.to(room).emit("leaderboard", [...r.players.values()].sort((a,b)=>b.score-a.score));
  });
  socket.on("stop-race", () => {
    const room=socket.data.room, r=rooms.get(room);
    if (r && r.host===socket.id) { r.started=false; io.to(room).emit("race-stopped"); }
  });
  socket.on("disconnect", () => {
    const room=socket.data.room, r=rooms.get(room); if (!r) return;
    if (r.host===socket.id) { io.to(room).emit("room-closed"); rooms.delete(room); }
    else { r.players.delete(socket.id); io.to(r.host).emit("players", [...r.players.values()]); }
  });
});
const port=process.env.PORT || 3000;
server.listen(port, ()=>console.log("КРИЧИ — ГОНКА запущена на порту "+port));