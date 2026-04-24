// ১. স্টোরেজ থেকে চেক করা হচ্ছে সার্ভিসটি On নাকি Off
chrome.storage.local.get('hadiyaEnabled', (data) => {
    if (data.hadiyaEnabled === false) {
        console.log("Hadiya Voice is currently disabled.");
        return; // অফ থাকলে নিচের কোনো কোড কাজ করবে না
    }

    // ২. রেকর্ডিং ভেরিয়েবলসমূহ
    let chunks = [];
    let mediaRecorder;
    let startTime;
    let timerInterval;

    // ৩. স্টাইল ইনজেকশন (অ্যানিমেশন ও টাইমার)
    const style = document.createElement('style');
    style.textContent = `
        @keyframes pulse-red-hadiya {
            0% { box-shadow: 0 0 0 0 rgba(255, 0, 0, 0.7); transform: scale(1); }
            70% { box-shadow: 0 0 0 15px rgba(255, 0, 0, 0); transform: scale(1.05); }
            100% { box-shadow: 0 0 0 0 rgba(255, 0, 0, 0); transform: scale(1); }
        }
        .hadiya-recording { 
            animation: pulse-red-hadiya 1.2s infinite !important; 
            background-color: #ff0000 !important; 
        }
        .hadiya-timer { 
            position: absolute; 
            top: -35px; 
            background: rgba(0, 0, 0, 0.8); 
            color: #FFD700; 
            padding: 2px 10px; 
            border-radius: 5px; 
            font-size: 13px; 
            font-weight: bold;
            display: none; 
            pointer-events: none; 
            font-family: sans-serif;
            border: 1px solid #FFD700;
        }
    `;
    document.head.appendChild(style);

    // ৪. বাটন কন্টেইনার এবং টাইমার এলিমেন্ট তৈরি
    const container = document.createElement('div');
    container.id = "hadiya-voice-container";
    container.style = "position:fixed; bottom:100px; right:30px; z-index:99999; display:flex; flex-direction:column; align-items:center; cursor: move; user-select: none;";
    document.body.appendChild(container);

    const timerDisplay = document.createElement('div');
    timerDisplay.className = "hadiya-timer";
    container.appendChild(timerDisplay);

    const btn = document.createElement('div');
    btn.innerHTML = '🎤';
    btn.style = "width:60px; height:60px; background-color:#800000; color:#FFD700; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:26px; box-shadow: 0px 6px 15px rgba(0,0,0,0.4); border: 2px solid #FFD700; transition: transform 0.2s;";
    container.appendChild(btn);

    // ৫. ড্র্যাগিং লজিক (ক্লিক কনফ্লিক্ট ছাড়া)
    let isDragging = false;
    let startX, startY;
    let dragThreshold = 5;

    container.addEventListener('mousedown', (e) => {
        startX = e.clientX;
        startY = e.clientY;
        isDragging = false;
        
        const onMouseMove = (moveEvent) => {
            const deltaX = Math.abs(moveEvent.clientX - startX);
            const deltaY = Math.abs(moveEvent.clientY - startY);
            
            if (deltaX > dragThreshold || deltaY > dragThreshold) {
                isDragging = true;
                container.style.transition = "none";
                container.style.left = (moveEvent.clientX - (startX - container.getBoundingClientRect().left)) + 'px';
                container.style.top = (moveEvent.clientY - (startY - container.getBoundingClientRect().top)) + 'px';
                container.style.bottom = 'auto';
                container.style.right = 'auto';
            }
        };

        const onMouseUp = () => {
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            if (!isDragging) {
                handleVoiceAction();
            }
        };

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    });

    // ৬. মেমোরি ক্লিনআপ ফাংশন
    function clearMemory() {
        chunks = [];
        if (mediaRecorder && mediaRecorder.stream) {
            mediaRecorder.stream.getTracks().forEach(track => track.stop());
        }
        console.log("Memory Cleared for Hadiya Voice.");
    }

    // ৭. টাইমার আপডেট ফাংশন
    function updateTimer() {
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        const mins = Math.floor(elapsed / 60).toString().padStart(2, '0');
        const secs = (elapsed % 60).toString().padStart(2, '0');
        timerDisplay.innerText = `${mins}:${secs}`;
    }

    // ৮. কোর রেকর্ডিং ফাংশন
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
                    timerDisplay.innerText = "00:00";
                    timerDisplay.style.display = 'block';
                    timerInterval = setInterval(updateTimer, 1000);
                    btn.classList.add('hadiya-recording');
                    btn.innerHTML = '⏹️';
                };

                mediaRecorder.ondataavailable = e => chunks.push(e.data);
                
                mediaRecorder.onstop = async () => {
                    const blob = new Blob(chunks, { type: 'audio/webm' });
                    const file = new File([blob], `hadiya_voice_${Date.now()}.webm`, { type: 'audio/webm' });
                    const dataTransfer = new DataTransfer();
                    dataTransfer.items.add(file);
                    
                    const chatBox = document.querySelector('[role="textbox"]') || document.querySelector('.notranslate');
                    
                    if (chatBox) {
                        chatBox.focus();
                        const pasteEvent = new ClipboardEvent('paste', {
                            clipboardData: dataTransfer,
                            bubbles: true,
                            cancelable: true
                        });
                        chatBox.dispatchEvent(pasteEvent);
                        
                        btn.innerHTML = '✅';
                        setTimeout(() => {
                            clearMemory();
                            btn.innerHTML = '🎤';
                        }, 1500);
                    } else {
                        alert("Please click inside the chat box first.");
                        clearMemory();
                        btn.innerHTML = '🎤';
                    }
                };
                
                mediaRecorder.start();
            } catch (err) {
                alert("Microphone permission required.");
            }
        }
    }
});