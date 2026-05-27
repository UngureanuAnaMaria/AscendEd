import React, { useEffect, useRef, useState, useCallback } from "react";
import io from "socket.io-client";
import "./Test.css";
import { motion } from 'framer-motion';
import { FaVideo, FaVideoSlash, FaCamera, FaBan, FaSignOutAlt, FaUser, FaThLarge, FaDesktop, FaUserTimes, FaExclamationTriangle } from 'react-icons/fa';
import { VscUnmute, VscMute } from "react-icons/vsc";
import { MdScreenShare, MdStopScreenShare } from 'react-icons/md';
import axios from 'axios';


// Create conexiune WerRTC cu server
const token = localStorage.getItem("token");
const socket = io("http://localhost:5001", {
    transports: ["websocket"], // Direct WebSocket (fără fallback la polling - repeatedly requests data from a server at regular intervals)
    withCredentials: true, // permite trimite cookie uri (permite autentificarea)
    auth: { token } // trimite tokenul de autentificare la server
});

const rtcConfig = {
    iceServers: [
        {
            urls: 'stun:stun.1.google.com:19302'
        },
        {
            url: 'turn:turn.anyfirewall.com:443?transport=tcp',
            credential: 'webrtc',
            username: 'webrtc'
        }
    ],
};


const Test = React.memo(function Test() {
    const [roomId, setRoomId] = useState("");
    const [inCall, setInCall] = useState(false);
    const [users, setUsers] = useState([]);
    const [errorMessage, setErrorMessage] = useState("");

    const [isMuted, setIsMuted] = useState(true);
    const [isVideoDisabled, setIsVideoDisabled] = useState(true);
    const [videoDevices, setVideoDevices] = useState([]);
    const [audioDevices, setAudioDevices] = useState([]);
    const [selectedVideoDeviceId, setSelectedVideoDeviceId] = useState("");
    const [selectedAudioDeviceId, setSelectedAudioDeviceId] = useState("");

    const [screenSharingStream, setScreenSharingStream] = useState(null);
    const [selectedEmoji, setSelectedEmoji] = useState("");
    const [chatMessage, setChatMessage] = useState("");
    const [chatMessages, setChatMessages] = useState([]);

    const [emoji, setEmoji] = useState("");
    const [showEmoji, setShowEmoji] = useState(false);
    const [emojiPosition, setEmojiPosition] = useState({ top: 0, left: 0 });
    const floatingEmojiList = ["👍", "👎", "👏", "😂", "😍", "😮", "🔥", "🎉"];
    const [showFloatingEmojiPicker, setShowFloatingEmojiPicker] = useState(false);
    const [raisedHands, setRaisedHands] = useState({});

    const localVideoRef = useRef(null);
    const previewVideoRef = useRef(null);
    const previewAudioRef = useRef(null);
    const remoteVideosRef = useRef({});
    const localStreamRef = useRef(null); // Flux media local
    const previewStreamRef = useRef(null);
    const remoteStreams = useRef({});

    const peerConnections = useRef({}); // Conectiuni WebRTC
    const pendingIceCandidates = useRef({});

    // Memoize remote users to prevent unnecessary re-renders
    const remoteUsers = useRef([]);
    const [_, forceUpdate] = useState(); // Used to force re-render when needed


    const [userData, setUserData] = useState({});
    const [isHost, setIsHost] = useState(false);
    const [isWaitingForApproval, setIsWaitingForApproval] = useState(false);
    const [waitingUsers, setWaitingUsers] = useState([]);

    const [isScreenSharing, setIsScreenSharing] = useState(false);
    const [screenSharingUser, setScreenSharingUser] = useState(null);
    const screenSharingStreamRef = useRef(null);

    const [showOptions, setShowOptions] = useState(false);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (showOptions && !e.target.closest('.participant-actions')) {
                setShowOptions(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [showOptions]);


    const [currentTime, setCurrentTime] = useState(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    );

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    const [viewMode, setViewMode] = useState('gallery');
    const [hasScreenShare, setHasScreenShare] = useState(false);

    const [activeSpeaker, setActiveSpeaker] = useState(null);
    const audioContextRef = useRef(null);
    const analysersRef = useRef({});

    // detect vorbitor cu cel mai mare nivel audio
    useEffect(() => {
        if (!inCall || screenSharingUser) return;

        // Creates a new Web Audio API context for audio processing, with fallback for older browsers.
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
        const analysers = {}; // audio analysers pentru fiecare utilizator

        // Adauga analizor pentru stream-ul local (daca nu suntem mute)
        if (!isMuted && localStreamRef.current) {
            const source = audioContextRef.current.createMediaStreamSource(localStreamRef.current); // audio source din fluxul local
            const analyser = audioContextRef.current.createAnalyser();
            analyser.fftSize = 32;
            source.connect(analyser);
            analysers[socket.id] = analyser;
        }

        // analizoare pentru toți participanții
        users.forEach(userId => {
            const stream = remoteStreams.current[userId];
            if (stream) {
                const audioTracks = stream.getAudioTracks();
                if (audioTracks.length > 0 && audioTracks[0].enabled) {
                    const source = audioContextRef.current.createMediaStreamSource(stream);
                    const analyser = audioContextRef.current.createAnalyser();
                    analyser.fftSize = 32;
                    source.connect(analyser);
                    analysers[userId] = analyser;
                }
            }
        });

        analysersRef.current = analysers; //  Saves all analyzers in a ref for persistent access.

        const checkAudioLevels = () => {
            const audioLevels = {};
            let maxLevel = 0;
            let currentSpeaker = null;

            // Verifică nivelul audio pentru toți utilizatorii
            /*For each analyzer:

             Creates a data array for frequency analysis

             Gets frequency data (0-255 values)

             Finds the maximum value (loudest frequency)

             Stores level for each user

             Tracks the user with highest level above threshold (10) */
            Object.keys(analysersRef.current).forEach(userId => {
                const analyser = analysersRef.current[userId];
                const dataArray = new Uint8Array(analyser.frequencyBinCount);
                analyser.getByteFrequencyData(dataArray);
                const level = Math.max(...dataArray);
                audioLevels[userId] = level;

                if (level > maxLevel && level > 10) {
                    maxLevel = level;
                    currentSpeaker = userId;
                }
            });

            // Actualizează doar dacă s-a schimbat vorbitorul
            if (currentSpeaker !== activeSpeaker) {
                setActiveSpeaker(currentSpeaker);
            }
        };

        const interval = setInterval(checkAudioLevels, 300);
        /*Clears the interval when effect unmounts 
          Closes audio context to release resources */
        return () => {
            clearInterval(interval);
            if (audioContextRef.current) {
                audioContextRef.current.close();
            }
        };
    }, [users, inCall, isMuted]);


    useEffect(() => {
        if ((viewMode === 'speaker' && activeSpeaker === socket.id) || !activeSpeaker) {
            setViewMode('gallery');
        }
    }, [activeSpeaker, viewMode, socket.id]);


    useEffect(() => {
        if (!inCall) return;

        const screenShareUser = users.find(userId =>
            remoteStreams.current[userId]?.getVideoTracks()?.some(track =>
                track.kind === 'video' && track.label.includes('screen')
            )
        );

        if (screenShareUser) {
            setActiveSpeaker(screenShareUser);
        }

    }, [users, remoteStreams.current, viewMode]);


    const createPeerConnection = useCallback(async (userId, isInitiator) => {
        // Cleanup existing connection if in a bad state
        if (peerConnections.current[userId] &&
            ['closed', 'failed', 'disconnected'].includes(peerConnections.current[userId].connectionState)) {
            peerConnections.current[userId].close();
            delete peerConnections.current[userId];
        }

        // Return existing good connection
        if (peerConnections.current[userId]) {
            console.log(`Existing PC found for ${userId}, state: ${peerConnections.current[userId].connectionState}`);
            return peerConnections.current[userId];
        }

        console.log(`Creating new PC for ${userId}, initiator: ${isInitiator}`);
        const pc = new RTCPeerConnection(rtcConfig);
        peerConnections.current[userId] = pc;

        // Initialize remote stream if not exists
        if (!remoteStreams.current[userId]) {
            remoteStreams.current[userId] = new MediaStream();
        }

        // State change handlers
        pc.onsignalingstatechange = () => {
            console.log(`Signaling state with ${userId}: ${pc.signalingState}`);
        };

        pc.oniceconnectionstatechange = () => {
            console.log(`ICE state with ${userId}: ${pc.iceConnectionState}`);
            if (['disconnected', 'failed'].includes(pc.iceConnectionState)) {
                // Clean up if connection fails
                setTimeout(() => {
                    if (['disconnected', 'failed'].includes(pc.iceConnectionState)) {
                        pc.close();
                        delete peerConnections.current[userId];
                    }
                }, 2000);
            }
        };

        pc.onconnectionstatechange = () => {
            console.log(`Connection state with ${userId}: ${pc.connectionState}`);
        };

        // Track event handler
        // pc.ontrack = (event) => {
        //     console.log(`Track event from ${userId}`, event.streams);
        //     if (!event.streams || event.streams.length === 0) return;

        //     event.streams[0].getTracks().forEach(track => {
        //         if (!remoteStreams.current[userId].getTracks().some(t => t.id === track.id)) {
        //             console.log(`Adding ${track.kind} track to ${userId}'s stream`);
        //             remoteStreams.current[userId].addTrack(track);
        //         }
        //     });

        //     // Update video element
        //     const videoElement = remoteVideosRef.current[userId];
        //     if (videoElement) {
        //         videoElement.srcObject = remoteStreams.current[userId];
        //         videoElement.play().catch(e => console.log("Video play error:", e));
        //     }
        // };
        pc.ontrack = (event) => {
            if (!event.streams || event.streams.length === 0) return;

            // Verificați dacă este un stream de screen share
            const isScreenShare = event.streams[0].getVideoTracks().some(track =>
                track.kind === 'video' && track.label.includes('screen')
            );

            const streamId = isScreenShare ? `screen-${userId}` : userId;

            if (!remoteStreams.current[streamId]) {
                remoteStreams.current[streamId] = new MediaStream();
            }

            event.streams[0].getTracks().forEach(track => {
                if (!remoteStreams.current[streamId].getTracks().some(t => t.id === track.id)) {
                    remoteStreams.current[streamId].addTrack(track);
                }
            });

            // Actualizați elementul video corespunzător
            const videoElement = remoteVideosRef.current[streamId];
            if (videoElement) {
                videoElement.srcObject = remoteStreams.current[streamId];
                videoElement.play().catch(e => console.log("Video play error:", e));
            }
        };

        // Add local tracks for all cases (both initiator and receiver)
        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach(track => {
                try {
                    // Check if track already added
                    const senders = pc.getSenders();
                    if (!senders.some(sender => sender.track === track)) {
                        pc.addTrack(track, localStreamRef.current);
                    }
                } catch (error) {
                    console.error("Error adding track:", error);
                }
            });
        }

        // Only create offer if initiator
        if (isInitiator) {
            try {
                const offer = await pc.createOffer({
                    offerToReceiveAudio: true,
                    offerToReceiveVideo: true
                });
                await pc.setLocalDescription(offer);
                socket.emit("offer", {
                    offer: pc.localDescription,
                    receiver: userId,
                    roomId
                });
                console.log(`Offer created and sent to ${userId}`);
            } catch (err) {
                console.error("Offer creation error:", err);
                pc.close();
                delete peerConnections.current[userId];
                throw err; // Re-throw to handle in calling function
            }
        }

        // ICE candidate handler
        pc.onicecandidate = (event) => {
            if (event.candidate) {
                socket.emit("ice-candidate", {
                    candidate: event.candidate,
                    receiver: userId,
                    roomId,
                });
                console.log(`Sent ICE candidate to ${userId}`);
            }
        };

        // Process any pending ICE candidates
        if (pendingIceCandidates.current[userId]) {
            pendingIceCandidates.current[userId].forEach(candidate => {
                pc.addIceCandidate(new RTCIceCandidate(candidate))
                    .catch(e => console.error("Error adding pending ICE candidate:", e));
            });
            delete pendingIceCandidates.current[userId];
        }

        // if (isScreenSharing && screenSharingStreamRef.current) {
        //     screenSharingStreamRef.current.getTracks().forEach(track => {
        //         try {
        //             pc.addTrack(track, screenSharingStreamRef.current);
        //         } catch (error) {
        //             console.error("Error adding screen share track:", error);
        //         }
        //     });
        // }

        return pc;
    }, [roomId, isScreenSharing]);

    const createRoom = async () => {
        try {
            setErrorMessage("");

            socket.emit("create-room");

            const { roomId } = await new Promise(resolve => {
                socket.once("room-created", resolve);
            });

            setRoomId(roomId);
            setIsHost(true);
            await joinRoom(roomId);
        } catch (error) {
            console.error("Error creating room:", error);
            setErrorMessage("Failed to create room: " + error.message);
        }
    };

    const joinRoom = async (id) => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: selectedVideoDeviceId ? { deviceId: { exact: selectedVideoDeviceId } } : false,
                audio: selectedAudioDeviceId ? { deviceId: { exact: selectedAudioDeviceId } } : false
            });

            setIsVideoDisabled(!stream.video);
            setIsMuted(!stream.audio);

            if (isVideoDisabled) {
                stream.getVideoTracks().forEach(track => track.enabled = false);
            }
            if (isMuted) {
                stream.getAudioTracks().forEach(track => track.enabled = false);
            }

            localStreamRef.current = stream;
            if (localVideoRef.current) {
                localVideoRef.current.srcObject = stream;
            }

            setViewMode('gallery');

            socket.emit("join-room", String(id));
        } catch (error) {
            console.error("Error joining room:", error);
            setErrorMessage("Failed to join room!");
        }
    };


    // set local stream to local video - altfel nu se va afisa
    useEffect(() => {
        if (localVideoRef.current && localStreamRef.current) {
            localVideoRef.current.srcObject = localStreamRef.current;
        }
    }, [localStreamRef.current, inCall, viewMode]);


    const leaveRoom = useCallback(() => {
        try {
            // Clean local stream
            if (localStreamRef.current) {
                localStreamRef.current.getTracks().forEach(track => track.stop());
                localStreamRef.current = null;
            }

            // Clean all peer connections
            Object.keys(peerConnections.current).forEach(userId => {
                peerConnections.current[userId].close();
                delete peerConnections.current[userId];
            });

            // Clean all remote videos
            Object.keys(remoteVideosRef.current).forEach(userId => {
                const videoElement = remoteVideosRef.current[userId];
                if (videoElement?.srcObject) {
                    videoElement.srcObject.getTracks().forEach(track => track.stop());
                    videoElement.srcObject = null;
                }
                delete remoteVideosRef.current[userId];
            });

            // Clean all remote streams
            Object.keys(remoteStreams.current).forEach(userId => {
                remoteStreams.current[userId].getTracks().forEach(track => track.stop());
                delete remoteStreams.current[userId];
            });

            if (roomId) {
                socket.emit("leave-room", roomId);
            }

            if (isScreenSharing) {
                stopScreenShare();
            }

            setInCall(false);
            setUsers([]);
            setRaisedHands({});
            forceUpdate();
        } catch (error) {
            console.error("Error leaving room:", error);
            setErrorMessage("Failed to leave room!");
        }
    }, [roomId, isScreenSharing]);


    useEffect(() => {
        const getDevices = async () => {
            try {
                const devices = await navigator.mediaDevices.enumerateDevices();
                const videoDevices = devices.filter(device => device.kind === 'videoinput');
                const audioDevices = devices.filter(device => device.kind === 'audioinput');

                console.log("Video devices:", videoDevices);

                setVideoDevices(videoDevices);
                setAudioDevices(audioDevices);

                if (videoDevices.length > 0) {
                    setSelectedVideoDeviceId(videoDevices[0].deviceId);
                }

                if (audioDevices.length > 0) {
                    setSelectedAudioDeviceId(audioDevices[0].deviceId);
                }
            } catch (error) {
                console.error('Error getting devices:', error);
            }
        };

        getDevices();
    }, []);


    useEffect(() => {
        const startPreview = async () => {
            try {
                if (!selectedVideoDeviceId && !selectedAudioDeviceId) return;

                const stream = await navigator.mediaDevices.getUserMedia({
                    video: selectedVideoDeviceId ? { deviceId: { exact: selectedVideoDeviceId } } : false,
                    audio: selectedAudioDeviceId ? { deviceId: { exact: selectedAudioDeviceId } } : false
                });

                if (isVideoDisabled) {
                    stream.getVideoTracks().forEach(track => track.enabled = false);
                }
                if (isMuted) {
                    stream.getAudioTracks().forEach(track => track.enabled = false);
                }

                previewStreamRef.current = stream;
                if (previewVideoRef.current) {
                    previewVideoRef.current.srcObject = stream;
                }

                if (previewAudioRef.current) {
                    previewAudioRef.current.srcObject = stream;
                }
            } catch (error) {
                console.error("Error starting preview:", error);
            }
        };

        startPreview();

        return () => {
            if (previewVideoRef.current?.srcObject) {
                previewVideoRef.current.srcObject.getTracks().forEach(track => track.stop());
            }
        };
    }, [selectedVideoDeviceId, selectedAudioDeviceId, isVideoDisabled, isMuted]);


    const togglePreviewVideo = () => {
        if (!previewStreamRef.current) {
            console.warn("No preview stream available");
            return;
        }

        const videoTracks = previewStreamRef.current.getVideoTracks();
        if (videoTracks.length === 0) {
            console.warn("No video track in preview stream");
            return;
        }

        const videoTrack = videoTracks[0];
        if (videoTrack) {
            videoTrack.enabled = !videoTrack.enabled;
            setIsVideoDisabled(!videoTrack.enabled);
        }
    };

    const togglePreviewAudio = () => {
        if (!previewStreamRef.current) {
            console.warn("No preview stream available");
            return;
        }

        const audioTracks = previewStreamRef.current.getAudioTracks();
        if (audioTracks.length === 0) {
            console.warn("No audio track in preview stream");
            return;
        }

        const audioTrack = audioTracks[0];
        if (audioTrack) {
            audioTrack.enabled = !audioTrack.enabled;
            setIsMuted(!audioTrack.enabled);
        }
    };

    const handleMute = () => {
        if (!localStreamRef.current) {
            console.warn("No main stream available");
            return;
        }

        const audioTracks = localStreamRef.current.getAudioTracks();
        if (audioTracks.length === 0) {
            console.warn("No audio track in main stream");
            return;
        }

        const audioTrack = audioTracks[0];
        if (audioTrack) {
            audioTrack.enabled = !audioTrack.enabled;
            setIsMuted(!audioTrack.enabled);
        }
    };

    const handleVideoToggle = () => {
        if (!localStreamRef.current) {
            console.warn("No media stream available");
            return;
        }

        const videoTracks = localStreamRef.current.getVideoTracks();
        if (videoTracks.length === 0) {
            console.warn("No video track in stream");
            return;
        }

        const videoTrack = videoTracks[0];
        if (videoTrack) {
            videoTrack.enabled = !videoTrack.enabled;
            setIsVideoDisabled(!videoTrack.enabled);
        }
    };


    const sendFloatingEmoji = (emoji) => {
        const randomTop = Math.random() * 50 + 20;
        const randomLeft = Math.random() * 50 + 20;
        const position = { top: randomTop + "%", left: randomLeft + "%" };

        console.log("Sending emoji:", emoji, position);
        socket.emit("send-floating-emoji", roomId, emoji, position);

        setEmojiPosition(position);
        setEmoji(emoji);
        setShowEmoji(true);
        setTimeout(() => setShowEmoji(false), 5000);
        setShowFloatingEmojiPicker(false);
    };


    const raiseHand = () => {
        socket.emit("raise-hand", { roomId, userId: socket.id });

        setRaisedHands(prev => ({ ...prev, [socket.id]: true }));
    };

    const lowerHand = () => {
        socket.emit("lower-hand", { roomId, userId: socket.id });

        setRaisedHands(prev => ({ ...prev, [socket.id]: false }));
    };

    const [showEmojiPicker, setShowEmojiPicker] = useState(false);

    const sendMessage = () => {
        if (chatMessage.trim()) {
            const timestamp = new Date();
            socket.emit("send-message", {
                message: chatMessage,
                roomId: roomId,
                sender: socket.id,
                timestamp: timestamp.toISOString()
            });
            setChatMessages([...chatMessages, { user: "You", message: chatMessage, timestamp }]);
            setChatMessage("");
        }
    };

    const muteAllParticipants = () => {
        socket.emit("mute-all", { roomId, senderId: socket.id });
    };

    const formatTime = (timestamp) => {
        if (timestamp instanceof Date) {
            return timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }
        return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const [activeTab, setActiveTab] = useState('participants');

    useEffect(() => {
        console.log("State updated:", hasScreenShare, isScreenSharing, screenSharingUser, viewMode);
        console.log("Remote streams:", remoteStreams.current);
    }, [hasScreenShare, isScreenSharing, screenSharingUser, viewMode]);

    const [youAreSharing, setYouAreSharing] = useState(false);

    const startScreenShare = async () => {
        try {
            // Obține stream-ul de partajare ecran
            const stream = await navigator.mediaDevices.getDisplayMedia({
                video: true,
                audio: false
            });

            screenSharingStreamRef.current = stream;
            setIsScreenSharing(true);

            // Adaugă stream-ul la remoteStreams pentru a-l putea afișa
            if (!remoteStreams.current[`screen-${socket.id}`]) {
                remoteStreams.current[`screen-${socket.id}`] = new MediaStream();
            }

            // Adaugă track-urile la stream-ul remote
            stream.getTracks().forEach(track => {
                remoteStreams.current[`screen-${socket.id}`].addTrack(track);
            });

            // Notifică ceilalți participanți
            socket.emit("start-screen-share", { roomId, userId: socket.id });

            // Ascultă pentru încheierea partajării
            stream.getVideoTracks()[0].onended = () => {
                stopScreenShare();
            };

            // Înlocuiește track-urile în conexiunile existente
            Object.keys(peerConnections.current).forEach(userId => {
                const pc = peerConnections.current[userId];
                const senders = pc.getSenders();

                senders.forEach(sender => {
                    if (sender.track && sender.track.kind === 'video') {
                        sender.replaceTrack(stream.getVideoTracks()[0])
                            .catch(e => console.error("Error replacing video track:", e));
                    }
                    if (sender.track && sender.track.kind === 'audio' && stream.getAudioTracks().length > 0) {
                        sender.replaceTrack(stream.getAudioTracks()[0])
                            .catch(e => console.error("Error replacing audio track:", e));
                    }
                });
            });

            // Actualizează view mode pentru host
            setScreenSharingUser(socket.id);
            setViewMode('screenshare');
            setYouAreSharing(true);
        } catch (error) {
            console.error("Error starting screen share:", error);
            setErrorMessage("Failed to start screen sharing");
        }
    };

    const stopScreenShare = () => {
        if (!isScreenSharing) return;

        // Notifică participanții
        socket.emit("stop-screen-share", { roomId, userId: socket.id });

        // Oprește stream-ul
        if (screenSharingStreamRef.current) {
            screenSharingStreamRef.current.getTracks().forEach(track => track.stop());
            screenSharingStreamRef.current = null;
        }

        // Șterge stream-ul din remoteStreams
        if (remoteStreams.current[`screen-${socket.id}`]) {
            remoteStreams.current[`screen-${socket.id}`].getTracks().forEach(track => track.stop());
            delete remoteStreams.current[`screen-${socket.id}`];
        }

        // Revenire la camera normală
        if (localStreamRef.current) {
            Object.keys(peerConnections.current).forEach(userId => {
                const pc = peerConnections.current[userId];
                const senders = pc.getSenders();

                senders.forEach(sender => {
                    if (sender.track && sender.track.kind === 'video' && localStreamRef.current.getVideoTracks().length > 0) {
                        sender.replaceTrack(localStreamRef.current.getVideoTracks()[0])
                            .catch(e => console.error("Error restoring video track:", e));
                    }
                    if (sender.track && sender.track.kind === 'audio' && localStreamRef.current.getAudioTracks().length > 0) {
                        sender.replaceTrack(localStreamRef.current.getAudioTracks()[0])
                            .catch(e => console.error("Error restoring audio track:", e));
                    }
                });
            });
        }

        setIsScreenSharing(false);
        setScreenSharingUser(null);
        setYouAreSharing(false);
        setViewMode('gallery');
    };


    useEffect(() => {
        // Add these inside your useEffect for socket listeners
        socket.on("screen-sharing-started", ({ userId }) => {
            setScreenSharingUser(userId);
            if (screenSharingUser !== userId) {
                setViewMode('speaker');
            } else {
                setViewMode('screenshare');
            }
            setActiveSpeaker(userId);
        });

        socket.on("screen-sharing-stopped", ({ userId }) => {
            if (screenSharingUser === userId) {
                setScreenSharingUser(null);
                setViewMode('gallery');
            }
            setViewMode('gallery');
        });

        socket.on("error", ({ message }) => {
            setErrorMessage(message);
            if (message === "Please enter a valid room ID!") {
                setInCall(false);
            } else if (message === "Authentication required" || message === "Invalid token") {
                setErrorMessage("Please log in to join a room.");
            }
        });

        // socket.on("room-created", ({ roomId }) => {
        //     console.log("Room created:", roomId);
        // });

        socket.on("room-created", ({ roomId, isHost }) => {
            setRoomId(roomId);
            setIsHost(isHost);
            setInCall(true);
        });

        socket.on("waiting-for-approval", () => {
            setIsWaitingForApproval(true);
            console.log("Waiting for host approval to join the room");
        });

        socket.on("new-waiting-user", ({ userId, userData }) => {
            console.log(`New user waiting for approval: ${userId}`, userData);
            setWaitingUsers(prev => [...prev, { id: userId, userData }]);

            console.log("Waiting users:", waitingUsers);
        });

        socket.on("user-approved", ({ roomId }) => {
            setIsWaitingForApproval(false);
            setInCall(true);
            setRoomId(roomId);

            // Get the existing users in the room
            socket.emit("get-users", roomId);
        });

        socket.on("user-rejected", () => {
            setIsWaitingForApproval(false);
            setInCall(false);
            setErrorMessage("Host rejected your request to join");
        });

        socket.on("existing-users", ({ users, raisedHands }) => {
            console.log("Received existing users:", users);

            const newUserData = {};
            users.forEach(user => {
                newUserData[user.id] = user.userData;
            });

            setUserData(newUserData);
            setUsers(users.map(user => user.id));
            setRaisedHands(raisedHands || {});

            // Crează conexiuni noi doar pentru userii care nu există deja
            users.forEach(user => {
                if (user.id !== socket.id && !peerConnections.current[user.id]) {
                    console.log("Creating new peer connection with", user.id);
                    createPeerConnection(user.id, true);
                }
            });
        });

        socket.on("user-joined", async ({ userId, userData: joinedUserData }) => {
            if (userId === socket.id) return;

            setUserData(prev => ({ ...prev, [userId]: joinedUserData }));

            // Only create connection if not already exists
            if (!peerConnections.current[userId]) {
                createPeerConnection(userId, true).then(pc => {
                    // Ensure we have the latest state
                    setUsers(prev => {
                        if (!prev.includes(userId)) {
                            return [...prev, userId];
                        }
                        return prev;
                    });
                });
            } else {
                // Still ensure user is in the list
                setUsers(prev => {
                    if (!prev.includes(userId)) {
                        return [...prev, userId];
                    }
                    return prev;
                });
            }
        });


        socket.on("user-disconnected", ({ userId, roomId: id }) => {
            if (id !== roomId) return;

            console.log(`User ${userId} disconnected`);

            // Clean up peer connection
            if (peerConnections.current[userId]) {
                peerConnections.current[userId].close();
                delete peerConnections.current[userId];
            }

            // Clean up video element
            const videoElement = remoteVideosRef.current[userId];
            if (videoElement) {
                if (videoElement.srcObject) {
                    videoElement.srcObject.getTracks().forEach(track => track.stop());
                    videoElement.srcObject = null;
                }
                if (videoElement.parentNode) {
                    videoElement.parentNode.removeChild(videoElement);
                }
                delete remoteVideosRef.current[userId];
            }

            // Clean up stream
            if (remoteStreams.current[userId]) {
                remoteStreams.current[userId].getTracks().forEach(track => track.stop());
                delete remoteStreams.current[userId];
            }

            // Update state and force re-render
            setUsers(prevUsers => {
                const newUsers = prevUsers.filter(id => id !== userId);
                if (newUsers.length !== prevUsers.length) {
                    return newUsers;
                }
                return prevUsers;
            });

            setRaisedHands(prev => {
                const newRaisedHands = { ...prev };
                delete newRaisedHands[userId];
                return newRaisedHands;
            });

            forceUpdate(); // Force UI to re-render
        });


        socket.on("user-disconnected", ({ userId, roomId: id }) => {
            if (id !== roomId) return;

            console.log(`User ${userId} disconnected`);

            // Clean up peer connection
            if (peerConnections.current[userId]) {
                peerConnections.current[userId].close();
                delete peerConnections.current[userId];
            }

            // Clean up video element
            const videoElement = remoteVideosRef.current[userId];
            if (videoElement) {
                if (videoElement.srcObject) {
                    videoElement.srcObject.getTracks().forEach(track => track.stop());
                    videoElement.srcObject = null;
                }
                if (videoElement.parentNode) {
                    forceUpdate(); // Forteaza re-render pentru a elimina elementul
                }
                delete remoteVideosRef.current[userId];
            }

            // Clean up stream
            if (remoteStreams.current[userId]) {
                remoteStreams.current[userId].getTracks().forEach(track => track.stop());
                delete remoteStreams.current[userId];
            }

            setUsers(prevUsers => prevUsers.filter(id => id !== userId));
            setRaisedHands(prev => {
                const newRaisedHands = { ...prev };
                delete newRaisedHands[userId];
                return newRaisedHands;
            });
        });


        socket.on('offer', async ({ offer, sender }) => {
            console.log("Received offer from:", sender);
            try {
                const pc = await createPeerConnection(sender, false);

                // Add local tracks before setting remote description
                if (localStreamRef.current) {
                    localStreamRef.current.getTracks().forEach(track => {
                        try {
                            pc.addTrack(track, localStreamRef.current);
                        } catch (e) {
                            console.log("Track already added:", e);
                        }
                    });
                }

                await pc.setRemoteDescription(new RTCSessionDescription(offer));
                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);

                socket.emit("answer", {
                    answer: pc.localDescription,
                    receiver: sender,
                    roomId
                });

                // Force UI update
                setUsers(prev => {
                    if (!prev.includes(sender)) {
                        return [...prev, sender];
                    }
                    return prev;
                });
            } catch (error) {
                console.error("Error processing offer:", error);
                if (peerConnections.current[sender]) {
                    peerConnections.current[sender].close();
                    delete peerConnections.current[sender];
                }
            }
        });

        socket.on('answer', async ({ answer, sender }) => {
            const pc = peerConnections.current[sender];
            if (!pc) return;

            console.log(`Processing answer from ${sender}, current state: ${pc.signalingState}`);

            // Only process if we're expecting an answer
            if (pc.signalingState === 'have-local-offer') {
                try {
                    await pc.setRemoteDescription(answer);
                    console.log(`Successfully processed answer from ${sender}`);
                } catch (error) {
                    console.error("Error setting answer:", error);
                }
            } else {
                console.log(`Ignoring answer - wrong state (${pc.signalingState})`);
            }
        });

        socket.on('ice-candidate', async ({ candidate, sender }) => {
            const pc = peerConnections.current[sender];

            if (!pc) {
                // Store candidate for later
                pendingIceCandidates.current[sender] = pendingIceCandidates.current[sender] || [];
                pendingIceCandidates.current[sender].push(candidate);
                return;
            }

            try {
                await pc.addIceCandidate(new RTCIceCandidate(candidate));

                // Process any pending candidates
                if (pendingIceCandidates.current[sender]) {
                    for (const c of pendingIceCandidates.current[sender]) {
                        await pc.addIceCandidate(new RTCIceCandidate(c));
                    }
                    delete pendingIceCandidates.current[sender];
                }
            } catch (error) {
                console.error("ICE candidate error:", error);
            }
        });


        socket.on("receive-emoji", ({ emoji, senderId, senderName, timestamp }) => {
            setChatMessages(prev => [...prev, {
                user: senderName,
                emoji,
                timestamp: new Date(timestamp)
            }]);
        });

        socket.on("receive-message", ({ message, senderId, senderName, timestamp }) => {
            setChatMessages(prev => [...prev, {
                user: senderName,
                message,
                timestamp: new Date(timestamp)
            }]);
        });

        socket.on("receive-floating-emoji", ({ emoji, position }) => {
            console.log("Received floating emoji:", emoji, position);
            setEmoji(emoji);
            setEmojiPosition(position);
            setShowEmoji(true);
            setTimeout(() => setShowEmoji(false), 5000);
        });


        socket.on("user-raised-hand", ({ userId }) => {
            setRaisedHands(prev => ({ ...prev, [userId]: true }));
        });

        socket.on("user-lowered-hand", ({ userId }) => {
            setRaisedHands(prev => ({ ...prev, [userId]: false }));
        });


        socket.on("mute-all-request", () => {
            if (localStreamRef.current) {
                const audioTracks = localStreamRef.current.getAudioTracks();
                if (audioTracks.length > 0) {
                    audioTracks[0].enabled = false;
                    setIsMuted(true);
                }
            }
        });

        socket.on("mute-request", () => {
            if (localStreamRef.current) {
                const audioTracks = localStreamRef.current.getAudioTracks();
                if (audioTracks.length > 0) {
                    audioTracks[0].enabled = false;
                    setIsMuted(true);
                }
            }
        });

        socket.on("kicked", ({ roomId: kickedRoom }) => {
            // set error message 
            if (roomId === kickedRoom) {
                leaveRoom();
            }
        });

        socket.on("meeting-ended", ({ reason }) => {
            console.log(`Meeting ended: ${reason}`);
            setErrorMessage(`Meeting ended: ${reason}`);
            leaveRoom();
        });

        socket.on("waiting-users-updated", ({ waitingUsers }) => {
            setWaitingUsers(waitingUsers);
        });

        socket.on("screen-sharing-started", ({ userId }) => {
            console.log("dsfcsfs");
            console.log("Screen sharing started by user:", userId);
            setScreenSharingUser(userId);
            setHasScreenShare(true);
            setIsScreenSharing(true);

            console.log("Setting view mode to screenshare for user:", userId);
            console.log(hasScreenShare, isScreenSharing, screenSharingUser);

            if (screenSharingUser !== userId) {
                setViewMode('speaker');
            } else {
                setViewMode('screenshare');
            }

            console.log(viewMode);
            // setActiveSpeaker(userId);
            forceUpdate();
        });

        socket.on("screen-sharing-stopped", ({ userId }) => {
            console.log("Screen sharing stopped by user:", userId);
            if (screenSharingUser === userId) {
                setScreenSharingUser(null);
                setHasScreenShare(false);
                setViewMode('gallery');
                forceUpdate();
            }
        });

        return () => {
            // cleanup socket listeners 
            socket.off("error");
            socket.off("room-created");
            socket.off("existing-users");
            socket.off("user-joined");
            socket.off("user-disconnected");
            socket.off("disconnect");
            socket.off("offer");
            socket.off("answer");
            socket.off("ice-candidate");
            socket.off("receive-emoji");
            socket.off("receive-message");
            socket.off("receive-floating-emoji");
            socket.off("user-raised-hand");
            socket.off("user-lowered-hand");
            socket.off("mute-all-request");
            socket.off("mute-request");
            socket.off("kicked");
            socket.off("waiting-for-approval");
            socket.off("new-waiting-user");
            socket.off("user-approved");
            socket.off("user-rejected");
            socket.off("meeting-ended");
            socket.off("waiting-users-updated");
            socket.off("screen-sharing-started");
            socket.off("screen-sharing-stopped");
        };
    }, [createPeerConnection, inCall, roomId, users, isScreenSharing, screenSharingUser, hasScreenShare, viewMode]);


    // Pentru a forța o reîmprospătare a listei de utilizatori
    // const refreshUserList = () => {
    //     if (roomId) {
    //         socket.emit("get-users", roomId);
    //     }
    // };

    // Exemplu de utilizare după aprobarea unui user
    const approveUser = (userId) => {
        socket.emit("approve-user", { userId, roomId });
        setWaitingUsers(prev => prev.filter(user => user.id !== userId));
        //  refreshUserList(); // <- Adaugă asta
    };

    const rejectUser = (userId) => {
        socket.emit("reject-user", { userId, roomId });
        setWaitingUsers(prev => prev.filter(user => user.id !== userId));
    };


    const [user, setUser] = useState(null);

    useEffect(() => {
        const checkUserRoleAndEnrollment = async () => {
            try {
                const token = localStorage.getItem("token");
                if (!token) return;

                const userResponse = await axios.get("http://localhost:5000/api/users/me", {
                    headers: { Authorization: `Bearer ${token}` },
                });

                if (!userResponse.data) {
                    throw new Error("User not found");
                }

                const user = userResponse.data.user;

                console.log(user.role);
                                
                setUser(user.role);
            } catch (error) {
                console.error("Error checking user role and enrollment:", error);
            } finally {
            }
        };

        checkUserRoleAndEnrollment();
    }, []);

    return (
        <div className="base">
            {inCall ? (
                <motion.div
                    className="meeting-container"
                    initial={{ opacity: 0, y: -50 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                >
                    <div className="controller-container">
                        <div className="header">
                            <h1>Meeting: {roomId}</h1>
                            <div className="header-controls">
                                <motion.div
                                    className="meeting-time"
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                >
                                    {currentTime}
                                </motion.div>

                                <div className="view-toggle">
                                    <button
                                        className={`view-btn ${viewMode === 'gallery' ? 'active' : ''}`}
                                        onClick={() => setViewMode('gallery')}
                                        title="Gallery View"
                                    >
                                        <FaThLarge />
                                    </button>
                                    <button
                                        className={`view-btn ${viewMode === 'speaker' ? 'active' : ''}`}
                                        onClick={() => {
                                            setViewMode('speaker');
                                        }}
                                        title={screenSharingUser && screenSharingUser !== socket.id ? "Screen Share View" : "Speaker View"}
                                        disabled={(!activeSpeaker || activeSpeaker === socket.id) && !screenSharingUser}
                                    >
                                        {screenSharingUser && screenSharingUser !== socket.id ? <FaDesktop /> : <FaUser />}
                                    </button>
                                    <button
                                        className={`view-btn ${viewMode === 'screenshare' ? 'active' : ''}`}
                                        onClick={() => setViewMode('screenshare')}
                                        title={screenSharingUser === socket.id ? "Your Screen Share" : "Screen Share View"}
                                        disabled={!screenSharingUser}
                                    >
                                        {screenSharingUser === null ? <FaDesktop /> : screenSharingUser === socket.id ? <FaDesktop /> : <FaUser />}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="main-content">
                            <div className={`video-gallery ${viewMode}-view`}>
                                {viewMode === 'screenshare' ? (
                                    screenSharingUser && remoteStreams.current[`screen-${screenSharingUser}`] && (
                                        <div key={`screen-${screenSharingUser}`} className="video-tile">
                                            <video
                                                ref={el => {
                                                    if (el) {
                                                        remoteVideosRef.current[`${screenSharingUser}`] = el;

                                                        const streamKey = youAreSharing
                                                            ? `screen-${screenSharingUser}`
                                                            : `${screenSharingUser}`;

                                                        console.log("Setting video srcObject for:", streamKey, remoteStreams.current[streamKey]);

                                                        if (remoteStreams.current[streamKey] && !el.srcObject) {
                                                            el.srcObject = remoteStreams.current[streamKey];
                                                            el.play().catch(e => console.log("Video play error:", e));
                                                        }
                                                    }
                                                }}
                                                autoPlay
                                                playsInline
                                            />
                                        </div>
                                    )
                                ) : viewMode === 'speaker' ? (
                                    <>
                                        {activeSpeaker && remoteStreams.current[activeSpeaker] && (
                                            <div key={activeSpeaker} className="video-tile">
                                                {raisedHands[activeSpeaker] && (
                                                    <div className="raised-hand-indicator">✋</div>
                                                )}
                                                <video
                                                    ref={el => {
                                                        if (el) {
                                                            remoteVideosRef.current[activeSpeaker] = el;
                                                            if (remoteStreams.current[activeSpeaker] && !el.srcObject) {
                                                                el.srcObject = remoteStreams.current[activeSpeaker];
                                                                el.play().catch(e => console.log("Video play error:", e));
                                                            }
                                                        }
                                                    }}
                                                    autoPlay
                                                    playsInline
                                                />
                                                <div className="user-controls">
                                                    <span className="user-name">
                                                        {userData[activeSpeaker]?.name || `User ${activeSpeaker}`}
                                                    </span>
                                                </div>
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        {/* local video*/}
                                        <div className={`video-tile ${activeSpeaker === socket.id ? 'active-speaker' : ''}`}>
                                            <video
                                                ref={localVideoRef}
                                                autoPlay
                                                playsInline
                                                muted
                                                style={{
                                                    transform: isVideoDisabled ? 'scaleX(-1)' : 'none',
                                                    filter: isVideoDisabled ? 'grayscale(100%)' : 'none'
                                                }}
                                            />

                                            <div className="user-controls">
                                                <div className="user-name">
                                                    You
                                                </div>

                                                <div className="user-status-icons">
                                                    {videoDevices.length === 0 ? (
                                                        <span className="statuss-icon" title="No camera available">
                                                            <FaBan className="icon no-camera-icon" />
                                                        </span>
                                                    ) : isVideoDisabled && (
                                                        <span className="statuss-icon" title="Camera is off">
                                                            <FaVideoSlash className="icon" />
                                                        </span>
                                                    )}

                                                    {isMuted && (
                                                        <span className="statuss-icon" title="Microphone is muted">
                                                            <VscMute className="icon" />
                                                        </span>
                                                    )}

                                                    {raisedHands[socket.id] && (
                                                        <span className="statuss-icon raised-hand" title="Hand raised">
                                                            ✋
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {activeSpeaker === socket.id && (
                                                <div className="speaking-indicator">
                                                    <div className="pulsating-dot"></div>
                                                    <span>Speaking</span>
                                                </div>
                                            )}
                                        </div>

                                        {users.map(userId => (
                                            <div key={userId} className={`video-tile ${activeSpeaker === userId ? 'active-speaker' : ''}`}>
                                                {raisedHands[userId] && (
                                                    <div className="raised-hand-indicator">✋</div>
                                                )}

                                                {remoteStreams.current[userId] && (
                                                    <video
                                                        ref={el => {
                                                            if (el) {
                                                                remoteVideosRef.current[userId] = el;
                                                                if (!el.srcObject) {
                                                                    el.srcObject = remoteStreams.current[userId];
                                                                    el.play().catch(e => console.log("Video play error:", e));
                                                                }
                                                            }
                                                        }}
                                                        autoPlay
                                                        playsInline
                                                    />
                                                )}

                                                <div className="user-controls">
                                                    <span className="user-name">
                                                        {userData[userId]?.name || `User ${userId.substring(0, 6)}`}
                                                    </span>

                                                    {console.log(remoteStreams.current[userId]?.getAudioTracks()?.[0]?.enabled)}

                                                    {remoteStreams.current[userId]?.getAudioTracks()?.[0]?.enabled === false && (
                                                        <span className="mute-indicator">
                                                            <VscMute />
                                                        </span>
                                                    )}
                                                </div>

                                                {activeSpeaker === userId && (
                                                    <div className="speaking-indicator">
                                                        <div className="pulsating-dot"></div>
                                                        <span>Speaking</span>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </>
                                )}
                            </div>
                        </div>

                        <div className="controls-bar">
                            <div
                                className={`control-btn ${isMuted ? 'muted' : 'unmuted'}`}
                                onClick={handleMute}
                                title={isMuted ? "Unmute" : "Mute"}
                            >
                                {isMuted ? <VscMute className="control-bar-icon" /> : <VscUnmute className="control-bar-icon" />}
                            </div>

                            <div
                                className={`control-btn-bar ${!videoDevices.length || !localVideoRef.current
                                    ? 'disabled'
                                    : isVideoDisabled
                                        ? 'disabled'
                                        : 'enabled'
                                    }`}
                                onClick={videoDevices.length ? handleVideoToggle : undefined}
                                title={
                                    !videoDevices.length
                                        ? "No camera available"
                                        : isVideoDisabled
                                            ? "Enable camera"
                                            : "Disable camera"
                                }
                            >
                                {!videoDevices.length ?
                                    <FaBan className="control-bar-icon-red" />
                                    : isVideoDisabled ? <FaVideoSlash className="control-bar-icon" /> : <FaVideo className="control-bar-icon" />}
                                <div className="control-label">
                                    {!videoDevices.length ? "No Camera" : isVideoDisabled ? "" : ""}
                                </div>
                            </div>
                            <div
                                className={`control-btn-bar disabled`}
                                onClick={youAreSharing ? stopScreenShare : startScreenShare}
                                disabled={isScreenSharing}
                                title={youAreSharing ? "Stop Share" : "Share Screen"}
                            >
                                <div className="control-icon">
                                    {youAreSharing ? <MdStopScreenShare /> : <MdScreenShare />}
                                </div>
                                <div className="control-label">
                                    {youAreSharing ? "Stop Share" : "Share"}
                                </div>
                            </div>

                            <div
                                className="control-btn-bar disabled"
                                onClick={() => setShowFloatingEmojiPicker(!showFloatingEmojiPicker)}
                                title="Send Reaction"
                            >
                                <div className="control-icon-bar">🎭</div>
                                <div className="control-label">Reactions</div>
                            </div>

                            {showFloatingEmojiPicker && (
                                <div className="floating-emoji-picker">
                                    {floatingEmojiList.map((emoji, index) => (
                                        <span
                                            key={index}
                                            onClick={() => sendFloatingEmoji(emoji)}
                                        >
                                            {emoji}
                                        </span>
                                    ))}
                                </div>
                            )}

                            {showEmoji && (
                                <div style={{
                                    position: 'fixed',
                                    fontSize: '50px',
                                    zIndex: 9999,
                                    animation: 'float-up 2s ease-out forwards',
                                    left: emojiPosition.left,
                                    top: emojiPosition.top,
                                    transform: 'translate(-50%, -50%)'
                                }}>
                                    {emoji}
                                </div>
                            )}

                            <div
                                className={`control-btn ${raisedHands[socket.id] ? 'active' : 'disabled'}`}
                                onClick={raisedHands[socket.id] ? lowerHand : raiseHand}
                                title={raisedHands[socket.id] ? "Lower hand" : "Raise hand"}
                            >
                                <div className="control-bar-icon">✋</div>
                            </div>

                            <div
                                className="control-btn end-call"
                                onClick={leaveRoom}
                                title="Leave Meeting"
                            >
                                <FaSignOutAlt className="control-bar-icon" />
                            </div>
                        </div>
                    </div>

                    <div className="chat-section">
                        <div className="sidebar">
                            <div className="tabs">
                                <div
                                    className={`tab ${activeTab === 'participants' ? 'active' : ''}`}
                                    onClick={() => setActiveTab('participants')}
                                >
                                    Participants ({users.length + 1})
                                </div>
                                <div
                                    className={`tab ${activeTab === 'chat' ? 'active' : ''}`}
                                    onClick={() => setActiveTab('chat')}
                                >
                                    Chat
                                </div>
                            </div>
                        </div>

                        {activeTab === 'participants' ? (
                            <div className="participants-list">
                                {isHost && waitingUsers.length > 0 && (
                                    <div className="waiting-users-panel">
                                        <h3>Waiting for approval ({waitingUsers.length})</h3>
                                        {waitingUsers.map(user => (
                                            <div key={user.id} className="waiting-user">
                                                <span>{user.userData?.name || `User ${user.id}`}</span>
                                                <button onClick={() => approveUser(user.id)}>Approve</button>
                                                <button onClick={() => rejectUser(user.id)}>Reject</button>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {isHost && users.length > 0 && (
                                    <div
                                        className="control-button-mute"
                                        onClick={muteAllParticipants}
                                        title="Mute All"
                                    >
                                        <VscMute className="control-icon-mute" />
                                        <div className="control-label-mute">Mute All</div>
                                    </div>)}

                                <div className="participant local">
                                    <span className="participant-icon">👤</span>
                                    <div className="participant-info">
                                        <div className="participant-name">You (me)</div>
                                        <div className="participant-status">
                                            {isMuted && <span className="mute-indicator"> <VscMute /></span>}
                                            {isVideoDisabled && <span className="mute-indicator"> <FaVideoSlash /></span>}
                                        </div>
                                    </div>
                                </div>
                                {users.map(userId => {
                                    return (
                                        <div key={userId} className="participant">
                                            <span className="participant-icon">👤</span>
                                            <div className="participant-info">
                                                <div className="participant-name">
                                                    {userData[userId]?.name || `User ${userId}`.substring(0, 10)}

                                                    <div className="participant-status">
                                                        {remoteStreams.current[userId]?.getAudioTracks()?.[0]?.enabled === false && (
                                                            <span className="status-icon" title="Microphone muted">
                                                                <VscMute className="icon" />
                                                            </span>
                                                        )}

                                                        {remoteStreams.current[userId]?.getVideoTracks()?.[0]?.enabled === false && (
                                                            <span className="status-icon" title="Camera off">
                                                                <FaVideoSlash className="icon" />
                                                            </span>
                                                        )}

                                                        {raisedHands[userId] && (
                                                            <span className="raised-hand" title="Hand raised">✋</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {isHost && (
                                                <div className="participant-actions">
                                                    <button
                                                        className="actions-toggle"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setShowOptions(!showOptions);
                                                        }}
                                                        title="Participant options"
                                                    >
                                                        ⋮
                                                    </button>

                                                    {showOptions && (
                                                        <div
                                                            className="actions-menu"
                                                            onClick={(e) => e.stopPropagation()}
                                                        >

                                                            <button
                                                                onClick={() => {
                                                                    socket.emit("mute-user", { roomId, targetId: userId });
                                                                    setShowOptions(false);
                                                                }}
                                                            >
                                                                <VscMute /> Mute
                                                            </button>
                                                            <button
                                                                onClick={() => {
                                                                    socket.emit("kick-user", { roomId, targetId: userId });
                                                                    setShowOptions(false);
                                                                }}
                                                            >
                                                                <FaUserTimes /> Remove
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="chat-container">
                                <div className="chat-messages">
                                    {chatMessages.map((msg, index) => (
                                        <div key={index} className={`chat-message ${msg.user === "You" ? 'self' : ''}`}>
                                            <div className="message-header">
                                                <strong>{msg.user}</strong>
                                                <span className="message-time">
                                                    {msg.timestamp ? formatTime(msg.timestamp) : 'now'}
                                                </span>
                                            </div>
                                            <div className="message-content">
                                                {msg.emoji || msg.message}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="chat-input-area">
                                    <div className="emoji-picker-container">
                                        <button
                                            className="emoji-picker-button"
                                            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                                        >
                                            😊
                                        </button>
                                        {showEmojiPicker && (
                                            <div className="emoji-picker">
                                                {floatingEmojiList.map((emoji, index) => (
                                                    <span
                                                        key={index}
                                                        onClick={() => {
                                                            setChatMessage(prev => prev + emoji);
                                                            setShowEmojiPicker(false);
                                                        }}
                                                    >
                                                        {emoji}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    <input
                                        type="text"
                                        value={chatMessage}
                                        onChange={(e) => setChatMessage(e.target.value)}
                                        placeholder="Type a message..."
                                        onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                                    />

                                    <motion.button
                                        className="send-button"
                                        onClick={sendMessage}
                                        disabled={!chatMessage.trim()}
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                        title="Send message"
                                    >
                                        Send
                                    </motion.button>
                                </div>
                            </div>
                        )}
                    </div>
                </motion.div>
            ) : (
                <div className="pre-meeting-screen">
                    {isWaitingForApproval ? (
                        <div className="waiting-room-container">
                            <h1>Waiting for host approval</h1>
                            <p>Please wait while the host approves your request to join</p>
                            <motion.button
                                className="register-btn"
                                style={{ marginLeft: "auto", marginRight: "auto", marginBottom: "30px", width: "150px" }}
                                onClick={() => {
                                    setIsWaitingForApproval(false);
                                    socket.emit("cancel-waiting", { roomId });
                                }}
                            >Cancel</motion.button>
                        </div>
                    ) : (
                        <div className="meeting-controls">
                            <motion.div
                                className="register-form"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.5 }}
                            >
                                <h1>Video Meeting</h1>
                                <p>Start or join a meeting with crystal-clear audio and video</p>


                                {errorMessage && (
                                    <motion.div
                                        className="error-messagee"
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                    >
                                        {errorMessage}
                                    </motion.div>
                                )}

                                {(user === 'admin' || user === 'teacher') && (
                                    <motion.button
                                        type="submit"
                                        className="register-btn"
                                        onClick={async () => {
                                            try {
                                                await createRoom();
                                            } catch (error) {
                                                console.error("Error creating room:", error);
                                                setErrorMessage("Failed to create room");
                                            }
                                        }}
                                        style={{ marginBottom: "10px" }}
                                        whileHover={{ scale: 1.03 }}
                                        whileTap={{ scale: 0.98 }}
                                    >
                                        New Meeting
                                    </motion.button>
                                )}

                                {(user === 'admin' || user === 'teacher') && (
                                    <div className="or-divider">or</div>
                                )}

                                <div className="join-section">
                                    <input
                                        type="text"
                                        placeholder="Enter Meeting ID"
                                        value={roomId}
                                        onChange={(e) => setRoomId(e.target.value)}
                                    />
                                    <motion.button
                                        type="submit"
                                        className="register-btn"
                                        onClick={async () => {
                                            try {
                                                await joinRoom(roomId);
                                            } catch (error) {
                                                console.error("Error joining room:", error);
                                                setErrorMessage("Failed to join room");
                                            }
                                        }}
                                        disabled={!roomId.trim()}
                                        style={{
                                            marginLeft: "10px",
                                            marginTop: "5px",
                                        }}
                                        whileHover={{ scale: 1.03 }}
                                        whileTap={{ scale: 0.98 }}
                                    >
                                        Join
                                    </motion.button>

                                </div>

                                <motion.div
                                    className="permission-warning-join"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ delay: 0.5 }}
                                >
                                    <FaExclamationTriangle className="permission-warning-join-icon" />
                                    <span>
                                        Before joining, please allow microphone access when prompted.
                                        Audio permissions are required to participate in the meeting.
                                    </span>
                                </motion.div>

                            </motion.div>
                        </div>

                    )}

                    <motion.div
                        className="preview-container"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                    >

                        <div className="video-preview-wrapper">
                            {videoDevices.length > 0 ? (
                                previewStreamRef.current?.getVideoTracks().length ? (
                                    <video
                                        ref={previewVideoRef}
                                        autoPlay
                                        playsInline // no-full screen
                                        className="preview-video"
                                    />
                                ) : (
                                    //!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
                                    <div className="no-video-placeholder">
                                        <FaCamera size={48} color="#999" />
                                        <p>Camera preview loading...</p>
                                    </div>
                                )
                            ) : (
                                <div className="no-video-placeholder">
                                    <FaVideoSlash size={48} color="#999" />
                                    <p>No video devices available</p>
                                </div>
                            )}

                            <audio
                                ref={previewAudioRef}
                                autoPlay
                                playsInline
                                style={{ display: 'none' }}
                            />

                            <div className="video-controls-overlay">
                                <motion.button
                                    className={`control-button ${isMuted ? 'muted' : ''}`}
                                    onClick={togglePreviewAudio}
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.95 }}
                                    title={!isMuted ? "Mute microphone" : "Unmute microphone"}
                                >
                                    {isMuted ? (
                                        <VscMute className="control-icon" />
                                    ) : (
                                        <VscUnmute className="control-icon" />
                                    )}
                                </motion.button>

                                {videoDevices.length > 0 && (
                                    <motion.button
                                        className={`control-button ${isVideoDisabled ? 'disabled' : ''}`}
                                        onClick={togglePreviewVideo}
                                        whileHover={{ scale: 1.1 }}
                                        whileTap={{ scale: 0.95 }}
                                        title={isVideoDisabled ? "Enable camera" : "Disable camera"}
                                    >
                                        {isVideoDisabled ? (
                                            <FaVideoSlash className="control-icon" />
                                        ) : (
                                            <FaVideo className="control-icon" />
                                        )}
                                    </motion.button>
                                )}
                            </div>
                        </div>

                        <div className="device-selection">
                            <h3>Device Settings</h3>

                            <select
                                onChange={(e) => setSelectedVideoDeviceId(e.target.value)}
                                value={selectedVideoDeviceId}
                            >
                                {videoDevices.length > 0 ? (
                                    videoDevices.map((device) => (
                                        <option key={device.deviceId} value={device.deviceId}>
                                            {device.label || `Camera ${device.deviceId}`}
                                        </option>
                                    ))
                                ) : (
                                    <option value="" disabled>
                                        No video devices available
                                    </option>
                                )}
                            </select>

                            <select
                                onChange={(e) => setSelectedAudioDeviceId(e.target.value)}
                                value={selectedAudioDeviceId}
                            >
                                {audioDevices.length > 0 ? (
                                    audioDevices.map((device) => (
                                        <option key={device.deviceId} value={device.deviceId}>
                                            {device.label || `Microphone ${device.deviceId}`}
                                        </option>
                                    ))
                                ) : (
                                    <option value="" disabled>
                                        No audio devices available
                                    </option>
                                )}
                            </select>
                        </div>
                    </motion.div>
                </div>
            )
            }
        </div >
    );
});

export default Test;