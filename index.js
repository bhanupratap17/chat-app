const http = require("http");
const express = require("express");
const path = require("path");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Create public directory structure
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
  return res.sendFile(path.join(__dirname, "public", "index.html"));
});

let users = {}; // Store connected users and their nicknames

io.on("connection", (socket) => {
  console.log(`User connected: ${socket.id}`);

  // Set nickname
  socket.on("set nickname", (nickname) => {
    users[socket.id] = nickname;
    
    // Emit updated user list to all clients
    io.emit("user list", Object.values(users));
    
    // Notify other users that someone joined
    socket.broadcast.emit("user joined", { nickname });
    
    console.log(`${nickname} joined the chat`);
  });

  // Chat message
  socket.on("chat message", (message) => {
    const nickname = users[socket.id];
    if (nickname) {
      // Broadcast message to all other users (sender gets it immediately in UI)
      socket.broadcast.emit("chat message", { 
        message, 
        sender: nickname,
        timestamp: new Date().toISOString()
      });
      
      console.log(`${nickname}: ${message}`);
    }
  });

  // Typing indicator
  socket.on("typing", () => {
    const nickname = users[socket.id];
    if (nickname) {
      socket.broadcast.emit("typing", { sender: nickname });
    }
  });

  // Disconnect
  socket.on("disconnect", () => {
    const nickname = users[socket.id];
    if (nickname) {
      // Notify other users that someone left
      socket.broadcast.emit("user left", { nickname });
      
      // Remove user and update user list
      delete users[socket.id];
      io.emit("user list", Object.values(users));
      
      console.log(`${nickname} left the chat`);
    }
    console.log(`User disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`WhatsApp Chat Server listening on port ${PORT}`);
});