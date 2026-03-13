/* ============================================================
   AI STUDENT STRESS & WELLNESS MONITORING SYSTEM – app logic
   Webcam · MediaPipe · Stress Engine · Study Mode · Wellness
   Reminders · Counsellor · Chart.js · Notifications
   ============================================================ */

(function () {
    'use strict';

    /* ---------- DOM ---------- */
    const $ = (s) => document.querySelector(s);
    const $$ = (s) => document.querySelectorAll(s);

    // Overlays
    const permissionOverlay = $('#permissionOverlay');
    const loadingOverlay    = $('#loadingOverlay');
    const loadingStatus     = $('#loadingStatus');
    const loadingProgress   = $('#loadingProgress');
    const permissionError   = $('#permissionError');
    const grantCameraBtn    = $('#grantCameraBtn');
    const appEl             = $('#app');

    // Video
    const webcamEl       = $('#webcam');
    const landmarkCanvas = $('#landmarkCanvas');
    const videoPlaceholder = $('#videoPlaceholder');
    const ctx2d          = landmarkCanvas.getContext('2d');

    // Gauge
    const gaugeFill      = $('#gaugeFill');
    const stressPercent  = $('#stressPercent');
    const stressStatusEl = $('#stressStatus');

    // Controls
    const startBtn  = $('#startBtn');
    const stopBtn   = $('#stopBtn');
    const resetBtn  = $('#resetBtn');
    const exportBtn = $('#exportBtn');

    // Stats
    const sessionTimeEl  = $('#sessionTime');
    const avgStressEl    = $('#avgStress');
    const peakStressEl   = $('#peakStress');
    const fpsBadge       = $('#fpsBadge');
    const statusIndicator= $('#statusIndicator');
    const chartLiveBadge = $('#chartLiveBadge');

    // Emotion
    const emotionEmoji = $('#emotionEmoji');
    const emotionState = $('#emotionState');

    // Suggestions
    const suggestionsSection = $('#suggestionsSection');
    const suggestionsGrid    = $('#suggestionsGrid');

    // Tips
    const tipsCarousel = $('#tipsCarousel');

    // Study Mode
    const studyBadge       = $('#studyBadge');
    const studyTimerEl     = $('#studyTimer');
    const focusScoreEl     = $('#focusScore');
    const productivityEl   = $('#productivityScore');
    const breaksTakenEl    = $('#breaksTaken');
    const startStudyBtn    = $('#startStudyBtn');
    const stopStudyBtn     = $('#stopStudyBtn');
    const takeBreakBtn     = $('#takeBreakBtn');
    const studyTip         = $('#studyTip');

    // Study Analytics
    const totalStudyTimeEl = $('#totalStudyTime');
    const totalSessionsEl  = $('#totalSessions');
    const avgFocusEl       = $('#avgFocus');
    const avgProductivityEl= $('#avgProductivity');
    const historyList      = $('#historyList');

    // Counsellor
    const counsellorForm   = $('#counsellorForm');
    const chatCounsellorBtn= $('#chatCounsellorBtn');
    const scheduleBtn      = $('#scheduleBtn');
    const emergencyBtn     = $('#emergencyBtn');
    const exportReportBtn  = $('#exportReportBtn');
    const rpStress         = $('#rpStress');
    const rpAvg            = $('#rpAvg');
    const rpPeak           = $('#rpPeak');
    const rpDuration       = $('#rpDuration');
    const rpSessions       = $('#rpSessions');

    // Chat Modal
    const chatModal    = $('#chatModal');
    const closeChatBtn = $('#closeChatBtn');
    const chatForm     = $('#chatForm');
    const chatInput    = $('#chatInput');
    const chatMessages = $('#chatMessages');

    // Schedule Modal
    const scheduleModal   = $('#scheduleModal');
    const closeScheduleBtn= $('#closeScheduleBtn');
    const scheduleForm    = $('#scheduleForm');

    // Notification
    const toastContainer = $('#toastContainer');
    const notifBellBtn   = $('#notifBellBtn');
    const notifBadge     = $('#notifBadge');
    
    // Insights Modal
    const insightModal    = $('#insightModal');
    const openAnalyzeBtn  = $('#openAnalyzeBtn');
    const closeInsightBtn = $('#closeInsightBtn');
    const runAnalysisBtn  = $('#runAnalysisBtn');
    const insightInput    = $('#insightInput');
    const insightResults  = $('#insightResults');
    const healthScoreCircle = $('#healthScoreCircle');
    const stressVolatility  = $('#stressVolatility');
    const focusEfficiency   = $('#focusEfficiency');
    const insightAiMessage  = $('#insightAiMessage');
    const insightRecList    = $('#insightRecList');

    // Motivation
    const motivText = $('#motivText');
    const clearHistoryBtn = $('#clearHistoryBtn');

    /* ---------- STATE ---------- */
    let faceMesh = null, mpCamera = null, stream = null;
    let detecting = false, sessionRunning = false, sessionStart = null, sessionTimer = null;
    let stressChart = null;

    let currentStress = 0, smoothedStress = 0;
    let chartLabels = [], chartData = [];
    let peakStressVal = 0, stressSum = 0, stressSamples = 0;

    let blinkCount = 0, wasEyeClosed = false, blinkWindow = [];
    let frameCount = 0, lastFpsTime = performance.now();

    const EMA_ALPHA = 0.15;
    const GAUGE_CIRC = 2 * Math.PI * 85; // ~534

    // Study Mode
    let studyActive = false, studyStart = null, studyTimerID = null;
    let studyBreaks = 0, studyFocusSamples = [], onBreak = false;
    let studySessions = [];
    let lastBreakReminder = 0;

    // Wellness Reminders
    let reminderTimers = {};
    let notifCount = 0;

    // History
    let stressHistory = [];

    /* ---------- SUGGESTIONS ---------- */
    const SUGGESTIONS = [
        { icon: '☕', title: 'Take a Short Break',       desc: 'Step away from your screen for 5 minutes to reset your cognitive load.' },
        { icon: '💧', title: 'Drink Water',              desc: 'Dehydration amplifies stress. Have a glass of water.' },
        { icon: '🌬️', title: 'Try Breathing Exercises', desc: 'Inhale 4s, hold 4s, exhale 6s. Repeat 4 times.' },
        { icon: '🧘', title: 'Stretch & Move',           desc: 'Roll your shoulders and stand up. Movement releases tension.' },
        { icon: '🎵', title: 'Listen to Calm Music',     desc: 'Ambient or lo-fi music can lower cortisol levels.' },
        { icon: '👁️', title: 'Rest Your Eyes',          desc: '20-20-20: every 20 min, look 20 feet away for 20 seconds.' },
    ];

    const MOTIVATIONAL_QUOTES = [
        '"Believe you can and you\'re halfway there." — Theodore Roosevelt',
        '"The secret of getting ahead is getting started." — Mark Twain',
        '"It does not matter how slowly you go as long as you do not stop." — Confucius',
        '"Your limitation—it\'s only your imagination."',
        '"Push yourself, because no one else is going to do it for you."',
        '"Success is not final, failure is not fatal: it is the courage to continue that counts." — Winston Churchill',
        '"Dream big and dare to fail." — Norman Vaughan',
        '"Hard work beats talent when talent doesn\'t work hard." — Tim Notke',
        '"Don\'t watch the clock; do what it does. Keep going." — Sam Levenson',
        '"The best time to plant a tree was 20 years ago. The second best time is now."',
    ];

    const WELLNESS_TIPS = {
        low: [
            { icon: '🌟', text: 'Great focus! Keep up the excellent work.' },
            { icon: '📚', text: 'You\'re in a great study zone. Try to maintain this rhythm.' },
            { icon: '💪', text: 'Your concentration is strong. Consider tackling harder topics now.' },
        ],
        moderate: [
            { icon: '🌊', text: 'Take a deep breath and relax your shoulders.' },
            { icon: '🧊', text: 'Splash some cold water on your face for a quick refresh.' },
            { icon: '🎯', text: 'Try the Pomodoro technique — study 25 min, break 5 min.' },
        ],
        high: [
            { icon: '🚶', text: 'Step away from the screen and take a short walk.' },
            { icon: '🌿', text: 'Consider a 10-minute guided meditation session.' },
            { icon: '📞', text: 'Talk to someone you trust about how you\'re feeling.' },
        ],
    };

    const CHAT_RESPONSES = [
        "I understand that can be tough. Can you tell me more about what's stressing you?",
        "It's completely normal to feel this way. Remember to take things one step at a time.",
        "Have you tried any relaxation techniques? Deep breathing can really help in moments of stress.",
        "You're doing great by reaching out. That takes courage. What would help you feel better right now?",
        "Sometimes a change of scenery can work wonders. Could you take a short walk?",
        "Remember, it's okay to ask for help. Your wellbeing matters more than any deadline.",
        "I'm here for you. Would you like me to schedule a session with a counsellor?",
        "Try this: close your eyes, take 3 deep breaths, and think of a place that makes you happy.",
        "Stress is temporary. You've overcome challenges before and you'll overcome this one too.",
        "Your feelings are valid. Let's work through this together, one step at a time.",
    ];

    /* ================================================================
       INIT
       ================================================================ */
    grantCameraBtn.addEventListener('click', requestCamera);
    startBtn.addEventListener('click', startDetection);
    stopBtn.addEventListener('click', stopDetection);
    resetBtn.addEventListener('click', resetSession);
    exportBtn.addEventListener('click', exportSession);
    exportReportBtn.addEventListener('click', exportSession);

    startStudyBtn.addEventListener('click', startStudy);
    stopStudyBtn.addEventListener('click', stopStudy);
    takeBreakBtn.addEventListener('click', takeBreak);

    counsellorForm.addEventListener('submit', submitCounsellorRequest);
    chatCounsellorBtn.addEventListener('click', () => chatModal.classList.remove('hidden'));
    closeChatBtn.addEventListener('click', () => chatModal.classList.add('hidden'));
    chatForm.addEventListener('submit', sendChatMessage);

    scheduleBtn.addEventListener('click', () => scheduleModal.classList.remove('hidden'));
    closeScheduleBtn.addEventListener('click', () => scheduleModal.classList.add('hidden'));
    scheduleForm.addEventListener('submit', submitSchedule);

    emergencyBtn.addEventListener('click', emergencySupport);
    notifBellBtn.addEventListener('click', () => { notifCount = 0; updateNotifBadge(); });

    // Insight Modal
    openAnalyzeBtn.addEventListener('click', () => insightModal.classList.remove('hidden'));
    closeInsightBtn.addEventListener('click', () => {
        insightModal.classList.add('hidden');
        insightResults.classList.add('hidden');
        insightInput.value = '';
    });
    runAnalysisBtn.addEventListener('click', handleReportAnalysis);

    // Reminder toggles
    $$('.reminder-toggle').forEach(toggle => {
        toggle.addEventListener('change', () => updateReminder(toggle.dataset.type));
    });
    $$('.reminder-interval').forEach(input => {
        input.addEventListener('change', () => {
            const type = input.closest('.reminder-item').dataset.type;
            updateReminder(type);
            saveReminderSettings();
        });
    });

    injectGaugeGradient();
    loadHistory();
    loadStudySessions();
    loadReminderSettings();
    initReminders();
    setMotivation();
    updateStudyAnalytics();

    /* ---------- CAMERA ---------- */
    async function requestCamera() {
        try {
            stream = await navigator.mediaDevices.getUserMedia({ video: true });
            webcamEl.srcObject = stream;
            await webcamEl.play();
            permissionOverlay.classList.add('hidden');
            loadingOverlay.classList.remove('hidden');
            await initFaceMesh();
        } catch (err) {
            console.error('Camera error', err);
            permissionError.classList.remove('hidden');
        }
    }

    /* ---------- MEDIAPIPE ---------- */
    async function initFaceMesh() {
        loadingStatus.textContent = 'Loading MediaPipe Face Mesh…';
        loadingProgress.style.width = '20%';

        faceMesh = new FaceMesh({
            locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
        });
        faceMesh.setOptions({ maxNumFaces: 1, refineLandmarks: true, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
        faceMesh.onResults(onFaceResults);

        loadingStatus.textContent = 'Warming up model…';
        loadingProgress.style.width = '60%';
        await faceMesh.send({ image: webcamEl });

        loadingStatus.textContent = 'Initializing dashboard…';
        loadingProgress.style.width = '90%';
        initChart();
        await delay(400);
        loadingProgress.style.width = '100%';
        await delay(300);

        stopStream();
        loadingOverlay.classList.add('hidden');
        appEl.classList.remove('hidden');
    }

    /* ---------- FACE MESH RESULTS ---------- */
    function onFaceResults(results) {
        frameCount++;
        const now = performance.now();
        if (now - lastFpsTime >= 1000) {
            fpsBadge.textContent = `${frameCount} FPS`;
            frameCount = 0;
            lastFpsTime = now;
        }

        ctx2d.clearRect(0, 0, landmarkCanvas.width, landmarkCanvas.height);

        if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
            const lm = results.multiFaceLandmarks[0];
            drawLandmarks(lm);
            const features = extractFeatures(lm);
            currentStress = computeStress(features);
            smoothedStress += EMA_ALPHA * (currentStress - smoothedStress);
            updateUI(smoothedStress, features);
        }
    }

    /* ---------- DRAW LANDMARKS ---------- */
    function drawLandmarks(lm) {
        const w = landmarkCanvas.width, h = landmarkCanvas.height;

        // All points
        ctx2d.fillStyle = 'rgba(79,138,255,0.5)';
        for (let i = 0; i < lm.length; i++) {
            ctx2d.beginPath();
            ctx2d.arc(lm[i].x * w, lm[i].y * h, 0.8, 0, 6.28);
            ctx2d.fill();
        }

        // Contour
        const contour = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109,10];
        ctx2d.strokeStyle = 'rgba(79,138,255,0.2)';
        ctx2d.lineWidth = 0.5;
        ctx2d.beginPath();
        contour.forEach((idx, i) => {
            const x = lm[idx].x * w, y = lm[idx].y * h;
            i === 0 ? ctx2d.moveTo(x, y) : ctx2d.lineTo(x, y);
        });
        ctx2d.stroke();

        // Eyes
        drawLoop(lm, w, h, [33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246], 'rgba(34,211,238,0.5)');
        drawLoop(lm, w, h, [362,382,381,380,374,373,390,249,263,466,388,387,386,385,384,398], 'rgba(34,211,238,0.5)');

        // Key stress points
        const keyPts = [70,63,105,66,107,336,296,334,293,300,61,291,13,14,1];
        ctx2d.fillStyle = 'rgba(168,85,247,0.7)';
        keyPts.forEach(idx => {
            ctx2d.beginPath();
            ctx2d.arc(lm[idx].x * w, lm[idx].y * h, 2.2, 0, 6.28);
            ctx2d.fill();
        });
    }

    function drawLoop(lm, w, h, indices, color) {
        ctx2d.strokeStyle = color;
        ctx2d.lineWidth = 1;
        ctx2d.beginPath();
        indices.forEach((idx, i) => {
            const x = lm[idx].x * w, y = lm[idx].y * h;
            i === 0 ? ctx2d.moveTo(x, y) : ctx2d.lineTo(x, y);
        });
        ctx2d.closePath();
        ctx2d.stroke();
    }

    /* ---------- FEATURE EXTRACTION ---------- */
    function extractFeatures(lm) {
        const leftEAR  = ear(lm, [33,160,158,133,153,144]);
        const rightEAR = ear(lm, [362,385,387,263,373,380]);
        const avgEAR   = (leftEAR + rightEAR) / 2;
        const eyeOpenness = clamp((avgEAR - 0.15) / 0.2, 0, 1);

        const eyeClosed = avgEAR < 0.19;
        if (eyeClosed && !wasEyeClosed) { blinkCount++; blinkWindow.push(Date.now()); }
        wasEyeClosed = eyeClosed;
        const now = Date.now();
        blinkWindow = blinkWindow.filter(t => now - t < 60000);
        const blinkRate = blinkWindow.length;
        const blinkScore = clamp((blinkRate - 10) / 25, 0, 1);

        const lBrow = dist3(lm[105], lm[159]);
        const rBrow = dist3(lm[334], lm[386]);
        const browTension = 1 - clamp(((lBrow + rBrow) / 2 - 0.018) / 0.04, 0, 1);

        const lipOpen = dist3(lm[13], lm[14]);
        const mouthW  = dist3(lm[61], lm[291]);
        const mouthCompression = 1 - clamp((lipOpen / (mouthW + 0.001) - 0.02) / 0.12, 0, 1);

        const dx = lm[263].x - lm[33].x;
        const dy = lm[263].y - lm[33].y;
        const headTilt = clamp(Math.abs(Math.atan2(dy, dx) * 57.3) / 20, 0, 1);

        return { eyeOpenness, blinkRate, blinkScore, browTension, mouthCompression, headTilt };
    }

    function ear(lm, idx) {
        const v1 = dist3(lm[idx[1]], lm[idx[5]]);
        const v2 = dist3(lm[idx[2]], lm[idx[4]]);
        const h  = dist3(lm[idx[0]], lm[idx[3]]);
        return (v1 + v2) / (2 * h + 0.0001);
    }

    function dist3(a, b) { return Math.sqrt((a.x-b.x)**2 + (a.y-b.y)**2 + ((a.z||0)-(b.z||0))**2); }
    function clamp(v, mn, mx) { return Math.max(mn, Math.min(mx, v)); }

    /* ---------- STRESS SCORE ---------- */
    function computeStress(f) {
        const eyeStress = f.eyeOpenness < 0.3 ? (1 - f.eyeOpenness / 0.3) :
                          f.eyeOpenness > 0.85 ? (f.eyeOpenness - 0.85) / 0.15 : 0;
        const raw = eyeStress * 0.10 + f.blinkScore * 0.20 + f.browTension * 0.30 +
                    f.mouthCompression * 0.25 + f.headTilt * 0.15;
        return clamp(raw * 100, 0, 100);
    }

    /* ---------- UI UPDATE ---------- */
    function updateUI(stress, features) {
        const pct = Math.round(stress);

        // Gauge
        gaugeFill.style.strokeDashoffset = GAUGE_CIRC - (GAUGE_CIRC * pct / 100);
        stressPercent.textContent = pct;
        updateGaugeColor(pct);

        // Status
        const cat = stressCategory(pct);
        stressStatusEl.textContent = cat.label;
        stressStatusEl.className = 'stress-status ' + cat.css;
        $$('.status-segment').forEach(el => el.classList.remove('active'));
        const seg = $(`.status-segment[data-level="${cat.level}"]`);
        if (seg) seg.classList.add('active');

        // Emotion
        updateEmotion(pct);

        // Feature bars
        setBar('barEyeOpen', 'valEyeOpen', features.eyeOpenness * 100, `${Math.round(features.eyeOpenness * 100)}%`);
        setBar('barBlink',   'valBlink',   features.blinkScore * 100,   `${features.blinkRate}/m`);
        setBar('barBrow',    'valBrow',    features.browTension * 100,  `${Math.round(features.browTension * 100)}%`);
        setBar('barMouth',   'valMouth',   features.mouthCompression * 100, `${Math.round(features.mouthCompression * 100)}%`);
        setBar('barHeadTilt','valHeadTilt', features.headTilt * 100,    `${Math.round(features.headTilt * 100)}%`);

        // Session stats
        stressSamples++;
        stressSum += pct;
        if (pct > peakStressVal) peakStressVal = pct;
        avgStressEl.textContent  = `${Math.round(stressSum / stressSamples)}%`;
        peakStressEl.textContent = `${peakStressVal}%`;

        // Chart (~every 500ms)
        if (stressSamples % 3 === 0) pushChart(pct);

        // Report preview
        rpStress.textContent   = `${pct}%`;
        rpAvg.textContent      = avgStressEl.textContent;
        rpPeak.textContent     = peakStressEl.textContent;
        rpDuration.textContent = sessionTimeEl.textContent;
        rpSessions.textContent = studySessions.length;

        // Suggestions
        if (pct > 60) showSuggestions(); else suggestionsSection.classList.add('hidden');

        // Tips
        updateWellnessTips(pct);

        // Study focus
        if (studyActive && !onBreak) {
            studyFocusSamples.push(100 - pct);
            updateStudyStats();

            // Break reminder (every 25 min)
            const studyElapsed = (Date.now() - studyStart) / 1000;
            if (studyElapsed - lastBreakReminder >= 1500) { // 25 min
                lastBreakReminder = studyElapsed;
                showToast('☕', 'Study Break', 'You\'ve been studying for 25 minutes. Consider a short break!');
                studyTip.textContent = '⏰ You\'ve been studying for a while. Take a 5-minute break!';
            }
        }

        // Counsellor suggestion at very high stress
        if (pct > 85 && stressSamples % 30 === 0) {
            showToast('📞', 'Consider Support', 'Your stress is very high. Consider reaching out via ConnectedMind.in for professional support.');
        }
    }

    function setBar(barId, valId, pct, label) {
        const bar = document.getElementById(barId);
        const val = document.getElementById(valId);
        if (bar) bar.style.width = `${clamp(pct, 0, 100)}%`;
        if (val) val.textContent = label;
    }

    function stressCategory(pct) {
        if (pct < 25)  return { label: 'Relaxed',     css: '',        level: 'relaxed' };
        if (pct < 50)  return { label: 'Focused',     css: 'focused', level: 'focused' };
        if (pct < 75)  return { label: 'Mild Stress', css: 'mild',    level: 'mild' };
        return                 { label: 'High Stress', css: 'high',    level: 'high' };
    }

    function updateEmotion(pct) {
        if (pct < 20) {
            emotionEmoji.textContent = '😊';
            emotionState.textContent = 'Calm & Relaxed';
        } else if (pct < 40) {
            emotionEmoji.textContent = '🙂';
            emotionState.textContent = 'Slightly Attentive';
        } else if (pct < 55) {
            emotionEmoji.textContent = '😐';
            emotionState.textContent = 'Focused & Engaged';
        } else if (pct < 70) {
            emotionEmoji.textContent = '😟';
            emotionState.textContent = 'Mildly Stressed';
        } else if (pct < 85) {
            emotionEmoji.textContent = '😣';
            emotionState.textContent = 'Noticeably Stressed';
        } else {
            emotionEmoji.textContent = '😰';
            emotionState.textContent = 'Highly Stressed';
        }
    }

    function updateGaugeColor(pct) {
        const s1 = document.getElementById('gaugeStop1');
        const s2 = document.getElementById('gaugeStop2');
        if (!s1 || !s2) return;
        if (pct < 25)      { s1.setAttribute('stop-color','#34d399'); s2.setAttribute('stop-color','#22d3ee'); }
        else if (pct < 50) { s1.setAttribute('stop-color','#4f8aff'); s2.setAttribute('stop-color','#22d3ee'); }
        else if (pct < 75) { s1.setAttribute('stop-color','#fbbf24'); s2.setAttribute('stop-color','#f97316'); }
        else               { s1.setAttribute('stop-color','#f87171'); s2.setAttribute('stop-color','#ec4899'); }
    }

    /* ---------- SUGGESTIONS ---------- */
    function showSuggestions() {
        if (!suggestionsSection.classList.contains('hidden')) return;
        suggestionsSection.classList.remove('hidden');
        suggestionsGrid.innerHTML = '';
        const picked = [...SUGGESTIONS].sort(() => 0.5 - Math.random()).slice(0, 3);
        picked.forEach(s => {
            const c = document.createElement('div');
            c.className = 'suggestion-card';
            c.innerHTML = `<div class="suggestion-icon">${s.icon}</div><div><h4>${s.title}</h4><p>${s.desc}</p></div>`;
            suggestionsGrid.appendChild(c);
        });
    }

    /* ---------- WELLNESS TIPS ---------- */
    function updateWellnessTips(pct) {
        const level = pct < 35 ? 'low' : pct < 65 ? 'moderate' : 'high';
        const tips = WELLNESS_TIPS[level];
        tipsCarousel.innerHTML = tips.map(t =>
            `<div class="tip-card glass-card"><span class="tip-icon">${t.icon}</span><p>${t.text}</p></div>`
        ).join('');
    }

    /* ---------- CHART ---------- */
    function initChart() {
        const canvas = $('#stressChart');
        stressChart = new Chart(canvas, {
            type: 'line',
            data: {
                labels: chartLabels,
                datasets: [{
                    label: 'Stress %',
                    data: chartData,
                    borderColor: '#4f8aff',
                    backgroundColor: (() => { const g = canvas.getContext('2d').createLinearGradient(0,0,0,200); g.addColorStop(0,'rgba(79,138,255,0.25)'); g.addColorStop(1,'rgba(79,138,255,0)'); return g; })(),
                    borderWidth: 2, tension: 0.4, fill: true, pointRadius: 0, pointHitRadius: 8
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                animation: { duration: 300 },
                plugins: {
                    legend: { display: false },
                    tooltip: { backgroundColor:'rgba(15,15,35,0.9)', titleColor:'#e8eaff', bodyColor:'#8b8fb0', borderColor:'rgba(79,138,255,0.2)', borderWidth:1, cornerRadius:8, padding:10, displayColors:false, callbacks: { label: c => `Stress: ${c.raw}%` }}
                },
                scales: {
                    x: { grid:{color:'rgba(79,138,255,0.05)'}, ticks:{color:'#5a5e7e',font:{size:10},maxTicksLimit:10} },
                    y: { min:0, max:100, grid:{color:'rgba(79,138,255,0.05)'}, ticks:{color:'#5a5e7e',font:{size:10},callback:v=>v+'%',stepSize:25} }
                },
                interaction: { intersect: false, mode: 'index' }
            }
        });
    }

    function pushChart(value) {
        const now = new Date();
        chartLabels.push(`${pad(now.getMinutes())}:${pad(now.getSeconds())}`);
        chartData.push(value);
        if (chartLabels.length > 120) { chartLabels.shift(); chartData.shift(); }
        stressChart.update('none');
    }

    /* ---------- CONTROLS ---------- */
    async function startDetection() {
        if (detecting) return;
        try {
            if (!stream || !stream.active) {
                stream = await navigator.mediaDevices.getUserMedia({ video: true });
                webcamEl.srcObject = stream;
                await webcamEl.play();
            }
            landmarkCanvas.width  = webcamEl.videoWidth  || 640;
            landmarkCanvas.height = webcamEl.videoHeight || 480;

            detecting = true;
            videoPlaceholder.classList.add('hidden');
            startBtn.disabled = true; stopBtn.disabled = false;
            statusIndicator.classList.add('active');
            statusIndicator.querySelector('.status-text').textContent = 'Detecting';
            chartLiveBadge.style.display = 'inline-flex';

            if (!sessionRunning) {
                sessionRunning = true;
                sessionStart = Date.now();
                sessionTimer = setInterval(updateSessionTime, 1000);
            }

            mpCamera = new Camera(webcamEl, {
                onFrame: async () => { if (detecting) await faceMesh.send({ image: webcamEl }); },
                width: 640, height: 480
            });
            mpCamera.start();
        } catch (err) { console.error('Start error', err); }
    }

    function stopDetection() {
        detecting = false;
        if (mpCamera) { mpCamera.stop(); mpCamera = null; }
        startBtn.disabled = false; stopBtn.disabled = true;
        statusIndicator.classList.remove('active');
        statusIndicator.querySelector('.status-text').textContent = 'Paused';
        chartLiveBadge.style.display = 'none';
    }

    function resetSession() {
        stopDetection();
        stopStream();
        if (stressSamples > 0) saveSessionToHistory();
        if (studyActive) stopStudy();

        currentStress = smoothedStress = peakStressVal = stressSum = stressSamples = blinkCount = 0;
        blinkWindow = []; wasEyeClosed = false;
        sessionRunning = false; sessionStart = null;
        clearInterval(sessionTimer);

        gaugeFill.style.strokeDashoffset = GAUGE_CIRC;
        stressPercent.textContent = '0';
        stressStatusEl.textContent = 'Relaxed';
        stressStatusEl.className = 'stress-status';
        $$('.status-segment').forEach(el => el.classList.remove('active'));
        $(`.status-segment[data-level="relaxed"]`).classList.add('active');

        sessionTimeEl.textContent = '00:00';
        avgStressEl.textContent = '0%'; peakStressEl.textContent = '0%';
        fpsBadge.textContent = '-- FPS';
        statusIndicator.classList.remove('active');
        statusIndicator.querySelector('.status-text').textContent = 'Idle';
        videoPlaceholder.classList.remove('hidden');
        suggestionsSection.classList.add('hidden');
        emotionEmoji.textContent = '😊'; emotionState.textContent = 'Calm & Relaxed';

        chartLabels.length = 0; chartData.length = 0;
        stressChart.update();

        ['barEyeOpen','barBlink','barBrow','barMouth','barHeadTilt'].forEach(id => { const b = document.getElementById(id); if(b) b.style.width = '0%'; });
        ['valEyeOpen','valBlink','valBrow','valMouth','valHeadTilt'].forEach(id => { const v = document.getElementById(id); if(v) v.textContent = '--'; });

        rpStress.textContent = '0%'; rpAvg.textContent = '0%'; rpPeak.textContent = '0%'; rpDuration.textContent = '00:00';
    }

    function updateSessionTime() {
        if (!sessionStart) return;
        const s = Math.floor((Date.now() - sessionStart) / 1000);
        sessionTimeEl.textContent = `${pad(Math.floor(s/60))}:${pad(s%60)}`;
    }

    /* ================================================================
       STUDY MODE
       ================================================================ */
    function startStudy() {
        studyActive = true; onBreak = false;
        studyStart = Date.now();
        studyBreaks = 0; studyFocusSamples = []; lastBreakReminder = 0;
        studyBadge.textContent = 'ON'; studyBadge.classList.add('on');
        startStudyBtn.disabled = true; stopStudyBtn.disabled = false; takeBreakBtn.disabled = false;
        studyTip.textContent = '📖 Study session active. Stay focused!';

        studyTimerID = setInterval(updateStudyTimer, 1000);

        // Auto-start detection if not running
        if (!detecting) startDetection();

        showToast('📚', 'Study Mode', 'Study session started. Stay focused!');
    }

    function stopStudy() {
        if (!studyActive) return;
        studyActive = false; onBreak = false;
        clearInterval(studyTimerID);

        studyBadge.textContent = 'OFF'; studyBadge.classList.remove('on');
        startStudyBtn.disabled = false; stopStudyBtn.disabled = true; takeBreakBtn.disabled = true;
        studyTip.textContent = 'Session ended. Great job!';

        // Save study session
        const elapsed = Math.floor((Date.now() - studyStart) / 1000);
        const avgFocus = studyFocusSamples.length > 0
            ? Math.round(studyFocusSamples.reduce((a,b)=>a+b,0) / studyFocusSamples.length) : 0;
        const productivity = Math.round(avgFocus * (1 - studyBreaks * 0.05));

        const session = {
            date: new Date().toISOString(),
            duration: elapsed,
            focusScore: avgFocus,
            productivity: clamp(productivity, 0, 100),
            breaks: studyBreaks,
            avgStress: stressSamples > 0 ? Math.round(stressSum / stressSamples) : 0
        };
        studySessions.unshift(session);
        if (studySessions.length > 30) studySessions.pop();
        localStorage.setItem('studySessions', JSON.stringify(studySessions));

        updateStudyAnalytics();
        showToast('✅', 'Study Complete', `Session: ${formatDuration(elapsed)}  |  Focus: ${avgFocus}%`);
    }

    function takeBreak() {
        if (!studyActive) return;
        studyBreaks++;
        onBreak = true;
        breaksTakenEl.textContent = studyBreaks;
        studyTip.textContent = '☕ On break. Relax and recharge!';
        showToast('☕', 'Break Time', 'Take 5 minutes to relax. You earned it!');

        // Auto-resume after 5 min
        setTimeout(() => {
            if (studyActive) {
                onBreak = false;
                studyTip.textContent = '📖 Break over. Back to studying!';
                showToast('📚', 'Break Over', 'Time to get back to studying!');
            }
        }, 5 * 60 * 1000);
    }

    function updateStudyTimer() {
        if (!studyStart) return;
        const s = Math.floor((Date.now() - studyStart) / 1000);
        const h = Math.floor(s / 3600);
        const m = Math.floor((s % 3600) / 60);
        const sec = s % 60;
        studyTimerEl.textContent = `${pad(h)}:${pad(m)}:${pad(sec)}`;
    }

    function updateStudyStats() {
        if (studyFocusSamples.length === 0) return;
        const avg = Math.round(studyFocusSamples.reduce((a,b)=>a+b,0) / studyFocusSamples.length);
        focusScoreEl.textContent = `${avg}%`;
        const prod = clamp(Math.round(avg * (1 - studyBreaks * 0.05)), 0, 100);
        productivityEl.textContent = `${prod}%`;
        breaksTakenEl.textContent = studyBreaks;
    }

    function updateStudyAnalytics() {
        if (studySessions.length === 0) {
            totalStudyTimeEl.textContent = '0h 0m';
            totalSessionsEl.textContent  = '0';
            avgFocusEl.textContent        = '--%';
            avgProductivityEl.textContent = '--%';
            return;
        }

        const totalDur  = studySessions.reduce((s, x) => s + x.duration, 0);
        const totalH    = Math.floor(totalDur / 3600);
        const totalM    = Math.floor((totalDur % 3600) / 60);
        totalStudyTimeEl.textContent = `${totalH}h ${totalM}m`;
        totalSessionsEl.textContent  = studySessions.length;
        avgFocusEl.textContent        = `${Math.round(studySessions.reduce((s,x)=>s+x.focusScore,0)/studySessions.length)}%`;
        avgProductivityEl.textContent = `${Math.round(studySessions.reduce((s,x)=>s+x.productivity,0)/studySessions.length)}%`;

        renderHistory();
    }

    /* ================================================================
       WELLNESS REMINDERS
       ================================================================ */
    const REMINDER_META = {
        water:      { icon: '💧', title: 'Hydration Reminder', msg: 'Time to drink some water! Stay hydrated.' },
        medication: { icon: '💊', title: 'Medication Reminder', msg: 'Time to take your medication.' },
        meditation: { icon: '🧘', title: 'Meditation Break',   msg: 'Take a moment to meditate and clear your mind.' },
        rest:       { icon: '😴', title: 'Rest Your Eyes',      msg: 'Look away from the screen for 20 seconds.' },
        break:      { icon: '☕', title: 'Study Break',          msg: 'Take a short study break to recharge.' },
    };

    function initReminders() {
        $$('.reminder-toggle').forEach(toggle => updateReminder(toggle.dataset.type));
    }

    function updateReminder(type) {
        const toggle  = $(`.reminder-toggle[data-type="${type}"]`);
        const input   = $(`#interval${capitalize(type)}`);
        const minutes = parseInt(input.value) || 30;

        if (reminderTimers[type]) { clearInterval(reminderTimers[type]); delete reminderTimers[type]; }

        if (toggle.checked) {
            reminderTimers[type] = setInterval(() => {
                const meta = REMINDER_META[type];
                showToast(meta.icon, meta.title, meta.msg);
            }, minutes * 60 * 1000);
        }
        saveReminderSettings();
    }

    function saveReminderSettings() {
        const settings = {};
        $$('.reminder-item').forEach(item => {
            const type = item.dataset.type;
            const toggle = item.querySelector('.reminder-toggle');
            const input  = item.querySelector('.reminder-interval');
            settings[type] = { enabled: toggle.checked, interval: parseInt(input.value) || 30 };
        });
        localStorage.setItem('reminderSettings', JSON.stringify(settings));
    }

    function loadReminderSettings() {
        try {
            const raw = localStorage.getItem('reminderSettings');
            if (!raw) return;
            const settings = JSON.parse(raw);
            Object.entries(settings).forEach(([type, cfg]) => {
                const toggle = $(`.reminder-toggle[data-type="${type}"]`);
                const input  = $(`#interval${capitalize(type)}`);
                if (toggle) toggle.checked = cfg.enabled;
                if (input)  input.value = cfg.interval;
            });
        } catch {}
    }

    /* ================================================================
       COUNSELLOR
       ================================================================ */
    function submitCounsellorRequest(e) {
        e.preventDefault();
        const name    = $('#ccName').value || 'Anonymous';
        const email   = $('#ccEmail').value || 'Not provided';
        const message = $('#ccMessage').value;
        const anon    = $('#ccAnonymous').checked;
        const attach  = $('#ccAttachReport').checked;

        if (!message.trim()) {
            showToast('⚠️', 'Missing Info', 'Please describe how you\'re feeling.');
            return;
        }

        const request = {
            date: new Date().toISOString(),
            name: anon ? 'Anonymous' : name,
            email: anon ? 'Hidden' : email,
            message,
            anonymous: anon,
            stressReport: attach ? generateReport() : null
        };

        // Save to localStorage
        let requests = [];
        try { requests = JSON.parse(localStorage.getItem('counsellorRequests') || '[]'); } catch {}
        requests.unshift(request);
        localStorage.setItem('counsellorRequests', JSON.stringify(requests));

        counsellorForm.reset();
        showToast('✅', 'Request Sent', 'Your support request has been submitted. A counsellor will reach out soon.');
    }

    function sendChatMessage(e) {
        e.preventDefault();
        const text = chatInput.value.trim();
        if (!text) return;

        // User message
        appendChatMsg(text, 'user');
        chatInput.value = '';

        // Bot response (simulated)
        setTimeout(() => {
            const resp = CHAT_RESPONSES[Math.floor(Math.random() * CHAT_RESPONSES.length)];
            appendChatMsg(resp, 'bot');
        }, 800 + Math.random() * 1200);
    }

    function appendChatMsg(text, who) {
        const div = document.createElement('div');
        div.className = `chat-msg ${who}`;
        const now = new Date();
        div.innerHTML = `<p>${escapeHtml(text)}</p><span class="chat-time">${pad(now.getHours())}:${pad(now.getMinutes())}</span>`;
        chatMessages.appendChild(div);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function submitSchedule(e) {
        e.preventDefault();
        const date  = $('#schedDate').value;
        const time  = $('#schedTime').value;
        const notes = $('#schedNotes').value;
        if (!date || !time) return;

        let schedule = [];
        try { schedule = JSON.parse(localStorage.getItem('counsellorSchedule') || '[]'); } catch {}
        schedule.unshift({ date, time, notes, created: new Date().toISOString() });
        localStorage.setItem('counsellorSchedule', JSON.stringify(schedule));

        scheduleForm.reset();
        scheduleModal.classList.add('hidden');
        showToast('📅', 'Session Booked', `Counselling session scheduled for ${date} at ${time}.`);
    }

    function emergencySupport() {
        showToast('🚨', 'Emergency Support',
            'If you\'re in immediate danger, please call your local emergency services. You can also reach out via ConnectedMind.in. You are not alone.');
        // Open ConnectedMind.in in new tab
        window.open('https://connectedmind.in/', '_blank');
        // Also open chat
        chatModal.classList.remove('hidden');
        appendChatMsg('I\'m here for you. Please tell me what\'s happening, and remember — if you are in immediate danger, please call emergency services. You can also visit ConnectedMind.in for professional support.', 'bot');
    }

    /* ================================================================
       HISTORY / STORAGE
       ================================================================ */
    function loadHistory() {
        try { stressHistory = JSON.parse(localStorage.getItem('stressHistory') || '[]'); } catch { stressHistory = []; }
    }

    function saveSessionToHistory() {
        if (stressSamples === 0) return;
        const elapsed = sessionStart ? Math.floor((Date.now() - sessionStart) / 1000) : 0;
        stressHistory.unshift({
            date: new Date().toISOString(),
            duration: elapsed,
            avgStress: Math.round(stressSum / stressSamples),
            peakStress: peakStressVal,
            samples: stressSamples
        });
        if (stressHistory.length > 50) stressHistory.pop();
        localStorage.setItem('stressHistory', JSON.stringify(stressHistory));
    }

    function loadStudySessions() {
        try { studySessions = JSON.parse(localStorage.getItem('studySessions') || '[]'); } catch { studySessions = []; }
    }

    function renderHistory() {
        // Merge stress history and study sessions for display
        const items = [
            ...stressHistory.map(h => ({ type: 'stress', ...h })),
            ...studySessions.map(s => ({ type: 'study', ...s })),
        ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 15);

        if (items.length === 0) {
            historyList.innerHTML = '<p class="empty-msg">No sessions recorded yet.</p>';
            return;
        }

        historyList.innerHTML = items.map(h => {
            const d = new Date(h.date);
            const dateStr = `${d.toLocaleDateString()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
            const dur = formatDuration(h.duration);
            if (h.type === 'study') {
                return `<div class="history-item"><span class="hi-date">📚 ${dateStr}</span><span class="hi-dur">${dur}</span><span class="hi-stress" style="color:#22d3ee">Focus ${h.focusScore}%</span></div>`;
            }
            const color = h.avgStress < 25 ? '#34d399' : h.avgStress < 50 ? '#4f8aff' : h.avgStress < 75 ? '#fbbf24' : '#f87171';
            return `<div class="history-item"><span class="hi-date">${dateStr}</span><span class="hi-dur">${dur}</span><span class="hi-stress" style="color:${color}">${h.avgStress}%</span></div>`;
        }).join('');
    }

    /* ================================================================
       TOAST NOTIFICATIONS
       ================================================================ */
    function showToast(icon, title, message) {
        notifCount++;
        updateNotifBadge();

        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `
            <span class="toast-icon">${icon}</span>
            <div class="toast-body"><strong>${title}</strong><span>${message}</span></div>
            <button class="toast-close" onclick="this.parentElement.classList.add('out');setTimeout(()=>this.parentElement.remove(),300)">✕</button>
        `;
        toastContainer.appendChild(toast);

        // Auto-dismiss
        setTimeout(() => {
            if (toast.parentElement) {
                toast.classList.add('out');
                setTimeout(() => toast.remove(), 300);
            }
        }, 5000);
    }

    function updateNotifBadge() {
        if (notifCount > 0) { notifBadge.classList.remove('hidden'); notifBadge.textContent = notifCount > 9 ? '9+' : notifCount; }
        else { notifBadge.classList.add('hidden'); }
    }

    /* ================================================================
       EXPORT
       ================================================================ */
    function exportSession() {
        const data = generateReport();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url  = URL.createObjectURL(blob);
        const a    = document.createElement('a');
        a.href = url;
        a.download = `stress-wellness-report-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('📥', 'Report Exported', 'Your stress & wellness report has been downloaded.');
    }

    function generateReport() {
        return {
            exportDate: new Date().toISOString(),
            currentSession: {
                avgStress: stressSamples > 0 ? Math.round(stressSum / stressSamples) : 0,
                peakStress: peakStressVal,
                samples: stressSamples,
                chartData: chartData.map((v, i) => ({ time: chartLabels[i], stress: v }))
            },
            stressHistory,
            studySessions,
            reminderSettings: (() => { try { return JSON.parse(localStorage.getItem('reminderSettings')); } catch { return null; } })(),
            counsellorRequests: (() => { try { return JSON.parse(localStorage.getItem('counsellorRequests')); } catch { return []; } })()
        };
    }

    /* ================================================================
       REPORT ANALYSIS LOGIC
       ================================================================ */
    function handleReportAnalysis() {
        const raw = insightInput.value.trim();
        if (!raw) {
            showToast('⚠️', 'Input Empty', 'Please paste your report JSON data.');
            return;
        }

        try {
            const data = JSON.parse(raw);
            if (!data.currentSession || !data.studySessions) {
                throw new Error('Invalid report format');
            }
            renderAnalysis(data);
            insightResults.classList.remove('hidden');
            showToast('🧪', 'Analysis Complete', 'We\'ve generated insights from your report.');
        } catch (err) {
            console.error('Analysis error', err);
            showToast('❌', 'Invalid JSON', 'The pasted data is not a valid stress report.');
        }
    }

    function renderAnalysis(data) {
        const session = data.currentSession;
        const studies = data.studySessions;
        const chart   = session.chartData || [];

        // 1. Stress Volatility (Standard Deviation Proxy)
        let volatility = 'Low';
        if (chart.length > 1) {
            const diffs = [];
            for(let i=1; i<chart.length; i++) diffs.push(Math.abs(chart[i].stress - chart[i-1].stress));
            const avgDiff = diffs.reduce((a,b)=>a+b,0) / diffs.length;
            volatility = avgDiff > 8 ? 'High' : avgDiff > 4 ? 'Medium' : 'Low';
        }
        stressVolatility.textContent = volatility;
        stressVolatility.style.color = volatility === 'High' ? '#f87171' : volatility === 'Medium' ? '#fbbf24' : '#34d399';

        // 2. Focus Efficiency
        const lastStudy = studies[0] || { focusScore: 0, productivity: 0 };
        const efficiency = Math.round((lastStudy.productivity / (lastStudy.focusScore || 1)) * 100);
        focusEfficiency.textContent = `${efficiency}%`;

        // 3. Health Score (Complex calculation)
        const stressFactor = Math.max(0, 100 - session.avgStress);
        const focusFactor  = lastStudy.focusScore;
        const stabilityFactor = volatility === 'Low' ? 100 : volatility === 'Medium' ? 70 : 40;
        const healthScore = Math.round((stressFactor * 0.4) + (focusFactor * 0.4) + (stabilityFactor * 0.2));
        
        healthScoreCircle.textContent = `${healthScore}%`;
        healthScoreCircle.style.color = healthScore > 75 ? '#34d399' : healthScore > 50 ? '#4f8aff' : '#f87171';

        // 4. AI Message
        let msg = '';
        if (healthScore > 80) msg = "Excellent balance! Your stress levels are stable and focus is high. You're in a sustainable 'Flow State'.";
        else if (healthScore > 60) msg = "Good overall performance. You have some stress peaks, but you're recovering well. Keep utilizing your breaks.";
        else msg = "You're showing signs of high cognitive load. Your stress volatility is affecting your focus efficiency. It's time for a longer reset.";
        insightAiMessage.innerHTML = `<p><strong>AI Perspective:</strong> ${msg}</p>`;

        // 5. Recommendations
        const recs = [];
        if (volatility === 'High') recs.push({ icon: '🌬️', text: 'Practice rhythmic breathing to stabilize stress volatility.' });
        if (session.avgStress > 50) recs.push({ icon: '🚶', text: 'Your baseline stress is elevated. Try a 15-min walk outside.' });
        if (lastStudy.focusScore < 60) recs.push({ icon: '📵', text: 'Minimize digital distractions during your next study block.' });
        if(data.reminderSettings?.water?.interval < 5) recs.push({ icon: '💧', text: 'Your water reminders are too frequent. Adjust to 30-45 min to prevent focus breakage.' });
        recs.push({ icon: '📊', text: 'Compare this session to your weekly average to track progress.' });

        insightRecList.innerHTML = recs.map(r => `
            <li style="display: flex; align-items: flex-start; gap: 0.8rem; margin-bottom: 0.8rem; background: rgba(79,138,255,0.05); padding: 0.8rem; border-radius: 8px;">
                <span>${r.icon}</span>
                <span style="font-size: 0.85rem; color: #e8eaff;">${r.text}</span>
            </li>
        `).join('');
    }

    /* ================================================================
       MOTIVATION
       ================================================================ */
    function setMotivation() {
        motivText.textContent = MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)];
    }

    /* ================================================================
       HELPERS
       ================================================================ */
    function stopStream() { if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } }
    function pad(n) { return String(n).padStart(2, '0'); }
    function delay(ms) { return new Promise(r => setTimeout(r, ms)); }
    function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
    function formatDuration(sec) { const m = Math.floor(sec/60); const s = sec%60; return m > 0 ? `${m}m ${s}s` : `${s}s`; }
    function escapeHtml(t) { const d = document.createElement('div'); d.textContent = t; return d.innerHTML; }

    function injectGaugeGradient() {
        const svg = $('.gauge-svg');
        if (!svg) return;
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        defs.innerHTML = `<linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="100%"><stop id="gaugeStop1" offset="0%" stop-color="#34d399"/><stop id="gaugeStop2" offset="100%" stop-color="#22d3ee"/></linearGradient>`;
        svg.insertBefore(defs, svg.firstChild);
        gaugeFill.setAttribute('stroke', 'url(#gaugeGradient)');
        gaugeFill.style.strokeDasharray = GAUGE_CIRC;
        gaugeFill.style.strokeDashoffset = GAUGE_CIRC;
    }

})();
