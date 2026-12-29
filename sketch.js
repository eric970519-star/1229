// 英語單字大冒險：魔法森林的考驗 (單一 p5.js 檔案版)
// 可直接貼到 p5.js Web Editor (editor.p5js.org) 執行，無須額外 CSV 檔
// 操作：電腦用 ← → / A D 移動，1~4 作答，Space 呼叫小貓頭鷹提示
// 手機：點擊左下角 ◀ ▶ 移動，直接點選項作答，右下角點提示按鈕

let gameState = 'title'; // 'title', 'playing', 'quiz', 'win', 'lose'
let allQuestions = [];
let player;
let guardians = [];
let activeGuardian = null;
let currentQIndexInGuardian = 0;
let currentQuestion = null;

let score = 0;
let hearts = 3;
let hintsLeft = 3;
let showingHint = false;
let feedbackState = null; // null, 'correct', 'wrong'
let feedbackText = '';
let feedbackTimer = 0;
let shakeTime = 0;

let cameraX = 0;
const WORLD_WIDTH = 2800;
const GROUND_Y_RATIO = 0.78;

let particles = [];
let touchLeft = false;
let touchRight = false;

// 內建 10 題題庫（easy / medium / hard）
const QUESTIONS = [
  { id: 1, question: 'Which one is a fruit?（哪一個是水果？）', options: ['apple', 'chair', 'book', 'dog'], answer: 'apple', difficulty: 'easy', hint: '想想看，哪一個是可以吃、紅紅圓圓的？' },
  { id: 2, question: '"Cat" 的中文是什麼？', options: ['狗', '貓', '鳥', '魚'], answer: '貓', difficulty: 'easy', hint: '牠會「喵喵」叫喔！' },
  { id: 3, question: 'What color is the sky?', options: ['green', 'blue', 'red', 'yellow'], answer: 'blue', difficulty: 'easy', hint: '天氣好的時候，抬頭看天空是什麼顏色？' },
  { id: 4, question: 'I am hungry. I want to ____.', options: ['sleep', 'eat', 'jump', 'run'], answer: 'eat', difficulty: 'medium', hint: 'hungry 是「肚子餓」，餓了想做什麼呢？' },
  { id: 5, question: 'A ____ has a very long neck.', options: ['rabbit', 'giraffe', 'frog', 'cat'], answer: 'giraffe', difficulty: 'medium', hint: '這種動物脖子長長的，喜歡吃樹葉。' },
  { id: 6, question: 'Please ____ the door. It is cold outside.', options: ['open', 'close', 'swim', 'draw'], answer: 'close', difficulty: 'medium', hint: '外面很冷，我們要把門「關起來」喔！' },
  { id: 7, question: 'How many legs does a spider have?', options: ['four', 'six', 'eight', 'two'], answer: 'eight', difficulty: 'medium', hint: '蜘蛛比昆蟲多兩隻腳，是數字 8！' },
  { id: 8, question: 'My brother ____ soccer every Sunday.', options: ['plays', 'reads', 'drinks', 'sleeps'], answer: 'plays', difficulty: 'hard', hint: 'soccer 是足球，英文裡「踢球」要搭配哪個動詞？' },
  { id: 9, question: 'Can you ____ a bike?', options: ['ride', 'eat', 'fly', 'wash'], answer: 'ride', difficulty: 'hard', hint: '「騎」腳踏車的動詞，跟騎馬是同一個字！' },
  { id: 10, question: 'Look! The birds are ____ in the sky.', options: ['swimming', 'flying', 'cooking', 'reading'], answer: 'flying', difficulty: 'hard', hint: '小鳥有翅膀，牠們在天空中做什麼呢？' }
];

function setup() {
  const w = min(windowWidth - 16, 960);
  const h = min(windowHeight - 16, 560);
  createCanvas(w, h);
  textFont('Noto Sans TC, Microsoft JhengHei, sans-serif');
  allQuestions = QUESTIONS.slice();
  resetGame();
}

function windowResized() {
  const w = min(windowWidth - 16, 960);
  const h = min(windowHeight - 16, 560);
  resizeCanvas(w, h);
}

function pickQuestions(diff, count) {
  let pool = allQuestions.filter(q => q.difficulty === diff);
  shuffle(pool, true);
  return pool.slice(0, count);
}

