
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreText = document.getElementById("score");
const bestText = document.getElementById("best");
const overlay = document.getElementById("overlay");
const message = document.getElementById("message");
const description = document.getElementById("description");
const startBtn = document.getElementById("startBtn");

let width, height;
let running = false;
let score = 0;
let best = Number(localStorage.getItem("neonRushBest")) || 0;
let playerLane = 1;
let obstacles = [];
let lastTime = 0;
let spawnTimer = 0;
let elapsed = 0;
let animationId = null;

bestText.textContent = best;

function resize() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  width = rect.width;
  height = rect.height;

  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resize);
resize();

function laneX(lane, y) {
  const progress = (y - height * 0.18) / (height * 0.82);
  const roadWidth = width * (0.25 + progress * 0.85);
  const center = width / 2;

  return center + (lane - 1) * roadWidth / 3;
}

function drawRoad() {
  ctx.fillStyle = "#080d20";
  ctx.fillRect(0, 0, width, height);

  const horizon = height * 0.18;

  ctx.fillStyle = "#111b40";
  ctx.beginPath();
  ctx.moveTo(width * 0.42, horizon);
  ctx.lineTo(width * 0.58, horizon);
  ctx.lineTo(width * 0.95, height);
  ctx.lineTo(width * 0.05, height);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#00eaff";
  ctx.lineWidth = 2;
  ctx.shadowBlur = 12;
  ctx.shadowColor = "#00eaff";

  ctx.beginPath();
  ctx.moveTo(width * 0.42, horizon);
  ctx.lineTo(width * 0.05, height);
  ctx.moveTo(width * 0.58, horizon);
  ctx.lineTo(width * 0.95, height);
  ctx.stroke();

  ctx.shadowBlur = 0;

  for (let lane = 0; lane < 2; lane++) {
    ctx.strokeStyle = "rgba(130, 110, 255, 0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(width / 2 + (lane - 0.5) * width * 0.06, horizon);
    ctx.lineTo(width / 2 + (lane - 0.5) * width * 0.29, height);
    ctx.stroke();
  }

  // Moving road lights
  const offset = (elapsed * 0.3) % 1;

  for (let i = 0; i < 12; i++) {
    const p = (i / 12 + offset) % 1;
    const y = horizon + p * (height - horizon);
    const spread = 0.25 + p * 0.85;

    ctx.fillStyle = "#684cff";
    ctx.fillRect(width / 2 - spread * 2, y, 3 + p * 3, 2);
    ctx.fillRect(width / 2 + spread * 2, y, 3 + p * 3, 2);
  }
}

function drawPlayer() {
  const y = height * 0.82;
  const x = laneX(playerLane, y);
  const size = Math.max(22, Math.min(38, width * 0.075));

  ctx.save();
  ctx.shadowBlur = 20;
  ctx.shadowColor = "#00eaff";
  ctx.fillStyle = "#00eaff";

  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x + size * 0.65, y + size * 0.55);
  ctx.lineTo(x - size * 0.65, y + size * 0.55);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x - size * 0.12, y - size * 0.15, size * 0.24, size * 0.25);
  ctx.restore();
}

function drawObstacle(obstacle) {
  const x = laneX(obstacle.lane, obstacle.y);
  const progress = (obstacle.y - height * 0.18) / (height * 0.82);
  const size = 12 + progress * 30;

  ctx.save();
  ctx.shadowBlur = 18;
  ctx.shadowColor = "#ff277e";
  ctx.fillStyle = "#ff277e";
  ctx.fillRect(x - size / 2, obstacle.y - size / 2, size, size);

  ctx.strokeStyle = "#ffc3e0";
  ctx.lineWidth = 2;
  ctx.strokeRect(x - size / 2, obstacle.y - size / 2, size, size);
  ctx.restore();
}

function spawnObstacle() {
  obstacles.push({
    lane: Math.floor(Math.random() * 3),
    y: height * 0.19
  });
}

function update(delta) {
  elapsed += delta / 1000;
  spawnTimer += delta;

  const speed = 190 + Math.min(score * 2, 220);
  const spawnDelay = Math.max(450, 1050 - score * 5);

  if (spawnTimer > spawnDelay) {
    spawnObstacle();
    spawnTimer = 0;
  }

  obstacles.forEach(obstacle => {
    obstacle.y += speed * delta / 1000;
  });

  obstacles = obstacles.filter(o => o.y < height + 50);

  const playerY = height * 0.82;

  for (const obstacle of obstacles) {
    if (
      obstacle.lane === playerLane &&
      Math.abs(obstacle.y - playerY) < 28
    ) {
      endGame();
      return;
    }
  }

  score += delta / 1000 * 5;
  scoreText.textContent = Math.floor(score);
}

function render() {
  drawRoad();
  obstacles.forEach(drawObstacle);
  drawPlayer();
}

function loop(timestamp) {
  if (!running) return;

  const delta = Math.min(timestamp - lastTime, 40);
  lastTime = timestamp;

  update(delta);
  render();

  if (running) {
    animationId = requestAnimationFrame(loop);
  }
}

function startGame() {
  if (animationId) cancelAnimationFrame(animationId);

  score = 0;
  elapsed = 0;
  spawnTimer = 0;
  obstacles = [];
  playerLane = 1;
  lastTime = performance.now();
  running = true;

  scoreText.textContent = "0";
  overlay.style.display = "none";

  animationId = requestAnimationFrame(loop);
}

function endGame() {
  running = false;

  const finalScore = Math.floor(score);

  if (finalScore > best) {
    best = finalScore;
    localStorage.setItem("neonRushBest", best);
    bestText.textContent = best;
  }

  message.textContent = "GAME OVER!";
  description.textContent = "Your score: " + finalScore;
  startBtn.textContent = "PLAY AGAIN";
  overlay.style.display = "flex";
}

function moveLeft() {
  if (running) playerLane = Math.max(0, playerLane - 1);
}

function moveRight() {
  if (running) playerLane = Math.min(2, playerLane + 1);
}

startBtn.addEventListener("click", startGame);
document.getElementById("leftBtn").addEventListener("click", moveLeft);
document.getElementById("rightBtn").addEventListener("click", moveRight);

document.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft" || event.key === "a") {
    event.preventDefault();
    moveLeft();
  }

  if (event.key === "ArrowRight" || event.key === "d") {
    event.preventDefault();
    moveRight();
  }
});

let touchStartX = 0;

canvas.addEventListener("touchstart", event => {
  touchStartX = event.changedTouches[0].clientX;
}, { passive: true });

canvas.addEventListener("touchend", event => {
  const difference = event.changedTouches[0].clientX - touchStartX;

  if (Math.abs(difference) > 25) {
    if (difference < 0) moveRight();
    else moveLeft();
  }
}, { passive: true });

render();
