import { useEffect, useRef, useState } from "react"
import Peer from "simple-peer"
import io from "socket.io-client"
import { Phone, Copy, PhoneOff, Mic, Check, MicOff } from "lucide-react"

const socket = io.connect(window.location.origin)

const METERED_API_KEY = 'cc66ef89e25643621f5fc4f092ce45291770'
const METERED_URL = `https://ctrlaltdefeat.metered.live/api/v1/turn/credentials?apiKey=${METERED_API_KEY}`

// Fallback ICE servers in case the API fetch fails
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
		const iceServers = await response.json()
		return iceServers
	} catch (e) {
		console.warn('Failed to fetch TURN credentials, using fallback', e)
		return FALLBACK_ICE_SERVERS
	}
}

export function VideoCallTestPage() {
	const [ me, setMe ] = useState("")
	const [ stream, setStream ] = useState(null)
	const [ receivingCall, setReceivingCall ] = useState(false)
	const [ caller, setCaller ] = useState("")
	const [ callerSignal, setCallerSignal ] = useState()
	const [ callAccepted, setCallAccepted ] = useState(false)
	const [ idToCall, setIdToCall ] = useState("")
	const [ callEnded, setCallEnded] = useState(false)
	const [ callRejected, setCallRejected ] = useState(false)
	const [ name, setName ] = useState("")
	const [ copied, setCopied ] = useState(false)
	const myVideo = useRef()
	const userVideo = useRef()
	const connectionRef = useRef()

	useEffect(() => {
		if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
			console.error('Camera/mic not available. Use https:// or localhost instead of an IP address.')
			setStream(null)
		} else {
			navigator.mediaDevices.getUserMedia({ video: false, audio: true }).then((stream) => {
				setStream(stream)
				if (myVideo.current) {
					myVideo.current.srcObject = stream
				}
			}).catch(err => console.error(err))
		}

		socket.on("me", (id) => {
			setMe(id)
		})

		socket.on("callUser", (data) => {
			setReceivingCall(true)
			setCaller(data.from)
			setName(data.name)
			setCallerSignal(data.signal)
			setCallRejected(false)
			setCallEnded(false)
		})

		socket.on("callRejected", () => {
			setCallRejected(true)
			setCallEnded(true)
			if (connectionRef.current) {
				connectionRef.current.destroy()
			}
		})
	}, [])

	const callUser = async (id) => {
		if (!id) return;
		const iceServers = await getIceServers()
		const peer = new Peer({
			initiator: true,
			trickle: false,
			stream: stream,
			config: { iceServers }
		})

		peer.on("signal", (data) => {
			socket.emit("callUser", {
				userToCall: id,
				signalData: data,
				from: me,
				name: name || "Test User"
			})
		})

		peer.on("stream", (stream) => {
			if (userVideo.current) {
				userVideo.current.srcObject = stream
			}
		})

		socket.on("callAccepted", (signal) => {
			setCallAccepted(true)
			peer.signal(signal)
		})

		connectionRef.current = peer
	}

	const answerCall = async () => {
		setCallAccepted(true)
		const iceServers = await getIceServers()
		const peer = new Peer({
			initiator: false,
			trickle: false,
			stream: stream,
			config: { iceServers }
		})

		peer.on("signal", (data) => {
			socket.emit("answerCall", { signal: data, to: caller })
		})

		peer.on("stream", (stream) => {
			if (userVideo.current) {
				userVideo.current.srcObject = stream
			}
		})

		peer.signal(callerSignal)
		connectionRef.current = peer
	}

	const rejectCall = () => {
		setReceivingCall(false)
		socket.emit("rejectCall", { to: caller })
	}

	const leaveCall = () => {
		setCallEnded(true)
		if (connectionRef.current) {
			connectionRef.current.destroy()
		}
		window.location.reload()
	}

	const copyToClipboard = () => {
		navigator.clipboard.writeText(me)
		setCopied(true)
		setTimeout(() => setCopied(false), 2000)
	}

	return (
		<div className="min-h-screen bg-slate-900 text-white p-8">
			<h1 className="text-3xl font-bold text-center mb-8 text-orange-500">Voice Call Test</h1>

			{/* Call Status Card */}
			<div className="max-w-sm mx-auto mb-8">
				<div className={`bg-slate-800 p-8 rounded-3xl shadow-xl border text-center ${
					callAccepted && !callEnded
						? 'border-green-500/50 shadow-green-900/20'
						: 'border-slate-700'
				}`}>
					<div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-4 ${
						callAccepted && !callEnded
							? 'bg-green-500/20 text-green-400'
							: 'bg-slate-700 text-slate-400'
					}`}>
						{callAccepted && !callEnded
							? <Mic size={40} />
							: <MicOff size={40} />}
					</div>
					<p className="text-lg font-semibold">
						{callAccepted && !callEnded ? '🟢 Call Connected' : '⚪ No active call'}
					</p>
					{stream && !callAccepted && <p className="text-sm text-green-400 mt-1">✓ Mic ready</p>}
					{!navigator.mediaDevices && (
						<p className="text-xs text-red-400 mt-2">Mic blocked — use HTTPS or localhost</p>
					)}
				</div>
			</div>

			<div className="max-w-xl mx-auto bg-slate-800 p-8 rounded-3xl shadow-xl border border-slate-700">
				<div className="space-y-6">
					<div>
						<label className="block text-sm font-medium text-slate-300 mb-2">Your Name</label>
						<input
							type="text"
							value={name}
							onChange={(e) => setName(e.target.value)}
							placeholder="Enter your name"
							className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-xl focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 text-white transition-all"
						/>
					</div>

					<div>
						<label className="block text-sm font-medium text-slate-300 mb-2">Your ID</label>
						<div className="flex gap-2">
							<input
								type="text"
								value={me}
								readOnly
								placeholder="Connecting to signaling server..."
								className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-slate-400 font-mono focus:outline-none"
							/>
							<button onClick={copyToClipboard} className="px-5 py-3 bg-slate-700 hover:bg-slate-600 rounded-xl transition-colors flex items-center gap-2 font-medium">
								{copied ? <Check size={18} className="text-green-400" /> : <Copy size={18} />} 
								{copied ? "Copied" : "Copy"}
							</button>
						</div>
					</div>

					<div className="pt-6 border-t border-slate-700">
						<label className="block text-sm font-medium text-slate-300 mb-2">ID to Call</label>
						<div className="flex gap-2">
							<input
								type="text"
								value={idToCall}
								onChange={(e) => setIdToCall(e.target.value)}
								placeholder="Paste ID here"
								className="w-full px-4 py-3 bg-slate-900 border border-slate-700 rounded-xl focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 text-white font-mono transition-all"
							/>
							{callAccepted && !callEnded ? (
								<button onClick={leaveCall} className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-medium rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap">
									<PhoneOff size={20} /> End Call
								</button>
							) : (
								<button onClick={() => callUser(idToCall)} className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-medium rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shadow-lg shadow-green-900/20">
									<Phone size={20} /> Call
								</button>
							)}
						</div>
					</div>

					{callRejected && (
						<div className="p-4 bg-red-900/30 border border-red-500/50 rounded-xl text-red-400 text-center text-sm font-medium animate-in slide-in-from-top-2">
							The call was rejected or ended by the remote user.
						</div>
					)}
				</div>
			</div>

			{receivingCall && !callAccepted && (
				<div className="fixed inset-0 bg-slate-900/90 backdrop-blur-sm flex items-center justify-center z-50">
					<div className="bg-slate-800 p-8 rounded-3xl shadow-2xl border border-slate-700 text-center max-w-sm w-full mx-4 animate-in fade-in zoom-in duration-300">
						<div className="w-24 h-24 bg-orange-500/20 text-orange-500 rounded-full flex items-center justify-center mx-auto mb-6 relative">
							<div className="absolute inset-0 border-4 border-orange-500/30 rounded-full animate-ping"></div>
							<Phone size={48} className="animate-pulse" />
						</div>
						<h2 className="text-2xl font-bold mb-2">{name || "Someone"} is calling...</h2>
						<p className="text-slate-400 mb-8 font-medium">Incoming video call</p>
						
						<div className="flex gap-4 justify-center">
							<button onClick={rejectCall} className="flex-1 py-3.5 px-4 bg-red-600 hover:bg-red-700 text-white font-bold text-lg rounded-2xl flex items-center justify-center gap-2 transition-all hover:scale-105 active:scale-95 shadow-lg shadow-red-900/20">
								<PhoneOff size={24} /> Reject
							</button>
							<button onClick={answerCall} className="flex-1 py-3.5 px-4 bg-green-600 hover:bg-green-700 text-white font-bold text-lg rounded-2xl flex items-center justify-center gap-2 transition-all hover:scale-105 active:scale-95 shadow-lg shadow-green-900/20">
								<Phone size={24} /> Answer
							</button>
						</div>
					</div>
				</div>
			)}
			
			{/* Hidden audio elements to actually play the streams */}
			<audio ref={myVideo} autoPlay muted playsInline className="hidden" />
			<audio ref={userVideo} autoPlay playsInline className="hidden" />
		</div>
	)
}