function resetGame() {
  score = 0;
  hearts = 3;
  hintsLeft = 3;
  cameraX = 0;
  particles = [];
  activeGuardian = null;
  currentQuestion = null;
  showingHint = false;
  feedbackState = null;
  shakeTime = 0;

  player = {
    x: 120,
    speed: 4.5,
    facing: 1,
    walkPhase: 0
  };

  guardians = [
    {
      name: '松鼠守護者',
      type: 'squirrel',
      x: 780,
      cleared: false,
      questions: pickQuestions('easy', 2),
      greeting: '想通過蘑菇小徑嗎？先答對我的問題吧！'
    },
    {
      name: '狐狸守護者',
      type: 'fox',
      x: 1550,
      cleared: false,
      questions: pickQuestions('medium', 2),
      greeting: '不錯喔！接下來考考你動作與動物單字。'
    },
    {
      name: '鹿守護者',
      type: 'deer',
      x: 2250,
      cleared: false,
      questions: pickQuestions('hard', 2),
      greeting: '這是最後的考驗，準備好迎接智慧之星了嗎？'
    }
  ];
}

function draw() {
  push();
  if (shakeTime > 0) {
    translate(random(-6, 6), random(-4, 4));
    shakeTime--;
  }

  drawBackground();
  drawTreehouseGoal();

  if (gameState === 'playing') {
    updatePlayer();
    checkGuardians();
  }

  for (let g of guardians) {
    drawGuardian(g);
  }
  drawPlayer();
  updateAndDrawParticles();

  pop();

  if (gameState === 'title') {
    drawTitleOverlay();
  } else if (gameState === 'playing') {
    drawHUD();
    drawMobileControls();
  } else if (gameState === 'quiz') {
    drawHUD();
    drawQuizOverlay();
  } else if (gameState === 'win') {
    drawEndOverlay(true);
  } else if (gameState === 'lose') {
    drawEndOverlay(false);
  }
}

function drawBackground() {
  const groundY = height * GROUND_Y_RATIO;

  let skyTop, skyBot, hillColor;
  if (cameraX < 900) {
    skyTop = color(120, 205, 250);
    skyBot = color(220, 245, 210);
    hillColor = color(95, 165, 95);
  } else if (cameraX < 1700) {
    skyTop = color(255, 185, 120);
    skyBot = color(255, 235, 185);
    hillColor = color(75, 130, 115);
  } else {
    skyTop = color(25, 38, 85);
    skyBot = color(70, 95, 145);
    hillColor = color(45, 80, 75);
  }

  for (let y = 0; y < groundY; y += 4) {
    let t = y / groundY;
    stroke(lerpColor(skyTop, skyBot, t));
    strokeWeight(5);
    line(0, y, width, y);
  }
  noStroke();

  if (cameraX > 1500) {
    fill(255, 250, 200, map(cameraX, 1500, 1900, 0, 220, true));
    for (let i = 0; i < 40; i++) {
      let sx = (i * 137 - cameraX * 0.1) % width;
      if (sx < 0) sx += width;
      let sy = (i * 53) % (groundY * 0.65);
      circle(sx, sy, (i % 3) + 2);
    }
  }

  fill(hillColor);
  beginShape();
  vertex(0, groundY);
  for (let x = 0; x <= width + 60; x += 60) {
    let wx = x + cameraX * 0.3;
    let h = sin(wx * 0.004) * 55 + cos(wx * 0.002) * 35 + 110;
    vertex(x, groundY - h);
  }
  vertex(width, groundY);
  endShape(CLOSE);

  for (let x = 100; x < WORLD_WIDTH; x += 240) {
    let sx = x - cameraX;
    if (sx < -80 || sx > width + 80) continue;
    fill(105, 70, 45);
    rect(sx - 10, groundY - 95, 20, 95);
    fill(cameraX > 1600 ? color(40, 110, 80) : color(55, 145, 75));
    circle(sx, groundY - 115, 78);
    circle(sx - 24, groundY - 95, 52);
    circle(sx + 24, groundY - 95, 52);
  }

  fill(70, 130, 60);
  rect(0, groundY, width, height - groundY);
  fill(120, 85, 55);
  rect(0, groundY + 18, width, height - groundY - 18);

  fill(255, 255, 255, 190);
  rect(width / 2 - 90, 14, 180, 30, 15);
  fill(40, 60, 45);
  textAlign(CENTER, CENTER);
  textSize(14);
  let zone = cameraX < 650 ? '晨光森林入口' : cameraX < 1350 ? '蘑菇小徑' : cameraX < 2050 ? '迷霧溪谷' : '星光樹屋神殿';
  text(zone, width / 2, 29);
}

