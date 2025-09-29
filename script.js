(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', { alpha: false });
  const W = (canvas.width = 1200);
  const H = (canvas.height = 300);

  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('best');
  const overlay = document.getElementById('overlay');
  const msg = document.getElementById('msg');
  const restartBtn = document.getElementById('restart');

  let running = true, gameOver = false, speed = 6, gravity = 0.8, tick = 0, spawnTimer = 0;
  let obstacleInterval = 60, obstacles = [], clouds = [], birds = [], score = 0;
  let best = Number(localStorage.getItem('dino_best') || 0);

  // 🔹 Your dino picture
  const dinoImg = new Image();
  dinoImg.src = 'luffy.png'; // <-- Change this to your PNG file

  const dino = { x: 80, y: H - 64, vy: 0, w: 64, h: 64, grounded: true, jumpPower: -15 };

  function drawGround(offset) {
    ctx.fillStyle = '#dedede';
    ctx.fillRect(0, H - 20, W, 20);
    ctx.fillStyle = '#d0d0d0';
    const size = 16;
    for (let i = -offset % size; i < W; i += size) {
      ctx.fillRect(i, H - 20, size * 0.6, 6);
    }
  }

  function spawnObstacle() {
    const h = 40 + Math.random() * 40;
    const w = 15 + Math.random() * 20;
    obstacles.push({ x: W + 20, y: H - 20 - h, w, h, passed: false, color: 'green', type: 'cactus' });
  }

  function spawnBird() {
    const w = 32, h = 28;
    const y = 60 + Math.random() * 80;
    birds.push({ x: W + 40, y, w, h, flap: 0, type: 'bird' });
  }

  function drawDino() {
    ctx.drawImage(dinoImg, dino.x, dino.y - dino.h, dino.w, dino.h);
  }

  function roundRect(c, x, y, width, height, r, fill) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + width, y, x + width, y + height, r);
    c.arcTo(x + width, y + height, x, y + height, r);
    c.arcTo(x, y + height, x, y, r);
    c.arcTo(x, y, x + width, y, r);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }

  function jump() {
    if (gameOver) return;
    if (dino.grounded) {
      dino.vy = dino.jumpPower;
      dino.grounded = false;
    }
  }

  function handleKey(e) {
    if (e.code === 'Space' || e.code === 'ArrowUp') {
      e.preventDefault();
      jump();
    } else if (e.key === 'r' || e.key === 'R') {
      if (gameOver) reset();
    }
  }

  function update() {
    if (!running) return;
    tick++;
    ctx.clearRect(0, 0, W, H);

    drawGround(tick * speed * 0.6);

    // Dino physics
    dino.vy += gravity;
    dino.y += dino.vy;
    const groundY = H - 20;
    if (dino.y > groundY) {
      dino.y = groundY;
      dino.vy = 0;
      dino.grounded = true;
    }
    drawDino();

    // 🔹 Spawn system (harder)
    spawnTimer++;
    let spawnRate = Math.max(20, obstacleInterval - Math.floor(score / 3));
    if (spawnTimer > spawnRate) {
      let spawns = 1 + Math.floor(Math.random() * 2); // sometimes 2 at once
      for (let i = 0; i < spawns; i++) {
        if (Math.random() < 0.5) spawnObstacle();
        else spawnBird();
      }
      spawnTimer = 0;
    }

    // Obstacles
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      o.x -= speed;
      ctx.fillStyle = o.color;
      roundRect(ctx, o.x, o.y, o.w, o.h, 4, o.color);

      const dRect = { x: dino.x, y: dino.y - dino.h, w: dino.w, h: dino.h };
      if (collides(dRect, o)) endGame();
      if (!o.passed && o.x + o.w < dino.x) {
        score++;
        o.passed = true;
      }
      if (o.x + o.w < 0) obstacles.splice(i, 1);
    }

    // Birds
    for (let i = birds.length - 1; i >= 0; i--) {
      const b = birds[i];
      b.x -= speed + 2;
      b.flap++;
      drawBird(ctx, b.x, b.y, b.w, b.h, b.flap);

      const dRect = { x: dino.x, y: dino.y - dino.h, w: dino.w, h: dino.h };
      if (collides(dRect, b)) endGame();
      if (b.x + b.w < 0) birds.splice(i, 1);
    }

    // Score
    scoreEl.textContent = 'Score: ' + score;
    bestEl.textContent = 'Best: ' + best;

    // 🔹 Speed ramps up much faster
    if (running && !gameOver) {
      speed += 0.01;
    }

    if (running) requestAnimationFrame(update);
  }

  function endGame() {
    running = false;
    gameOver = true;
    if (score > best) {
      best = score;
      localStorage.setItem('dino_best', best);
    }
    overlay.classList.remove('hidden');
    msg.textContent = 'Game Over!';
  }

  function reset() {
    running = true;
    gameOver = false;
    speed = 6;
    tick = 0;
    spawnTimer = 0;
    obstacles = [];
    birds = [];
    clouds = [];
    score = 0;
    dino.y = H - 64;
    dino.vy = 0;
    dino.grounded = true;
    overlay.classList.add('hidden');
    update();
  }

  function drawBird(ctx, x, y, w, h, flap) {
    ctx.save();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(Math.sin(flap / 6) * 0.3);
    ctx.beginPath();
    ctx.ellipse(0, 0, w / 2.5, h / 4, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#eee";
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(x + w - 4, y + h / 2);
    ctx.lineTo(x + w + 6, y + h / 2 - 4);
    ctx.lineTo(x + w + 6, y + h / 2 + 4);
    ctx.closePath();
    ctx.fillStyle = "#ffb300";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x + w * 0.7, y + h * 0.45, 2, 0, Math.PI * 2);
    ctx.fillStyle = "#222";
    ctx.fill();

    ctx.restore();
  }

  function collides(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  window.addEventListener('keydown', handleKey);
  restartBtn.addEventListener('click', reset);

  update();
})();
