// script.js 맨 윗줄에 추가
console.log("스크립트가 시작되었습니다!");
// MediaPipe 라이브러리 로드
import { GestureRecognizer, FilesetResolver } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3";

const video = document.getElementById('webcam');
const canvas = document.getElementById('flowerCanvas');
const ctx = canvas.getContext('2d');
const statusDiv = document.getElementById('status');

// 불필요한 API 관련 변수 제거
let gestureRecognizer;
let flowerGrowth = 0;
let targetGrowth = 0;
let lastVideoTime = -1;

// 이미지 로드
const closeImg = new Image();
closeImg.src = 'images/close.png';
const openImg = new Image();
openImg.src = 'images/open.jpg';

/**
 * 1. MediaPipe 초기화 및 모델 파일 연결
 */
async function initGestureRecognizer() {
    statusDiv.textContent = "상태: AI 모델 로딩 중...";

    const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
    );

    gestureRecognizer = await GestureRecognizer.createFromOptions(vision, {
        baseOptions: {
            // 다운로드한 파일과 코드를 연결하는 핵심 부분입니다.
            modelAssetPath: "gesture_recognizer.task",
            delegate: "GPU"
        },
        runningMode: "VIDEO"
    });

    statusDiv.textContent = "상태: 준비 완료! 카메라를 켭니다.";
    startWebcam();
}

/**
 * 2. 웹캠 시작
 */
async function startWebcam() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: 640, height: 480 }
        });
        video.srcObject = stream;
        video.addEventListener("loadeddata", () => {
            video.play();
            requestAnimationFrame(loop);
        });
    } catch (err) {
        statusDiv.textContent = "상태: 카메라 연결 실패 (권한을 확인하세요)";
        console.error(err);
    }
}

/**
 * 3. 메인 루프 (인식 + 애니메이션)
 */
function loop() {
    // 애니메이션 처리
    flowerGrowth += (targetGrowth - flowerGrowth) * 0.1; // 부드러운 개화 속도
    drawFlower(flowerGrowth);

    // 실시간 제스처 인식
    if (gestureRecognizer && video.readyState >= 2) {
        if (lastVideoTime !== video.currentTime) {
            lastVideoTime = video.currentTime;

            const results = gestureRecognizer.recognizeForVideo(video, performance.now());

            if (results.gestures.length > 0) {
                const categoryName = results.gestures[0][0].categoryName;

                // 손 모양에 따른 목표 개화 상태 설정
                if (categoryName === "Open_Palm") {
                    targetGrowth = 1;
                    statusDiv.textContent = "상태: 만개 🌸";
                } else if (categoryName === "Closed_Fist") {
                    targetGrowth = 0;
                    statusDiv.textContent = "상태: 봉오리 🌱";
                }
            }
        }
    }

    requestAnimationFrame(loop);
}

/**
 * 4. 꽃 그리기 (기존 로직 유지)
 */
function drawFlower(growth) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!closeImg.complete || !openImg.complete) return;

    const padding = 0.85;
    const imgAspect = closeImg.width / closeImg.height;
    const canvasAspect = canvas.width / canvas.height;
    let drawW, drawH;

    if (canvasAspect > imgAspect) {
        drawH = canvas.height * padding;
        drawW = drawH * imgAspect;
    } else {
        drawW = canvas.width * padding;
        drawH = drawW / imgAspect;
    }

    const drawX = (canvas.width - drawW) / 2;
    const drawY = (canvas.height - drawH) / 2;

    ctx.globalAlpha = 1 - growth;
    ctx.drawImage(closeImg, drawX, drawY, drawW, drawH);

    ctx.globalAlpha = growth;
    ctx.drawImage(openImg, drawX, drawY, drawW, drawH);
    ctx.globalAlpha = 1.0;
}

// 캔버스 크기 조정
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// 초기화 시작
initGestureRecognizer();