function drawTreehouseGoal() {
  const groundY = height * GROUND_Y_RATIO;
  const gx = 2620 - cameraX;
  if (gx < -160 || gx > width + 160) return;

  fill(110, 72, 42);
  rect(gx - 35, groundY - 170, 70, 170);
  fill(190, 145, 85);
  rect(gx - 55, groundY - 210, 110, 80, 10);
  fill(60, 135, 80);
  triangle(gx - 70, groundY - 208, gx, groundY - 275, gx + 70, groundY - 208);
  fill(255, 230, 120);
  rect(gx - 22, groundY - 75, 44, 75, 22, 22, 0, 0);
  fill(255, 250, 170);
  textAlign(CENTER, BOTTOM);
  textSize(14);
  text('終點：魔法樹屋', gx, groundY - 282);
}

function updatePlayer() {
  let moving = false;
  if (keyIsDown(RIGHT_ARROW) || keyIsDown(68) || touchRight) {
    player.x += player.speed;
    player.facing = 1;
    moving = true;
  }
  if (keyIsDown(LEFT_ARROW) || keyIsDown(65) || touchLeft) {
    player.x -= player.speed;
    player.facing = -1;
    moving = true;
  }
  player.x = constrain(player.x, 40, 2620);
  if (moving) player.walkPhase += 0.25;

  let targetCam = player.x - width * 0.32;
  cameraX = lerp(cameraX, constrain(targetCam, 0, WORLD_WIDTH - width), 0.12);

  if (player.x >= 2600 && guardians.every(g => g.cleared)) {
    gameState = 'win';
  }
}

function checkGuardians() {
  for (let g of guardians) {
    if (!g.cleared && abs(player.x - g.x) < 75) {
      activeGuardian = g;
      currentQIndexInGuardian = 0;
      currentQuestion = g.questions[0];
      showingHint = false;
      feedbackState = null;
      gameState = 'quiz';
      break;
    }
  }
}

function drawPlayer() {
  const groundY = height * GROUND_Y_RATIO;
  const px = player.x - cameraX;
  const bob = sin(player.walkPhase) * 4;

  push();
  translate(px, groundY - bob);
  scale(player.facing, 1);

  fill(150, 95, 50);
  rect(-22, -46, 16, 26, 5);
  fill(65, 165, 105);
  rect(-14, -48, 28, 34, 8);
  fill(80, 55, 40);
  rect(-12, -16, 9, 16, 3);
  rect(3, -16, 9, 16, 3);
  fill(255, 224, 190);
  circle(0, -64, 34);
  fill(35);
  circle(7, -65, 5);
  fill(45, 145, 65);
  arc(0, -72, 38, 26, PI, TWO_PI);
  triangle(-8, -80, 14, -95, 10, -76);
  pop();
}

function drawGuardian(g) {
  const groundY = height * GROUND_Y_RATIO;
  const gx = g.x - cameraX;
  if (gx < -100 || gx > width + 100) return;

  push();
  translate(gx, groundY);

  if (g.type === 'squirrel') {
    fill(190, 105, 45);
    ellipse(22, -38, 28, 52);
    fill(215, 130, 60);
    ellipse(0, -28, 34, 48);
    circle(0, -60, 32);
    fill(255, 235, 200);
    ellipse(-4, -26, 18, 30);
    fill(30);
    circle(-7, -62, 5);
  } else if (g.type === 'fox') {
    fill(220, 95, 40);
    triangle(12, -25, 42, -55, 28, -12);
    fill(225, 100, 45);
    rect(-18, -50, 36, 48, 14);
    fill(55, 135, 220);
    rect(-20, -52, 40, 10, 4);
    fill(225, 100, 45);
    triangle(-16, -74, -6, -98, 2, -74);
    triangle(4, -74, 14, -98, 20, -74);
    circle(0, -68, 36);
    fill(30);
    circle(-8, -70, 5);
  } else {
    stroke(120, 85, 50);
    strokeWeight(4);
    line(-6, -86, -18, -112);
    line(6, -86, 18, -112);
    noStroke();
    fill(185, 140, 95);
    ellipse(0, -38, 42, 62);
    circle(0, -74, 34);
    fill(255, 245, 220);
    circle(-8, -42, 6);
    circle(6, -34, 5);
    fill(30);
    circle(-8, -76, 5);
  }

  fill(255, 255, 255, 220);
  rect(-48, -135, 96, 22, 10);
  fill(40);
  textAlign(CENTER, CENTER);
  textSize(12);
  text(g.cleared ? g.name + ' ✓' : g.name, 0, -124);
  pop();
}

