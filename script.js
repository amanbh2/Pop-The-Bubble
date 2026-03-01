/* improved projectile game */
const pi = Math.PI;
const gravity = 0.2;          // constant downward acceleration (px / frame^2)
let wind = { ax: 0, ay: 0 };

const ball = document.getElementById('ball');
const bubble = document.getElementById('bubble');
const bigtext = document.getElementById('bigtext');
const box = document.getElementById('box');
const windArrowSpan = document.getElementById('wind-arrow');
const windSpeedSpan = document.getElementById('wind-speed');
const trajectoryCanvas = document.getElementById('trajectory');
const ctx = trajectoryCanvas.getContext('2d');

// starting position of the ball inside the box (px)
const startX = 100;
const startY = 5;

let ebox_width, ebox_height;

function resize() {
    ebox_width = box.clientWidth - 20;
    ebox_height = box.clientHeight - 20;
    trajectoryCanvas.width = box.clientWidth;
    trajectoryCanvas.height = box.clientHeight;
}
window.addEventListener('resize', resize);
resize();

function randWind() {
    const max = 0.3;               // wind acceleration px/frame^2
    // random vector in circle of radius max
    const angle = Math.random() * 2 * pi;
    const mag = Math.random() * max;
    wind.ax = Math.cos(angle) * mag;
    wind.ay = Math.sin(angle) * mag;
    updateWindDisplay();
}

function updateWindDisplay() {
    // create arrow based on vector direction
    const angle = Math.atan2(wind.ay, wind.ax);
    const arrows = ['→','↗','↑','↖','←','↙','↓','↘'];
    const index = Math.round(angle / (Math.PI/4)) % 8;
    windArrowSpan.textContent = arrows[(index+8)%8];
    const speed = Math.hypot(wind.ax, wind.ay);
    windSpeedSpan.textContent = speed.toFixed(2);
}

function newBubble() {
    const x = Math.floor(Math.random() * (ebox_width - 40)) + 10;
    const y = Math.floor(Math.random() * (ebox_height - 40)) + 10;
    bubble.style.left = x + 'px';
    bubble.style.bottom = y + 'px';
    return { x, y };
}

let targetBubble = newBubble();
randWind();

function clearTrajectory() {
    ctx.clearRect(0, 0, trajectoryCanvas.width, trajectoryCanvas.height);
}

function drawTrajectory(v, ang) {
    clearTrajectory();
    ctx.beginPath();
    let x = startX;
    let y = startY;
    let vx = v * Math.cos(ang);
    let vy = v * Math.sin(ang);
    ctx.moveTo(x, ebox_height - y);
    // show just a short preview (few hundred frames)
    for (let t = 0; t < 300; t += 1) {
        vy -= gravity;
        vx += wind.ax;
        vy += wind.ay;
        x += vx;
        y += vy;
        if (y < 0 || x < 0 || x > ebox_width || y > ebox_height) break;
        ctx.lineTo(x, ebox_height - y);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
}

function deg2rad(d) {
    return (pi * d / 180);
}

function computeAim(evt) {
    const rect = box.getBoundingClientRect();
    const clickX = evt.clientX - rect.left;
    const clickY = evt.clientY - rect.top;
    const dx = clickX - startX;
    const dy = (ebox_height - clickY) - startY;
    const ang = Math.atan2(dy, dx);
    const distance = Math.sqrt(dx * dx + dy * dy);
    const v = distance * 0.25; // scale factor for reasonable speeds
    return { v, ang };
}

function launch(v, ang) {
    if (v === undefined || ang === undefined) {
        return; // should always be called with parameters now
    }
    let x = startX;
    let y = startY;
    let vx = v * Math.cos(ang);
    let vy = v * Math.sin(ang);
    bigtext.style.color = 'transparent';
    bubble.classList.remove('bubbles-popped');

    function segmentIntersectsCircle(x1, y1, x2, y2, cx, cy, r) {
        // distance from circle center to segment
        const dx = x2 - x1;
        const dy = y2 - y1;
        const l2 = dx * dx + dy * dy;
        if (l2 === 0) return ((x1 - cx) ** 2 + (y1 - cy) ** 2) <= r * r;
        const t = Math.max(0, Math.min(1, ((cx - x1) * dx + (cy - y1) * dy) / l2));
        const px = x1 + t * dx;
        const py = y1 + t * dy;
        return ((px - cx) ** 2 + (py - cy) ** 2) <= r * r;
    }

    function step() {
        vy -= gravity;
        vx += wind.ax;
        vy += wind.ay;
        const prevX = x;
        const prevY = y;
        x += vx;
        y += vy;
        // circle centers
        const bubX = targetBubble.x + 15;
        const bubY = targetBubble.y + 15;
        if (segmentIntersectsCircle(prevX + 5, prevY + 5, x + 5, y + 5, bubX, bubY, 20)) {
            bubble.classList.add('bubbles-popped');
            bigtext.innerHTML = 'Popped!';
            bigtext.style.color = 'rgba(70, 181, 209, 0.5)';
            // schedule new round
            setTimeout(reset, 1000);
            return;
        }
        if (y < 5 || y > ebox_height || x > ebox_width || x < 10) {
            // missed
            setTimeout(reset, 1000);
            return;
        }
        ball.style.left = x + 'px';
        ball.style.bottom = y + 'px';
        requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

function reset() {
    ball.style.left = startX + 'px';
    ball.style.bottom = startY + 'px';
    bigtext.style.color = 'transparent';
    targetBubble = newBubble();
    randWind();
    clearTrajectory();
}

// event listeners (removed manual inputs and buttons)

// each click always aims and fires; reset on escape

// pointer move shows short preview
box.addEventListener('mousemove', (e) => {
    const aim = computeAim(e);
    drawTrajectory(aim.v, aim.ang);
});
box.addEventListener('touchmove', (e) => {
    const touch = e.touches[0];
    if (!touch) return;
    const aim = computeAim(touch);
    drawTrajectory(aim.v, aim.ang);
});
box.addEventListener('click', (e) => {
    randWind();
    const aim = computeAim(e);
    drawTrajectory(aim.v, aim.ang);
    launch(aim.v, aim.ang);
});
box.addEventListener('touchend', (e) => {
    randWind();
    const touch = e.changedTouches[0];
    if (!touch) return;
    const aim = computeAim(touch);
    drawTrajectory(aim.v, aim.ang);
    launch(aim.v, aim.ang);
});

// keys
document.body.addEventListener('keydown', (e) => {
    if (e.key === ' ' && e.target === document.body) {
        e.preventDefault();
        launch();
    }
    if (e.key === 'Escape') reset();
});

// no initial prediction until user moves pointer

