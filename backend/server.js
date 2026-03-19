require("dotenv").config();

// Fix: Override DNS to use Google DNS (8.8.8.8) to resolve MongoDB Atlas SRV records
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

// CORS — allow Vite dev server, HTTPS, and local network IPs (for mobile testing)
app.use(cors({
    origin: function (origin, callback) {
        // Allow all origins during local development
        callback(null, true);
    },
    credentials: true,
}));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// ─── MongoDB Connection ───────────────────────────────────────────────────────
mongoose
    .connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 10000,
        family: 4,
    })
    .then(() => console.log("✅ MongoDB Connected"))
    .catch((err) => console.log("❌ MongoDB Error:", err.message));

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use("/api/users", require("./routes/users"));
app.use("/api/customers", require("./routes/customers"));
app.use("/api/workers", require("./routes/workers"));
app.use("/api/professions", require("./routes/professions"));
app.use("/api/jobs", require("./routes/jobs"));
app.use("/api/payments", require("./routes/payments"));
app.use("/api/ratings", require("./routes/ratings"));
app.use("/api/notifications", require("./routes/notifications"));
app.use("/api/emergencies", require("./routes/emergencies"));
app.use("/api/admins", require("./routes/admins"));
app.use("/api/quotes", require("./routes/quotes"));

// ─── Masked Call (Dummy) ─────────────────────────────────────────────────────
app.post("/api/masked-call", (req, res) => {
    const { worker_id, job_id } = req.body;
    if (!worker_id || !job_id) {
        return res.status(400).json({ error: "worker_id and job_id are required" });
    }
    // Simulate masked number generation
    const masked_number = "+91-" + Math.floor(1000000000 + Math.random() * 9000000000);
    res.json({
        masked_number,
        session_id: `call_${Date.now()}`,
        expires_in: 300,
        message: "Masked call session created"
    });
});

// ─── Health Check ────────────────────────────────────────────────────────────
app.get("/", (req, res) => {
    res.json({ status: "ok", message: "LOC8W1 Backend is running 🚀" });
});

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
    res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

// ─── HTTP + Socket.IO Server ──────────────────────────────────────────────────
const http = require("http");
const { Server } = require("socket.io");

const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: "*", methods: ["GET", "POST"] }
});

// Track which socket belongs to which room: Map<socketId, roomName>
const socketRooms = new Map();

io.on("connection", (socket) => {
    console.log("📞 Socket connected:", socket.id);
    socket.emit("me", socket.id);

    // ─── Join a job-based room ────────────────────────────────────────────
    socket.on("joinRoom", ({ jobId, userName, role }) => {
        const room = `job:${jobId}`;
        socket.join(room);
        socketRooms.set(socket.id, room);
        console.log(`👤 ${userName} (${role}) joined room ${room}`);
        socket.to(room).emit("userJoined", { socketId: socket.id, userName, role });
    });

    // ─── Ring notification (global broadcast, client filters by jobId) ────
    socket.on("callRequest", (data) => {
        const room = socketRooms.get(socket.id);
        if (room) {
            const jobId = room.replace("job:", "");
            io.emit("callRequest", { from: socket.id, name: data.name, jobId });
            console.log(`📲 Call request broadcast for job ${jobId}`);
        }
    });

    // ─── Full WebRTC offer signal ─────────────────────────────────────────
    socket.on("callUser", (data) => {
        const room = socketRooms.get(socket.id);
        if (room) {
            socket.to(room).emit("callUser", {
                signal: data.signalData,
                from: socket.id,
                name: data.name,
                jobId: room.replace("job:", "")
            });
        } else if (data.userToCall) {
            io.to(data.userToCall).emit("callUser", {
                signal: data.signalData,
                from: socket.id,
                name: data.name
            });
        }
    });

    // ─── WebRTC answer ───────────────────────────────────────────────────
    socket.on("answerCall", (data) => {
        io.to(data.to).emit("callAccepted", data.signal);
    });

    // ─── End / reject call ───────────────────────────────────────────────
    socket.on("endCall", () => {
        const room = socketRooms.get(socket.id);
        if (room) socket.to(room).emit("callEnded");
    });

    socket.on("rejectCall", (data) => {
        if (data?.to) io.to(data.to).emit("callRejected");
    });

    // ─── Disconnect ──────────────────────────────────────────────────────
    socket.on("disconnect", () => {
        const room = socketRooms.get(socket.id);
        if (room) {
            socket.to(room).emit("userLeft", { socketId: socket.id });
            socketRooms.delete(socket.id);
        }
        console.log("📴 Socket disconnected:", socket.id);
    });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});