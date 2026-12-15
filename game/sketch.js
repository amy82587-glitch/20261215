// ==================== 全域狀態與資源變數 ====================
let bgImages = [];
let guardImg;
let guardFrames = []; // 存放裁切後的單隻關主影格
let questions = [];
let audioCtx = null;

// 透過網址參數 ?mode=bookstore 或 ?mode=arcade 決定商店關卡類型
const urlParams = new URLSearchParams(window.location.search);
const shopMode = urlParams.get("mode") === "bookstore" ? "bookstore" : "arcade";

// 關主精靈圖格數設定
const GUARD_COLS = 4;

// 角色與關卡狀態
let heroX = 80;
let heroSpeed = 4.6;
let facingRight = true;
let isMoving = false;
let walkAnimTimer = 0;
let guardAnimTimer = 0;

let score = 0;
let currentGuardIndex = 0; // 目前正在挑戰的關主索引（0 ~ 2）
let clearedGuards = [false, false, false];
let activeQuestion = null;
let feedbackMessage = "";
let feedbackTimer = 0;
let allGuardsCleared = false;
let exitedToTown = false;

// 三位關主的水平位置比例（依畫布寬度動態計算）
const guardRatios = [0.34, 0.56, 0.76];

// 電玩店預設題庫
const arcadeFallbackQuestions = [
  {
    q: "1. 哪一種程式庫適合在網頁上畫出 3D 場景？",
    options: ["A. Three.js", "B. Photoshop", "C. Excel"],
    answer: 0
  },
  {
    q: "2. 角色走動時讓手腳來回擺動，主要運用哪種三角函式？",
    options: ["A. sin()", "B. tan()", "C. log()"],
    answer: 0
  },
  {
    q: "3. 遊戲內嵌在網頁中通知外層頁面回到小鎮，常用什麼方法？",
    options: ["A. postMessage", "B. alert", "C. prompt"],
    answer: 0
  }
];

// 書店國文題庫（三位關主各一題）
const bookstoreChineseQuestions = [
  {
    q: "【國文關主一】「朝辭白帝彩雲間，千里江陵一日還」描寫的是哪一種情緒與速度感？",
    options: ["A. 歸心似箭、行船迅捷", "B. 離愁滿懷、步履蹣跚", "C. 思鄉情怯、風雪阻路"],
    answer: 0
  },
  {
    q: "【國文關主二】下列哪一個成語的意思與「才華出眾、鋒芒畢露」最相近？",
    options: ["A. 嶄露頭角", "B. 緣木求魚", "C. 掩耳盜鈴"],
    answer: 0
  },
  {
    q: "【國文關主三】《詩經·氓》中「士之耽兮，猶可說也；女之耽兮，不可說也」的「說」字讀音與意義為？",
    options: ["A. ㄊㄨㄛ，解脫", "B. ㄕㄨㄛ，說話", "C. ㄩㄝˋ，喜悅"],
    answer: 0
  }
];

// 手機 / 觸控左右移動狀態
const touchState = {
  left: false,
  right: false
};

// 儲存目前畫面上的答題選項矩形區域
let optionRects = [];