function drawHUD() {
  fill(0, 0, 0, 120);
  rect(14, 14, 210, 42, 12);
  fill(255);
  textAlign(LEFT, CENTER);
  textSize(16);
  let heartsStr = '';
  for (let i = 0; i < 3; i++) heartsStr += i < hearts ? '❤️' : '🤍';
  text(`${heartsStr}  分數: ${score}`, 26, 35);
}

function drawMobileControls() {
  fill(0, 0, 0, 110);
  rect(18, height - 76, 58, 58, 16);
  rect(88, height - 76, 58, 58, 16);
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(24);
  text('◀', 47, height - 47);
  text('▶', 117, height - 47);
}

function drawTitleOverlay() {
  fill(18, 32, 22, 175);
  rect(0, 0, width, height);

  fill(255, 238, 150);
  textAlign(CENTER, CENTER);
  textSize(min(width * 0.055, 42));
  text('英語單字大冒險', width / 2, height * 0.30);

  fill(220, 245, 225);
  textSize(min(width * 0.032, 22));
  text('魔法森林的考驗', width / 2, height * 0.39);

  fill(255);
  textSize(15);
  text('← → 移動 | 1~4 作答 | Space 呼叫小貓頭鷹提示', width / 2, height * 0.50);

  let bx = width / 2 - 95, by = height * 0.60, bw = 190, bh = 54;
  fill(70, 185, 105);
  rect(bx, by, bw, bh, 27);
  fill(255);
  textSize(22);
  text('開始冒險', width / 2, by + bh / 2);
}

function drawQuizOverlay() {
  fill(0, 0, 0, 145);
  rect(0, 0, width, height);

  let pw = min(width - 36, 700);
  let ph = min(height - 60, 400);
  let px = (width - pw) / 2;
  let py = (height - ph) / 2;

  fill(255, 252, 242);
  stroke(90, 145, 85);
  strokeWeight(4);
  rect(px, py, pw, ph, 20);
  noStroke();

  fill(65, 125, 75);
  textAlign(LEFT, TOP);
  textSize(16);
  text(`${activeGuardian.name}（第 ${currentQIndexInGuardian + 1} / ${activeGuardian.questions.length} 題）`, px + 24, py + 18);

  fill(35);
  textSize(min(width * 0.032, 22));
  text(currentQuestion.question, px + 24, py + 54, pw - 48, 70);

  let optW = (pw - 64) / 2;
  let optH = 54;
  let startY = py + 132;
  for (let i = 0; i < 4; i++) {
    let col = i % 2;
    let row = floor(i / 2);
    let ox = px + 24 + col * (optW + 16);
    let oy = startY + row * (optH + 14);
    fill(235, 245, 232);
    stroke(120, 165, 115);
    strokeWeight(2);
    rect(ox, oy, optW, optH, 12);
    noStroke();

    fill(30);
    textAlign(LEFT, CENTER);
    textSize(18);
    text(`${i + 1}. ${currentQuestion.options[i]}`, ox + 16, oy + optH / 2);
  }

  let hx = px + pw - 210;
  let hy = py + ph - 62;
  fill(hintsLeft > 0 ? color(245, 185, 65) : color(190));
  rect(hx, hy, 186, 42, 21);
  fill(45, 30, 10);
  textAlign(CENTER, CENTER);
  textSize(15);
  text(hintsLeft > 0 ? `🦉 提示 (剩 ${hintsLeft} 次)` : '🦉 提示已用完', hx + 93, hy + 21);

  if (showingHint) {
    fill(255, 240, 195);
    rect(px + 24, py + ph - 108, pw - 48, 38, 10);
    fill(85, 55, 10);
    textAlign(LEFT, CENTER);
    textSize(14);
    text(`小貓頭鷹提示：${currentQuestion.hint}`, px + 36, py + ph - 89);
  }

  if (feedbackState) {
    fill(feedbackState === 'correct' ? color(50, 165, 85, 235) : color(205, 65, 65, 235));
    rect(px + 24, py + ph - 62, pw - 250, 42, 12);
    fill(255);
    textAlign(LEFT, CENTER);
    textSize(15);
    text(feedbackText, px + 38, py + ph - 41);

    if (millis() > feedbackTimer) {
      advanceQuiz();
    }
  }
}

function submitAnswer(optIndex) {
  if (gameState !== 'quiz' || feedbackState !== null) return;
  let chosen = currentQuestion.options[optIndex];
  if (chosen === currentQuestion.answer) {
    score += 10;
    feedbackState = 'correct';
    feedbackText = '太棒了！答對 +10 分 ✨';
    spawnStars(width / 2, height / 2);
  } else {
    hearts = max(0, hearts - 1);
    shakeTime = 14;
    feedbackState = 'wrong';
    feedbackText = `答錯了，正確答案是：${currentQuestion.answer}`;
  }
  feedbackTimer = millis() + 1400;
}

