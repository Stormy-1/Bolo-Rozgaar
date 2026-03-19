import { useEffect, useRef, useState, useCallback } from "react"
import { useParams, useSearchParams, useNavigate } from "react-router"
import Peer from "simple-peer"
import io from "socket.io-client"
import { Phone, PhoneOff, Mic, MicOff, ArrowLeft, Loader2 } from "lucide-react"

const METERED_API_KEY = 'cc66ef89e25643621f5fc4f092ce45291770'
const METERED_URL = `https://ctrlaltdefeat.metered.live/api/v1/turn/credentials?apiKey=${METERED_API_KEY}`

const FALLBACK_ICE_SERVERS = [
	{ urls: 'stun:stun.relay.metered.ca:80' },
	{
		urls: 'turn:asia.relay.metered.ca:80',
		username: 'e248433e9780ac569f866067',
		credential: '6ZGnf50Vkxw4OPcB',
	},
	{
		urls: 'turn:asia.relay.metered.ca:80?transport=tcp',
		username: 'e248433e9780ac569f866067',
		credential: '6ZGnf50Vkxw4OPcB',
	},
	{
		urls: 'turn:asia.relay.metered.ca:443',
		username: 'e248433e9780ac569f866067',
		credential: '6ZGnf50Vkxw4OPcB',
	},
	{
		urls: 'turns:asia.relay.metered.ca:443?transport=tcp',
		username: 'e248433e9780ac569f866067',
		credential: '6ZGnf50Vkxw4OPcB',
	},
]

async function getIceServers() {
	try {
		const response = await fetch(METERED_URL)
		return await response.json()
	} catch (e) {
		console.warn('Failed to fetch TURN credentials, using fallback', e)
		return FALLBACK_ICE_SERVERS
	}
}

