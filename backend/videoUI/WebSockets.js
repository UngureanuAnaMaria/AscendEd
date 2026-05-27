require('dotenv').config();
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const { v4: uuidv4 } = require("uuid");
const jwt = require('jsonwebtoken');
const SECRET_KEY = 'your_secret_key';

if (!SECRET_KEY) {
    console.error("FATAL ERROR: JWT_SECRET is not defined.");
    process.exit(1);
}


const app = express();
const server = http.createServer(app); // Server http
const io = new Server(server, { cors: { origin: "*" } }); // ... cu  conexiuni de la orice origine, se ataseaza la serverul http

const rooms = {};

const activeSockets = {}; // conectiuni active

// asculta evenimentul de conectare al clientului, socket reprezinta conectiunea cu clientul
io.on("connection", (socket) => {
    console.log("User connected:", socket.id); // generat automat de io

    const token = socket.handshake.auth.token;
    if (!token) {
        socket.emit("error", { message: "Authentication required" });
        socket.disconnect();
        return;
    }

    console.log("Received token:", token);

    console.log("SECRET_KEY:", SECRET_KEY);


    try {
        const decoded = jwt.verify(token, SECRET_KEY);
        console.log("Decoded token:", decoded);
        socket.userData = {
            id: decoded.id,
            name: decoded.name,
        };

        console.log("User data:", socket.userData);
        activeSockets[socket.id] = socket.userData;
        console.log(`User ${socket.userData.name} connected`);
    } catch (err) {
        socket.emit("error", { message: "Invalid token" });
        socket.disconnect();
        return;
    }


    activeSockets[socket.id] = socket.userData;
    const userId = socket.userData.id;

    // socket.broadcast.emit -> trimite evenimente catre toti ceilalti clienti, mai putin cel care a trimis mesajul
    // socket.to(roomId).emit -> trimite evenimente catre toti ceilalti clienti dintr-o camera, mai putin cel care a trimis mesajul

    socket.on("create-room", () => {
        const roomId = uuidv4();
        rooms[roomId] = {
            host: socket.id,
            participants: [socket.id],
            waitingRoom: [],
            raisedHands: {},
            screenSharing: null
        };
        socket.join(roomId);
        socket.emit("room-created", { roomId, isHost: true });
    });


    socket.on("join-room", (roomId) => {
        if (!rooms[roomId]) {
            socket.emit("error", { message: "Room does not exist!" });
            return;
        }

        if (rooms[roomId].participants.includes(socket.id) ||
            rooms[roomId].waitingRoom.includes(socket.id)) {
            console.log(`User ${socket.id} is already in room ${roomId}`);
            return;
        }

        console.log("User data:", socket.userData);

        rooms[roomId].waitingRoom.push(socket.id);

        socket.emit("waiting-for-approval");

        socket.to(rooms[roomId].host).emit("new-waiting-user", {
            userId: socket.id,
            userData: socket.userData
        });
    });

    socket.on("approve-user", ({ userId, roomId }) => {
        if (!rooms[roomId] || socket.id !== rooms[roomId].host) return;

        const waitingIndex = rooms[roomId].waitingRoom.indexOf(userId);
        if (waitingIndex !== -1) {
            rooms[roomId].waitingRoom.splice(waitingIndex, 1);
            rooms[roomId].participants.push(userId);

            io.sockets.sockets.get(userId)?.join(roomId);
            console.log(`User ${userId} approved in room ${roomId}`);

            // Notifică userul că a fost aprobat
            io.to(userId).emit("user-approved", { roomId });

            // Trimite lista de useri existenți noului participant
            io.to(userId).emit("existing-users", {
                users: rooms[roomId].participants
                    .filter(id => id !== userId)
                    .map(id => ({ id, userData: activeSockets[id] })),
                raisedHands: rooms[roomId].raisedHands
            });

            // Anunță TOȚI participanții (inclusiv hostul) despre noul user
            socket.to(roomId).emit("user-joined", {
                userId: userId,
                userData: activeSockets[userId]
            });
        }
    });

    socket.on("reject-user", ({ userId, roomId }) => {
        if (!rooms[roomId] || socket.id !== rooms[roomId].host) return;

        const index = rooms[roomId].waitingRoom.indexOf(userId);
        if (index !== -1) {
            rooms[roomId].waitingRoom.splice(index, 1);
            io.to(userId).emit("user-rejected", { reason: "Host rejected you" });
        }
    });


    // Adaugă acest handler lângă celelalte evenimente socket
    socket.on("get-users", (roomId) => {
        if (!rooms[roomId]) return;

        const room = rooms[roomId];
        socket.emit("existing-users", {
            users: room.participants
                .filter(id => id !== socket.id)
                .map(id => ({ id, userData: activeSockets[id] })),
            raisedHands: room.raisedHands
        });
    });


    socket.on("leave-room", async (roomId) => {
        if (!rooms[roomId]) return;

        const wasHost = rooms[roomId].host === socket.id;
        const wasParticipant = rooms[roomId].participants.includes(socket.id);

        // Remove from participants and waiting room
        rooms[roomId].participants = rooms[roomId].participants.filter(id => id !== socket.id);
        rooms[roomId].waitingRoom = rooms[roomId].waitingRoom.filter(id => id !== socket.id);

        socket.leave(roomId);

        // Dacă hostul părăsește, închide întâlnirea pentru toți
        if (wasHost) {
            // Anunță toți participanții că întâlnirea s-a încheiat
            io.to(roomId).emit("meeting-ended", { reason: "Host has left the meeting" });

            // Închide toate conexiunile pentru această cameră
            const socketsInRoom = await io.in(roomId).fetchSockets();
            socketsInRoom.forEach(s => {
                s.leave(roomId);
            });

            // Șterge camera
            delete rooms[roomId];
            return;
        }

        // Notify others if was a participant
        if (wasParticipant) {
            socket.to(roomId).emit("user-disconnected", { userId: socket.id, roomId });
        }

        // Clean room if empty
        if (rooms[roomId].participants.length === 0 && rooms[roomId].waitingRoom.length === 0) {
            delete rooms[roomId];
        }
    });


    socket.on("disconnect", () => {
        console.log("User disconnected:", socket.id);
        delete activeSockets[socket.id];

        Object.keys(rooms).forEach(roomId => {
            const room = rooms[roomId];
            if (!room) return;

            const wasHost = room.host === socket.id;
            const wasParticipant = room.participants.includes(socket.id);

            // Elimină utilizatorul din listele camerei
            room.participants = room.participants.filter(id => id !== socket.id);
            room.waitingRoom = room.waitingRoom.filter(id => id !== socket.id);

            if (wasHost) {
                // Hostul s-a deconectat - închide întâlnirea pentru toți
                io.to(roomId).emit("meeting-ended", { reason: "Host has disconnected" });

                // Închide toate conexiunile pentru această cameră
                io.in(roomId).socketsLeave(roomId);

                // Șterge camera
                delete rooms[roomId];
                return;
            }

            // Notifică ceilalți participanți dacă un participant obișnuit s-a deconectat
            if (wasParticipant) {
                socket.to(roomId).emit("user-disconnected", { userId: socket.id, roomId });
            }

            // Șterge camera dacă este goală
            if (room.participants.length === 0 && room.waitingRoom.length === 0) {
                delete rooms[roomId];
            }
        });
    });

    // User trimite oferta WebRTC
    socket.on("offer", (data) => {
        socket.to(data.receiver).emit("offer", {
            offer: data.offer,
            sender: socket.id,
            roomId: data.roomId
        });
    });

    socket.on("answer", (data) => {
        socket.to(data.receiver).emit("answer", {
            answer: data.answer,
            sender: socket.id,
            roomId: data.roomId
        });
    });

    socket.on("ice-candidate", (data) => {
        socket.to(data.receiver).emit("ice-candidate", {
            candidate: data.candidate,
            sender: socket.id,
            roomId: data.roomId
        });
    });

    socket.on("send-emoji", (data) => {
        socket.to(data.roomId).emit("receive-emoji", {
            emoji: data.emoji,
            senderId: socket.id,
            senderName: socket.userData?.name || "Unknown",
            timestamp: data.timestamp || new Date().toISOString() // Fallback to current time
        });
    });

    socket.on("send-message", (data) => {
        socket.to(data.roomId).emit("receive-message", {
            message: data.message,
            senderId: socket.id,
            senderName: socket.userData?.name || "Unknown",
            timestamp: data.timestamp || new Date().toISOString() // Fallback to current time
        });
    });
    socket.on("send-floating-emoji", (roomId, emoji, position) => {
        console.log("Floating emoji sent:", emoji, position);

        // sent to all users !!!!!!!!!!!!!!!!!!!!!!!!!!
        io.to(roomId).emit("receive-floating-emoji", {
            emoji: emoji,
            position: position
        });
    });

    socket.on("raise-hand", ({ roomId, userId }) => {
        if (rooms[roomId]) {
            rooms[roomId].raisedHands[userId] = true;
            socket.to(roomId).emit("user-raised-hand", { userId });
        }
    });

    socket.on("lower-hand", ({ roomId, userId }) => {
        if (rooms[roomId]) {
            delete rooms[roomId].raisedHands[userId];
            socket.to(roomId).emit("user-lowered-hand", { userId });
        }
    });

    socket.on("mute-all", ({ roomId, senderId }) => {
        if (rooms[roomId] && rooms[roomId].participants.includes(senderId)) {
            rooms[roomId].participants.forEach(userId => {
                if (userId !== senderId) {
                    io.to(userId).emit("mute-all-request");
                }
            });
        }
    });

    socket.on("mute-user", ({ roomId, targetId }) => {
        if (rooms[roomId]?.participants.includes(socket.id)) {
            io.to(targetId).emit("mute-request");
        }
    });

    socket.on("kick-user", ({ roomId, targetId }) => {
        if (rooms[roomId]?.participants.includes(socket.id)) {
            const index = rooms[roomId].participants.indexOf(targetId);
            if (index !== -1) {
                rooms[roomId].participants.splice(index, 1);
                io.to(targetId).emit("kicked", { roomId });
                io.sockets.sockets.get(targetId)?.leave(roomId);
                io.to(roomId).emit("user-disconnected", { userId: targetId, roomId });
            }
        }
    });

    socket.on("cancel-waiting", ({ roomId }) => {
        const room = rooms[roomId];
        if (room) {
            room.waitingRoom = room.waitingRoom.filter(id => id !== socket.id);
            socket.to(roomId).emit("waiting-users-updated", {
                waitingUsers: room.waitingRoom.map(id => ({
                    id,
                    userData: activeSockets[id]
                }))
            });
        }
    });

    socket.on("start-screen-share", ({ roomId, userId }) => {
        if (rooms[roomId] && rooms[roomId].participants.includes(userId)) {
            rooms[roomId].screenSharing = userId;

            console.log(`User ${userId} started screen sharing in room ${roomId}`);
            io.to(roomId).emit("screen-sharing-started", { userId });
        }
    });

    socket.on("stop-screen-share", ({ roomId, userId }) => {
        if (rooms[roomId] && rooms[roomId].screenSharing === userId) {
            delete rooms[roomId].screenSharing;
            io.to(roomId).emit("screen-sharing-stopped", { userId });
        }
    });
});

server.listen(5001, () => console.log("Server running on port 5001"));