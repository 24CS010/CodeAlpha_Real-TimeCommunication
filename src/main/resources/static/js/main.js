let stream;
let socket;
let peer;
let pendingCandidates = [];

async function startMeeting() {
    try {
        stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true
        });

        document.getElementById("localVideo").srcObject = stream;

        peer = new RTCPeerConnection({
            iceServers: [
                { urls: "stun:stun.l.google.com:19302" }
            ]
        });

        stream.getTracks().forEach(track => {
            peer.addTrack(track, stream);
        });

        peer.ontrack = event => {
            document.getElementById("remoteVideo").srcObject =
                event.streams[0];
        };

        const protocol = location.protocol === "https:"
            ? "wss://" : "ws://";

        socket = new WebSocket(
            protocol + location.host + "/signal"
        );

        socket.onopen = () => {
            document.getElementById("status").innerText =
                "Connected. Waiting for participant...";
        };

        peer.onicecandidate = event => {
            if (event.candidate && socket.readyState === 1) {
                send({
                    type: "candidate",
                    candidate: event.candidate
                });
            }
        };

        socket.onmessage = async event => {
            const data = JSON.parse(event.data);

            if (data.type === "ready") {
                const offer = await peer.createOffer();
                await peer.setLocalDescription(offer);
                send({ type: "offer", offer: offer });
            }

            if (data.type === "offer") {
                await peer.setRemoteDescription(data.offer);

                const answer = await peer.createAnswer();
                await peer.setLocalDescription(answer);
                send({ type: "answer", answer: answer });

                await applyCandidates();
            }

            if (data.type === "answer") {
                await peer.setRemoteDescription(data.answer);
                await applyCandidates();
            }

            if (data.type === "candidate") {
                if (peer.remoteDescription) {
                    await peer.addIceCandidate(data.candidate);
                } else {
                    pendingCandidates.push(data.candidate);
                }
            }
        };

    } catch (error) {
        document.getElementById("status").innerText =
            "Error: " + error.message;
    }
}

function send(data) {
    socket.send(JSON.stringify(data));
}

async function applyCandidates() {
    for (const candidate of pendingCandidates) {
        await peer.addIceCandidate(candidate);
    }
    pendingCandidates = [];
}

function stopMeeting() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
    }

    if (peer) peer.close();
    if (socket) socket.close();

    document.getElementById("localVideo").srcObject = null;
    document.getElementById("remoteVideo").srcObject = null;

    document.getElementById("status").innerText =
        "Meeting ended.";
}