export function CallPage() {
	const { jobId } = useParams()
	const [searchParams] = useSearchParams()
	const navigate = useNavigate()
	const role = searchParams.get('role') || 'worker'
	const callerName = searchParams.get('name') || (role === 'worker' ? 'Worker' : 'Client')

	const [status, setStatus] = useState('connecting')
	const [remoteName, setRemoteName] = useState('')
	const [muted, setMuted] = useState(false)
	const [callDuration, setCallDuration] = useState(0)

	const socketRef = useRef(null)
	const streamRef = useRef(null)
	const peerRef = useRef(null)
	const myAudioRef = useRef(null)
	const remoteAudioRef = useRef(null)
	const timerRef = useRef(null)
	const callInitiatedRef = useRef(false)

	const startTimer = useCallback(() => {
		if (timerRef.current) return // don't start twice
		timerRef.current = setInterval(() => {
			setCallDuration(prev => prev + 1)
		}, 1000)
	}, [])

	const formatDuration = (seconds) => {
		const m = Math.floor(seconds / 60).toString().padStart(2, '0')
		const s = (seconds % 60).toString().padStart(2, '0')
		return `${m}:${s}`
	}

	const cleanup = useCallback(() => {
		if (peerRef.current) {
			try { peerRef.current.destroy() } catch (e) { /* ignore */ }
			peerRef.current = null
		}
		if (timerRef.current) {
			clearInterval(timerRef.current)
			timerRef.current = null
		}
		callInitiatedRef.current = false
	}, [])

	useEffect(() => {
		// Guard against React StrictMode double-invoke
		if (socketRef.current?.connected) return
		let socket
		let mounted = true

		const init = async () => {
			// 1. Get audio stream
			try {
				const localStream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true })
				if (!mounted) { localStream.getTracks().forEach(t => t.stop()); return }
				streamRef.current = localStream
				if (myAudioRef.current) myAudioRef.current.srcObject = localStream
				console.log("🎤 Mic ready")
			} catch (err) {
				console.error('Mic access error:', err)
				if (mounted) setStatus('ended')
				return
			}

			// 2. Connect via Vite proxy → backend port 5000 (same port = no firewall issues)
			socket = io.connect(window.location.origin, {
				transports: ['websocket', 'polling'],
				reconnectionAttempts: 5
			})
			socketRef.current = socket

			socket.on("connect", () => {
				if (!mounted) return
				console.log("🔌 Connected to signaling server:", socket.id)

				// 3. Join the job room
				socket.emit("joinRoom", { jobId, userName: callerName, role })
				
				if (role === 'worker') {
					setStatus('waiting')
					// Ring the client — retry every 3s until they join
					const sendRing = () => {
						socket.emit("callRequest", { name: callerName })
						console.log("🔔 Worker: ringing client...")
					}
					sendRing()
					const ringInterval = setInterval(() => {
						if (!mounted || callInitiatedRef.current) {
							clearInterval(ringInterval)
							return
						}
						sendRing()
					}, 3000)
					// Store interval so we can clear on unmount
					socket._ringInterval = ringInterval
				} else {
					setStatus('waiting')
				}
			})

			socket.on("connect_error", (err) => {
				console.error("Socket connection error:", err.message)
			})

			// ─── Worker: when client joins the room, initiate the call ───
			socket.on("userJoined", ({ socketId, userName, role: joinedRole }) => {
				if (!mounted) return
				console.log(`👤 ${userName} (${joinedRole}) joined room`)
				setRemoteName(userName)

				if (role === 'worker' && joinedRole === 'client' && !callInitiatedRef.current) {
					callInitiatedRef.current = true
					console.log("📲 Worker: initiating call to client...")
					setTimeout(() => {
						if (!mounted) return
						doInitiateCall(socket)
					}, 800)
				}
			})

			// ─── Client: receive the worker's call signal and auto-answer ───
			socket.on("callUser", (data) => {
				if (!mounted) return
				console.log("📞 Received call signal from:", data.from, data.name)
				setRemoteName(data.name || 'Worker')

				if (role === 'client') {
					setStatus('ringing')
					console.log("📲 Client: auto-answering call...")
					setTimeout(() => {
						if (!mounted) return
						doAnswerCall(socket, data)
					}, 300)
				}
			})

			// ─── Call accepted by client ───
			socket.on("callAccepted", (signal) => {
				if (!mounted) return
				console.log("✅ Call accepted! Connecting...")
				setStatus('connected')
				startTimer()
				try {
					if (peerRef.current && !peerRef.current.destroyed) {
						peerRef.current.signal(signal)
					}
				} catch (err) {
					console.error("Error signaling peer:", err)
				}
			})

			socket.on("callRejected", () => {
				if (!mounted) return
				console.log("❌ Call rejected")
				setStatus('ended')
				cleanup()
			})

			socket.on("callEnded", () => {
				if (!mounted) return
				console.log("📴 Call ended by other party")
				setStatus('ended')
				cleanup()
			})
		}

		// ─── Initiate call (worker side) ──────────────────────────────
		const doInitiateCall = async (sock) => {
			const stream = streamRef.current
			if (!stream) { console.error("No audio stream!"); return }

			setStatus('ringing')
			try {
				const iceServers = await getIceServers()
				const peer = new Peer({
					initiator: true,
					trickle: false,
					stream: stream,
					config: { iceServers }
				})

				peer.on("signal", (data) => {
					console.log("📡 Worker sending signal to room")
					sock.emit("callUser", { signalData: data, name: callerName })
				})

				peer.on("stream", (remoteStream) => {
					console.log("🔊 Got remote audio stream!")
					if (remoteAudioRef.current) {
						remoteAudioRef.current.srcObject = remoteStream
					}
				})

				peer.on("error", (err) => {
					console.error("Peer error (worker):", err)
				})

				peer.on("close", () => {
					console.log("Peer closed (worker)")
				})

				peerRef.current = peer
			} catch (err) {
				console.error("Failed to initiate call:", err)
				setStatus('ended')
			}
		}

		// ─── Answer call (client side) ───────────────────────────────
		const doAnswerCall = async (sock, callData) => {
			const stream = streamRef.current
			if (!stream) { console.error("No audio stream!"); return }

			try {
				const iceServers = await getIceServers()
				const peer = new Peer({
					initiator: false,
					trickle: false,
					stream: stream,
					config: { iceServers }
				})

				peer.on("signal", (data) => {
					console.log("📡 Client sending answer signal")
					sock.emit("answerCall", { signal: data, to: callData.from })
				})

				peer.on("stream", (remoteStream) => {
					console.log("🔊 Got remote audio stream!")
					if (remoteAudioRef.current) {
						remoteAudioRef.current.srcObject = remoteStream
					}
				})

				peer.on("error", (err) => {
					console.error("Peer error (client):", err)
				})

				peer.on("close", () => {
					console.log("Peer closed (client)")
				})

				peer.signal(callData.signal)
				peerRef.current = peer
				setStatus('connected')
				startTimer()
			} catch (err) {
				console.error("Failed to answer call:", err)
				setStatus('ended')
			}
		}

		init()

		return () => {
			mounted = false
			cleanup()
			if (socket) {
				if (socket._ringInterval) clearInterval(socket._ringInterval)
				socket.disconnect()
			}
			if (streamRef.current) {
				streamRef.current.getTracks().forEach(t => t.stop())
				streamRef.current = null
			}
		}
	// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [jobId, role, callerName])

	const handleEndCall = () => {
		if (socketRef.current) socketRef.current.emit("endCall")
		setStatus('ended')
		cleanup()
	}

	const handleGoBack = () => {
		navigate(role === 'worker' ? '/worker' : '/client', { replace: true })
	}

	const toggleMute = () => {
		if (streamRef.current) {
			streamRef.current.getAudioTracks().forEach(track => {
				track.enabled = !track.enabled
			})
			setMuted(!muted)
		}
	}

	const statusConfig = {
		connecting: { text: 'Connecting...', color: '#F97316', bg: 'rgba(249,115,22,0.15)' },
		waiting: { text: 'Waiting for other party...', color: '#3B82F6', bg: 'rgba(59,130,246,0.15)' },
		ringing: { text: 'Ringing...', color: '#F97316', bg: 'rgba(249,115,22,0.15)' },
		connected: { text: `Connected — ${formatDuration(callDuration)}`, color: '#16A34A', bg: 'rgba(22,163,74,0.15)' },
		ended: { text: 'Call Ended', color: '#EF4444', bg: 'rgba(239,68,68,0.15)' },
	}

	const cfg = statusConfig[status]

	return (
		<div className="min-h-screen flex flex-col items-center justify-center p-6"
			style={{ background: 'linear-gradient(180deg, #0F172A 0%, #1E293B 100%)' }}>

			{status === 'ended' && (
				<button onClick={handleGoBack}
					className="absolute top-6 left-6 flex items-center gap-2 text-slate-400 hover:text-white transition-colors">
					<ArrowLeft size={20} /> Back
				</button>
			)}

			<div className="relative mb-8">
				<div className="w-32 h-32 rounded-full flex items-center justify-center text-5xl"
					style={{ background: cfg.bg }}>
					{status === 'connected' ? '🟢' : status === 'ended' ? '🔴' : '📞'}
				</div>
				{(status === 'ringing' || status === 'waiting') && (
					<div className="absolute inset-0 rounded-full animate-ping"
						style={{ border: `3px solid ${cfg.color}`, opacity: 0.3 }} />
				)}
			</div>

			<h1 className="text-white text-2xl font-bold mb-2">
				{remoteName || (role === 'worker' ? 'Client' : 'Worker')}
			</h1>

			<div className="flex items-center gap-2 mb-2">
				{(status === 'connecting' || status === 'waiting' || status === 'ringing') && (
					<Loader2 className="w-4 h-4 animate-spin" style={{ color: cfg.color }} />
				)}
				<span className="text-lg font-medium" style={{ color: cfg.color }}>
					{cfg.text}
				</span>
			</div>

			<span className="text-xs font-mono px-3 py-1 rounded-full mb-12"
				style={{ background: 'rgba(255,255,255,0.1)', color: '#94A3B8' }}>
				Job: {jobId?.slice(-8)}
			</span>

			<div className="flex items-center gap-6">
				{status !== 'ended' && (
					<>
						<button onClick={toggleMute}
							className="w-16 h-16 rounded-full flex items-center justify-center transition-all active:scale-90"
							style={{
								background: muted ? '#EF4444' : 'rgba(255,255,255,0.1)',
								border: muted ? 'none' : '1px solid rgba(255,255,255,0.2)'
							}}>
							{muted ? <MicOff className="w-7 h-7 text-white" /> : <Mic className="w-7 h-7 text-white" />}
						</button>

						<button onClick={handleEndCall}
							className="w-20 h-20 rounded-full flex items-center justify-center transition-all active:scale-90"
							style={{
								background: 'linear-gradient(135deg, #EF4444, #DC2626)',
								boxShadow: '0 8px 30px rgba(239,68,68,0.4)'
							}}>
							<PhoneOff className="w-9 h-9 text-white" />
						</button>
					</>
				)}

				{status === 'ended' && (
					<button onClick={handleGoBack}
						className="px-8 py-4 rounded-2xl text-white font-bold text-lg flex items-center gap-3 transition-all active:scale-95"
						style={{
							background: 'linear-gradient(135deg, #3B82F6, #2563EB)',
							boxShadow: '0 8px 30px rgba(59,130,246,0.3)'
						}}>
						<ArrowLeft size={22} /> Go Back
					</button>
				)}
			</div>

			<audio ref={myAudioRef} autoPlay muted playsInline className="hidden" />
			<audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />
		</div>
	)
}
