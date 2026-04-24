chrome.storage.local.get('hadiyaEnabled', (data) => {
    if (data.hadiyaEnabled === false) return;

    let chunks = [];
    let mediaRecorder;
    let startTime;
    let timerInterval;

    const style = document.createElement('style');
    style.textContent = `
        @keyframes pulse-red-hadiya {
            0% { box-shadow: 0 0 0 0 rgba(255, 0, 0, 0.7); transform: scale(1); }
            70% { box-shadow: 0 0 0 15px rgba(255, 0, 0, 0); transform: scale(1.05); }
            100% { box-shadow: 0 0 0 0 rgba(255, 0, 0, 0); transform: scale(1); }
        }
        .hadiya-recording { animation: pulse-red-hadiya 1.2s infinite !important; background-color: #ff0000 !important; }
        .hadiya-timer { position: absolute; top: -35px; background: rgba(0, 0, 0, 0.8); color: #FFD700; padding: 2px 10px; border-radius: 5px; font-size: 13px; font-weight: bold; display: none; pointer-events: none; border: 1px solid #FFD700; font-family: sans-serif; }
    `;
    document.head.appendChild(style);

    const container = document.createElement('div');
    container.id = "hadiya-voice-container";
    // পজিশন একদম ফিক্সড করে দেওয়া হলো
    container.style = "position:fixed; bottom:100px; right:30px; z-index:99999; display:flex; flex-direction:column; align-items:center; cursor: move; user-select: none; touch-action: none;";
    document.body.appendChild(container);

    const timerDisplay = document.createElement('div');
    timerDisplay.className = "hadiya-timer";
    container.appendChild(timerDisplay);

    const btn = document.createElement('div');
    btn.innerHTML = '🎤';
    btn.style = "width:60px; height:60px; background-color:#800000; color:#FFD700; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:26px; box-shadow: 0px 6px 15px rgba(0,0,0,0.4); border: 2px solid #FFD700;";
    container.appendChild(btn);

    let active = false;
    let currentX = 0;
    let currentY = 0;
    let initialX;
    let initialY;
    let xOffset = 0;
    let yOffset = 0;
    let hasMoved = false;

    // ইভেন্ট লিসেনারগুলো শুধু কন্টেইনারের ওপর থাকবে
    container.addEventListener("mousedown", (e) => {
        initialX = e.clientX - xOffset;
        initialY = e.clientY - yOffset;
        active = true;
        hasMoved = false;

        const onMouseMove = (moveEvent) => {
            if (active) {
                moveEvent.preventDefault();
                currentX = moveEvent.clientX - initialX;
                currentY = moveEvent.clientY - initialY;
                
                if (Math.abs(currentX - xOffset) > 5 || Math.abs(currentY - yOffset) > 5) {
                    hasMoved = true;
                }

                xOffset = currentX;
                yOffset = currentY;
                container.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
            }
        };

        const onMouseUp = () => {
            document.removeEventListener("mousemove", onMouseMove);
            document.removeEventListener("mouseup", onMouseUp);
            active = false;
            
            // যদি ড্র্যাগ না হয়, তবেই ক্লিক কাজ করবে
            if (!hasMoved) {
                handleVoiceAction();
            }
        };

        document.addEventListener("mousemove", onMouseMove);
        document.addEventListener("mouseup", onMouseUp);
    });

    // মেমোরি ক্লিনিং
    function clearMemory() {
        chunks = [];
        if (mediaRecorder && mediaRecorder.stream) {
            mediaRecorder.stream.getTracks().forEach(track => track.stop());
        }
    }

    async function handleVoiceAction() {
        if (mediaRecorder && mediaRecorder.state === 'recording') {
            mediaRecorder.stop();
            clearInterval(timerInterval);
            btn.classList.remove('hadiya-recording');
            btn.innerHTML = '🎤';
            timerDisplay.style.display = 'none';
        } else {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                mediaRecorder = new MediaRecorder(stream);
                chunks = [];
                mediaRecorder.onstart = () => {
                    startTime = Date.now();
                    timerDisplay.style.display = 'block';
                    timerInterval = setInterval(() => {
                        const elapsed = Math.floor((Date.now() - startTime) / 1000);
                        timerDisplay.innerText = `${Math.floor(elapsed / 60).toString().padStart(2, '0')}:${(elapsed % 60).toString().padStart(2, '0')}`;
                    }, 1000);
                    btn.classList.add('hadiya-recording');
                    btn.innerHTML = '⏹️';
                };
                mediaRecorder.ondataavailable = e => chunks.push(e.data);
                mediaRecorder.onstop = async () => {
                    const blob = new Blob(chunks, { type: 'audio/webm' });
                    const file = new File([blob], `hadiya_voice.webm`, { type: 'audio/webm' });
                    const dataTransfer = new DataTransfer();
                    dataTransfer.items.add(file);
                    const chatBox = document.querySelector('[role="textbox"]') || document.querySelector('.notranslate');
                    if (chatBox) {
                        chatBox.focus();
                        chatBox.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dataTransfer, bubbles: true }));
                        btn.innerHTML = '✅';
                        setTimeout(() => { clearMemory(); btn.innerHTML = '🎤'; }, 1500);
                    }
                };
                mediaRecorder.start();
            } catch (err) { alert("Microphone access denied."); }
        }
    }
});