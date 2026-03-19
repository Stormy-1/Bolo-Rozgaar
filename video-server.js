import express from "express";
import http from "http";
import { Server } from "socket.io";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
	cors: {
		origin: "*",
		methods: ["GET", "POST"]
	}
});

// Track which socket belongs to which room
// Map<socketId, roomName>
const socketRooms = new Map();

io.on("connection", (socket) => {
	console.log("📞 Socket connected:", socket.id);

	// Send the socket its own ID
	socket.emit("me", socket.id);

	// ─── Join a job-based room ─────────────────────────────────────────
	socket.on("joinRoom", ({ jobId, userName, role }) => {
		const room = `job:${jobId}`;
		socket.join(room);
		socketRooms.set(socket.id, room);
		console.log(`👤 ${userName} (${role}) joined room ${room} [socket: ${socket.id}]`);

		// Notify others in the room that someone joined
		socket.to(room).emit("userJoined", {
			socketId: socket.id,
			userName,
			role
		});
	});

	// ─── Initiate a call to everyone else in the room ──────────────────
	// Lightweight notification (no WebRTC signal) — just to show "incoming call" overlay
	socket.on("callRequest", (data) => {
		const room = socketRooms.get(socket.id);
		if (room) {
			const jobId = room.replace("job:", "");
			// Broadcast globally so client portal receives it regardless of room membership
			io.emit("callRequest", {
				from: socket.id,
				name: data.name,
				jobId
			});
			console.log(`📲 Call request broadcast globally for job ${jobId} by ${socket.id}`);
		}
	});

	// Full WebRTC signal — only sent when both parties are on CallPage
	socket.on("callUser", (data) => {
		const room = socketRooms.get(socket.id);
		if (room) {
			const jobId = room.replace("job:", "");
			// Broadcast to everyone else in the room
			socket.to(room).emit("callUser", {
				signal: data.signalData,
				from: socket.id,
				name: data.name,
				jobId
			});
			console.log(`📲 Call initiated in room ${room} by ${socket.id}`);
		} else if (data.userToCall) {
			// Fallback: direct socket-to-socket (for /video-test compatibility)
			io.to(data.userToCall).emit("callUser", {
				signal: data.signalData,
				from: data.from || socket.id,
				name: data.name
			});
		}
	});

	// ─── Answer a call ─────────────────────────────────────────────────
	socket.on("answerCall", (data) => {
		io.to(data.to).emit("callAccepted", data.signal);
		console.log(`✅ Call answered: ${socket.id} → ${data.to}`);
	});

	// ─── Reject a call ─────────────────────────────────────────────────
	socket.on("rejectCall", (data) => {
		if (data.to) {
			io.to(data.to).emit("callRejected");
		} else {
			const room = socketRooms.get(socket.id);
			if (room) socket.to(room).emit("callRejected");
		}
	});

	// ─── End call ──────────────────────────────────────────────────────
	socket.on("endCall", () => {
		const room = socketRooms.get(socket.id);
		if (room) {
			socket.to(room).emit("callEnded");
			console.log(`📴 Call ended in room ${room} by ${socket.id}`);
		}
	});

	// ─── Disconnect ────────────────────────────────────────────────────
	socket.on("disconnect", () => {
		const room = socketRooms.get(socket.id);
		if (room) {
			// Only notify room that user left, NOT that call ended
			// (the ClientPortalPage socket disconnects when navigating to CallPage)
			socket.to(room).emit("userLeft", { socketId: socket.id });
			socketRooms.delete(socket.id);
		}
		console.log("📴 Socket disconnected:", socket.id);
	});
});

const PORT = 5001;
server.listen(PORT, () => console.log(`📞 WebRTC signaling server running on port ${PORT}`));