// ==================== Web Audio 音效輔助 ====================
function playTone(freq, duration = 0.16, type = "sine") {
  try {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (err) {
    // 忽略音訊限制錯誤
  }
}

// ==================== 預載圖片與題目 ====================
function preload() {
  bgImages[0] = loadImage("./assets/images/bg_1.png", () => {}, () => { bgImages[0] = null; });
  bgImages[1] = loadImage("./assets/images/bg_2.png", () => {}, () => { bgImages[1] = null; });
  bgImages[2] = loadImage("./assets/images/bg_3.png", () => {}, () => { bgImages[2] = null; });

  guardImg = loadImage("./assets/images/guard.png", () => {}, () => { guardImg = null; });

  if (shopMode === "bookstore") {
    // 書店模式優先使用國文題庫
    questions = bookstoreChineseQuestions.slice();
  } else {
    // 電玩店模式嘗試讀取 questions.csv，失敗則使用預設電玩題庫
    questions = arcadeFallbackQuestions.slice();
    loadStrings(
      "./data/questions.csv",
      (rows) => {
        parseQuestionsCSV(rows);
      },
      () => {
        questions = arcadeFallbackQuestions.slice();
      }
    );
  }
}

// 解析 questions.csv（支援：題目,選項A,選項B,選項C,正確答案）
function parseQuestionsCSV(rows) {
  if (!rows || rows.length <= 1) {
    questions = arcadeFallbackQuestions.slice();
    return;
  }

  const parsed = [];
  for (let i = 1; i < rows.length; i++) {
    const line = rows[i].trim();
    if (!line) continue;
    const cols = line.split(",");
    if (cols.length >= 5) {
      const qText = cols[0].trim();
      const opts = [cols[1].trim(), cols[2].trim(), cols[3].trim()];
      const rawAns = cols[4].trim().toUpperCase();
      let ansIdx = 0;

      if (rawAns === "A" || rawAns === "0" || rawAns === "1") {
        ansIdx = rawAns === "1" ? 0 : (rawAns === "A" ? 0 : Number(rawAns));
      } else if (rawAns === "B" || rawAns === "2") {
        ansIdx = 1;
      } else if (rawAns === "C" || rawAns === "3") {
        ansIdx = 2;
      }

      parsed.push({
        q: qText,
        options: opts,
        answer: constrain(ansIdx, 0, 2)
      });
    }
  }

  questions = parsed.length >= 3 ? parsed : arcadeFallbackQuestions.slice();
}

// 將水平精靈圖拆分為多張獨立圖格（用於關主精靈圖）
function sliceSpriteRow(sheetImg, cols) {
  const frames = [];
  if (!sheetImg || sheetImg.width <= 0 || sheetImg.height <= 0) return frames;

  const fw = Math.floor(sheetImg.width / cols);
  const fh = sheetImg.height;
  for (let c = 0; c < cols; c++) {
    frames.push(sheetImg.get(c * fw, 0, fw, fh));
  }
  return frames;
}

// ==================== 畫布初始化 ====================
function setup() {
  pixelDensity(1);
  createCanvas(windowWidth, windowHeight);
  window.focus();

  guardFrames = sliceSpriteRow(guardImg, GUARD_COLS);

  if (!questions || questions.length === 0) {
    questions = shopMode === "bookstore"
      ? bookstoreChineseQuestions.slice()
      : arcadeFallbackQuestions.slice();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  heroX = constrain(heroX, 40, width - 50);
}

// 取得第 i 位關主的畫面 X 座標
function getGuardScreenX(index) {
  return width * guardRatios[index];
}

// ==================== 主繪製與邏輯迴圈 ====================
function draw() {
  if (shopMode === "bookstore") {
    background(36, 28, 22); // 書店溫暖木質背景底色
  } else {
    background(20, 24, 38); // 電玩店深色背景底色
  }

  // 依目前進度切換背景圖
  const bgIdx = constrain(currentGuardIndex, 0, bgImages.length - 1);
  if (bgImages[bgIdx]) {
    image(bgImages[bgIdx], 0, 0, width, height);
  }

  // 書店模式加上柔和書卷氛圍遮罩，區別於電玩店
  if (shopMode === "bookstore") {
    fill(254, 243, 199, 65);
    noStroke();
    rect(0, 0, width, height);
  }

  const floorY = height * 0.78;
  stroke(255, 255, 255, 110);
  strokeWeight(2);
  line(0, floorY, width, floorY);

  // 繪製最右邊的「出口」
  const exitX = width - 75;
  drawExitPortal(exitX, floorY - 96, allGuardsCleared);

  // 更新關主動畫計時器並繪製三位關主
  guardAnimTimer += 0.08;
  for (let i = 0; i < guardRatios.length; i++) {
    const gx = getGuardScreenX(i);
    drawGuard(gx, floorY - 78, i + 1, clearedGuards[i]);

    // 走到尚未通過的關主面前時彈出問答視窗
    if (!clearedGuards[i] && !activeQuestion && !exitedToTown && abs(heroX - gx) < 38) {
      currentGuardIndex = i;
      activeQuestion = questions[i % questions.length];
      isMoving = false;
      touchState.left = false;
      touchState.right = false;
    }
  }

  // 主角移動控制（問答中或已準備回小鎮時不移動）
  isMoving = false;
  if (!activeQuestion && !exitedToTown) {
    const moveLeft = keyIsDown(LEFT_ARROW) || keyIsDown(65) || touchState.left;
    const moveRight = keyIsDown(RIGHT_ARROW) || keyIsDown(68) || touchState.right;

    if (moveRight) {
      heroX += heroSpeed;
      facingRight = true;
      isMoving = true;
    } else if (moveLeft) {
      heroX -= heroSpeed;
      facingRight = false;
      isMoving = true;
    }

    // 限制主角不可越過尚未通過的關主，也不可超出畫面左右邊界
    let maxAllowedX = width - 40;
    if (!allGuardsCleared) {
      const targetGuardX = getGuardScreenX(currentGuardIndex);
      maxAllowedX = min(maxAllowedX, targetGuardX - 32);
    }
    heroX = constrain(heroX, 40, maxAllowedX);

    // 三位關主全數通過且走到最右邊的「出口」，通知外層回到 3D 小鎮
    if (allGuardsCleared && heroX >= exitX - 24) {
      exitedToTown = true;
      notifyTownCompleted();
    }
  }

  // 繪製單一主角（腳底剛好落在 floorY）
  drawHero(heroX, floorY);

  // 左上角得分與進度資訊
  drawHud();

  // 答題回饋訊息
  if (feedbackTimer > 0) {
    feedbackTimer--;
    drawFeedbackBanner(feedbackMessage);
  }

  // 關主題目視窗
  if (activeQuestion) {
    drawQuestionModal(activeQuestion);
  } else {
    optionRects = [];
  }

  // 手機 / 觸控左右移動按鈕
  drawMobileGameControls();
}

// 繪製單一關主角色
function drawGuard(x, y, indexNum, isCleared) {
  push();
  if (guardFrames.length > 0) {
    const idx = ((floor(guardAnimTimer) % guardFrames.length) + guardFrames.length) % guardFrames.length;
    image(guardFrames[idx], x - 34, y, 68, 78);
  } else if (guardImg && guardImg.width > 0) {
    image(guardImg, x - 34, y, 68, 78);
  } else {
    fill(isCleared ? "#4ade80" : "#f43f5e");
    rect(x - 24, y, 48, 78, 8);
  }

  const prefix = shopMode === "bookstore" ? "文關主" : "關主";
  fill(255);
  stroke(0, 180);
  strokeWeight(3);
  textAlign(CENTER, CENTER);
  textSize(14);
  text(isCleared ? `${prefix}${indexNum} (已通關)` : `${prefix}${indexNum}`, x, y - 14);
  pop();
}

// 繪製最右邊的出口
function drawExitPortal(x, y, unlocked) {
  push();
  fill(unlocked ? "#22c55e" : "#475569");
  stroke("#ffffff");
  strokeWeight(2);
  rect(x - 32, y, 64, 96, 10);

  fill("#ffffff");
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(15);
  text(unlocked ? "出口\n(前往)" : "出口\n(鎖定)", x, y + 48);
  pop();
}

// 繪製「單獨的一個人」主角（走路時手腳與步伐自然擺動）
function drawHero(x, floorY) {
  push();
  let swing = 0;
  let bobY = 0;

  if (isMoving) {
    walkAnimTimer += 0.24;
    swing = sin(walkAnimTimer) * 12;
    bobY = -abs(sin(walkAnimTimer)) * 4;
  } else {
    walkAnimTimer = 0;
  }

  translate(x, floorY + bobY);
  if (!facingRight) {
    scale(-1, 1);
  }

  // 後方手臂（反向擺動）
  stroke("#2563eb");
  strokeWeight(6);
  line(0, -44, -swing * 0.75, -24);

  // 後方腿部（反向擺動）
  stroke("#1e293b");
  strokeWeight(6);
  line(0, -24, -swing, 0);

  // 身體上衣
  noStroke();
  fill("#3b82f6");
  rect(-11, -48, 22, 26, 7);

  // 頭部
  stroke("#1e293b");
  strokeWeight(2.5);
  fill("#fde68a");
  ellipse(0, -60, 22, 22);

  // 眼睛與微笑表情
  noStroke();
  fill("#0f172a");
  ellipse(5, -61, 3.5, 4.5);
  stroke("#0f172a");
  strokeWeight(2);
  noFill();
  arc(5, -56, 6, 4, 0, PI * 0.8);

  // 紅帽
  noStroke();
  fill("#ef4444");
  arc(0, -65, 24, 16, PI, TWO_PI);
  rect(-13, -66, 26, 4, 2);

  // 前方腿部（正向擺動）
  stroke("#334155");
  strokeWeight(6);
  line(0, -24, swing, 0);

  // 前方手臂（正向擺動）
  stroke("#60a5fa");
  strokeWeight(6);
  line(0, -44, swing * 0.75, -24);

  pop();
}

// 繪製左上角狀態列
function drawHud() {
  push();
  fill(15, 23, 42, 215);
  noStroke();
  rect(16, 16, 380, 72, 12);

  const modeLabel = shopMode === "bookstore" ? "書店・國文闖關" : "電玩店・闖關";
  fill("#f8fafc");
  textAlign(LEFT, TOP);
  textSize(16);
  text(`【${modeLabel}】得分：${score} 分`, 30, 26);
  textSize(13);
  text(
    allGuardsCleared
      ? "三位關主已全數通過！請往最右邊「出口」走去"
      : `進度：已通過 ${clearedGuards.filter(Boolean).length} / 3 位關主（方向鍵/A/D 移動）`,
    30,
    52
  );
  pop();
}

// 繪製答題回饋訊息
function drawFeedbackBanner(msg) {
  push();
  fill(15, 23, 42, 235);
  stroke("#facc15");
  strokeWeight(2);
  rect(width / 2 - 200, 24, 400, 48, 12);

  fill("#fde047");
  textAlign(CENTER, CENTER);
  textSize(16);
  text(msg, width / 2, 48);
  pop();
}

// 繪製關主題目視窗與選項按鈕
function drawQuestionModal(qObj) {
  push();
  fill(0, 0, 0, 175);
  rect(0, 0, width, height);

  const boxW = min(580, width - 32);
  const boxH = 320;
  const bx = width / 2 - boxW / 2;
  const by = height / 2 - boxH / 2;

  fill("#1e293b");
  stroke(shopMode === "bookstore" ? "#34d399" : "#38bdf8");
  strokeWeight(3);
  rect(bx, by, boxW, boxH, 16);

  fill("#f8fafc");
  noStroke();
  textAlign(LEFT, TOP);
  textSize(17);
  text(qObj.q, bx + 22, by + 20, boxW - 44, 76);

  optionRects = [];
  for (let i = 0; i < 3; i++) {
    const rx = bx + 22;
    const ry = by + 114 + i * 58;
    const rw = boxW - 44;
    const rh = 46;
    optionRects.push({ x: rx, y: ry, w: rw, h: rh, index: i });

    const hovered = mouseX >= rx && mouseX <= rx + rw && mouseY >= ry && mouseY <= ry + rh;
    fill(hovered ? "#2563eb" : "#334155");
    stroke("#94a3b8");
    strokeWeight(1.5);
    rect(rx, ry, rw, rh, 10);

    fill("#ffffff");
    noStroke();
    textSize(15);
    textAlign(LEFT, CENTER);
    text(qObj.options[i] || `選項 ${i + 1}`, rx + 14, ry + rh / 2);
  }
  pop();
}

// 繪製手機觸控左右按鈕
function drawMobileGameControls() {
  if (activeQuestion) return;
  push();
  textAlign(CENTER, CENTER);
  textSize(20);

  fill(touchState.left ? "#3b82f6" : "rgba(30,41,59,0.88)");
  stroke(255, 200);
  strokeWeight(1.5);
  rect(20, height - 86, 66, 66, 14);
  fill(255);
  noStroke();
  text("◀", 53, height - 53);

  fill(touchState.right ? "#3b82f6" : "rgba(30,41,59,0.88)");
  stroke(255, 200);
  strokeWeight(1.5);
  rect(98, height - 86, 66, 66, 14);
  fill(255);
  noStroke();
  text("▶", 131, height - 53);
  pop();
}

// 處理作答判斷
function submitAnswer(choiceIdx) {
  if (!activeQuestion) return;

  if (choiceIdx === activeQuestion.answer) {
    score += 100;
    clearedGuards[currentGuardIndex] = true;
    feedbackMessage = "答對了！獲得 100 分！";
    feedbackTimer = 75;
    playTone(660, 0.14, "triangle");
    setTimeout(() => playTone(880, 0.18, "triangle"), 110);

    activeQuestion = null;
    optionRects = [];

    if (clearedGuards.every(Boolean)) {
      allGuardsCleared = true;
    } else {
      currentGuardIndex = clearedGuards.findIndex((v) => !v);
    }
  } else {
    score = max(0, score - 20);
    feedbackMessage = "答錯了！再試一次（扣 20 分）";
    feedbackTimer = 75;
    playTone(220, 0.22, "sawtooth");
  }
}

// 通知外層 Three.js 小鎮：已完成闖關並走到最右邊出口
function notifyTownCompleted() {
  if (window.parent && window.parent !== window) {
    window.parent.postMessage(
      {
        type: "ARCADE_COMPLETED",
        mode: shopMode,
        score: score
      },
      "*"
    );
  }
}

// 鍵盤作答快捷鍵（1、2、3）
function keyPressed() {
  if (!activeQuestion) return;
  if (key === "1") submitAnswer(0);
  if (key === "2") submitAnswer(1);
  if (key === "3") submitAnswer(2);
}

// 處理滑鼠與觸控點擊（含選項與左右移動按鈕）
function handlePointerDown(px, py) {
  window.focus();

  if (activeQuestion) {
    for (const r of optionRects) {
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
        submitAnswer(r.index);
        return;
      }
    }
    return;
  }

  if (px >= 20 && px <= 86 && py >= height - 86 && py <= height - 20) {
    touchState.left = true;
    return;
  }
  if (px >= 98 && px <= 164 && py >= height - 86 && py <= height - 20) {
    touchState.right = true;
    return;
  }
}

function mousePressed() {
  handlePointerDown(mouseX, mouseY);
}

function mouseReleased() {
  touchState.left = false;
  touchState.right = false;
}

function touchStarted() {
  if (touches && touches.length > 0) {
    handlePointerDown(touches[0].x, touches[0].y);
  }
}

function touchEnded() {
  if (!touches || touches.length === 0) {
    touchState.left = false;
    touchState.right = false;
  }
}