function triggerHint() {
  if (gameState !== 'quiz' || feedbackState !== null) return;
  if (!showingHint && hintsLeft > 0) {
    hintsLeft--;
    showingHint = true;
  }
}

function advanceQuiz() {
  feedbackState = null;
  showingHint = false;

  if (hearts <= 0) {
    gameState = 'lose';
    return;
  }

  currentQIndexInGuardian++;
  if (currentQIndexInGuardian < activeGuardian.questions.length) {
    currentQuestion = activeGuardian.questions[currentQIndexInGuardian];
  } else {
    activeGuardian.cleared = true;
    activeGuardian = null;
    currentQuestion = null;
    gameState = 'playing';
  }
}

function spawnStars(x, y) {
  for (let i = 0; i < 20; i++) {
    particles.push({
      x: x,
      y: y,
      vx: random(-5, 5),
      vy: random(-6, -1),
      life: 255
    });
  }
}

function updateAndDrawParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.15;
    p.life -= 6;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    fill(255, 225, 75, p.life);
    circle(p.x, p.y, 10);
  }
}

function drawEndOverlay(isWin) {
  fill(0, 0, 0, 175);
  rect(0, 0, width, height);

  fill(isWin ? color(255, 230, 120) : color(255, 160, 160));
  textAlign(CENTER, CENTER);
  textSize(36);
  text(isWin ? '恭喜過關！點亮智慧之星！' : '能量耗盡，再試一次吧！', width / 2, height * 0.34);

  fill(255);
  textSize(22);
  text(`最終分數：${score} 分 | 剩餘愛心：${hearts}`, width / 2, height * 0.46);

  fill(70, 185, 105);
  rect(width / 2 - 95, height * 0.58, 190, 52, 26);
  fill(255);
  textSize(20);
  text('再玩一次', width / 2, height * 0.58 + 26);
}

function keyPressed() {
  if (gameState === 'quiz') {
    if (key === '1') submitAnswer(0);
    if (key === '2') submitAnswer(1);
    if (key === '3') submitAnswer(2);
    if (key === '4') submitAnswer(3);
    if (key === ' ') triggerHint();
  } else if (gameState === 'title' && keyCode === ENTER) {
    gameState = 'playing';
  }
}

function mousePressed() {
  handlePointer(mouseX, mouseY);
}

function touchStarted() {
  if (touches.length > 0) {
    for (let t of touches) {
      if (t.x >= 18 && t.x <= 76 && t.y >= height - 76 && t.y <= height - 18) touchLeft = true;
      if (t.x >= 88 && t.x <= 146 && t.y >= height - 76 && t.y <= height - 18) touchRight = true;
    }
    handlePointer(touches[0].x, touches[0].y);
  }
  return false;
}

function touchEnded() {
  touchLeft = false;
  touchRight = false;
}

function handlePointer(mx, my) {
  if (gameState === 'title') {
    let bx = width / 2 - 95, by = height * 0.60, bw = 190, bh = 54;
    if (mx >= bx && mx <= bx + bw && my >= by && my <= by + bh) {
      resetGame();
      gameState = 'playing';
    }
    return;
  }

  if (gameState === 'win' || gameState === 'lose') {
    let bx = width / 2 - 95, by = height * 0.58, bw = 190, bh = 52;
    if (mx >= bx && mx <= bx + bw && my >= by && my <= by + bh) {
      resetGame();
      gameState = 'playing';
    }
    return;
  }

  if (gameState === 'quiz') {
    let pw = min(width - 36, 700);
    let ph = min(height - 60, 400);
    let px = (width - pw) / 2;
    let py = (height - ph) / 2;

    let optW = (pw - 64) / 2;
    let optH = 54;
    let startY = py + 132;
    for (let i = 0; i < 4; i++) {
      let col = i % 2;
      let row = floor(i / 2);
      let ox = px + 24 + col * (optW + 16);
      let oy = startY + row * (optH + 14);
      if (mx >= ox && mx <= ox + optW && my >= oy && my <= oy + optH) {
        submitAnswer(i);
        return;
      }
    }

    let hx = px + pw - 210;
    let hy = py + ph - 62;
    if (mx >= hx && mx <= hx + 186 && my >= hy && my <= hy + 42) {
      triggerHint();
    }
  }
}

