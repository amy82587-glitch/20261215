---
title: 程式設計與實習（一）：小鎮電玩店（三小時實作）　作業筆記

---


# 程式設計與實習（一）：小鎮電玩店（三小時實作）　作業筆記

:::info
🌐 **作品網站（可直接執行）**：https://amy82587-glitch.github.io/20261215/
📦 **程式碼壓縮檔下載**：https://amy82587-glitch.github.io/20261215/%E7%B9%B3%E4%BA%A4/%E5%B0%8F%E9%8E%AE%E9%9B%BB%E7%8E%A9%E5%BA%97_20261215/%E5%B0%8F%E9%8E%AE%E9%9B%BB%E7%8E%A9%E5%BA%97_20261215_%E7%A8%8B%E5%BC%8F%E7%A2%BC.zip
💻 **GitHub 原始碼**：https://github.com/amy82587-glitch/20261215
📝 **HackMD 筆記**：https://hackmd.io/@1111111111120/SJaCm4CeQg
:::

## 詢問AI_1

> 需求卡｜結果：成功｜2026/12/15 09:57:54

:::success
```tex!
【本專案需求書】
1. 用 three.js 做一塊 3D 小鎮街區：有道路、至少 3 棟房子和一些樹，其中一棟是「電玩店」，招牌要看得出是電玩店。
2. 主角可以在小鎮裡走動，走路時手腳會擺動，相機跟在主角後面；主角不能穿過房子，也不能走出小鎮。
3. 主角靠近電玩店門口時，畫面提示可以開門；開門時門要真的轉開，主角再走進去。
4. 進到店裡後，畫面換成 game 資料夾的 p5.js 電動玩具遊戲（角色闖關測驗）。
5. 在遊戲裡答完三位關主的題目、走到遊戲最右邊的「出口」，就回到 three.js 小鎮。
6. 回到小鎮時，主角從電玩店的門跑出來，畫面上顯示闖關完成和得分。
7. 手機上也能玩：要有方向按鈕和開門按鈕。
8. 每段程式都有中文註解，最後放上 GitHub Pages。

【回覆方式】
請提供修改後「完整」的檔案內容（不要只給片段），並註明檔名；最後用繁體中文三行以內說明你改了什麼。
```
:::

## 詢問後_程式碼_1
::::spoiler 按下顯示_程式碼_1
:::info
**game/index.html**
```html=
<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>電玩店闖關測驗</title>
  <link rel="stylesheet" href="./style.css" />
  <script src="./lib/p5.min.js"></script>
</head>
<body>
  <script src="./sketch.js"></script>
</body>
</html>
```
:::
:::info
**game/sketch.js**
```javascript=
// ==================== 全域狀態與資源變數 ====================
let bgImages = [];
let guardImg;
let guardFrames = []; // 存放裁切後的單隻關主影格
let questions = [];
let audioCtx = null;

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

// 預設備用題目（若 questions.csv 載入失敗或題數不足時使用）
const fallbackQuestions = [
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

// ==================== 預載圖片與題目 CSV ====================
function preload() {
  bgImages[0] = loadImage("./assets/images/bg_1.png", () => {}, () => { bgImages[0] = null; });
  bgImages[1] = loadImage("./assets/images/bg_2.png", () => {}, () => { bgImages[1] = null; });
  bgImages[2] = loadImage("./assets/images/bg_3.png", () => {}, () => { bgImages[2] = null; });

  guardImg = loadImage("./assets/images/guard.png", () => {}, () => { guardImg = null; });

  loadStrings(
    "./data/questions.csv",
    (rows) => {
      parseQuestionsCSV(rows);
    },
    () => {
      questions = fallbackQuestions.slice();
    }
  );
}

// 解析 questions.csv（支援：題目,選項A,選項B,選項C,正確答案）
function parseQuestionsCSV(rows) {
  if (!rows || rows.length <= 1) {
    questions = fallbackQuestions.slice();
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

  questions = parsed.length >= 3 ? parsed : fallbackQuestions.slice();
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
    questions = fallbackQuestions.slice();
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
  background(20, 24, 38);

  // 依目前進度切換背景圖
  const bgIdx = constrain(currentGuardIndex, 0, bgImages.length - 1);
  if (bgImages[bgIdx]) {
    image(bgImages[bgIdx], 0, 0, width, height);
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

  fill(255);
  stroke(0, 180);
  strokeWeight(3);
  textAlign(CENTER, CENTER);
  textSize(14);
  text(isCleared ? `關主${indexNum} (已通關)` : `關主${indexNum}`, x, y - 14);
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

// 繪製「單獨的一個人」主角（純向量繪製，走路時手腳與步伐自然擺動，x 為中心、floorY 為腳底線）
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

  stroke("#1e293b");
  strokeWeight(2.5);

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

  // 眼睛與微笑表情（朝右）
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
  rect(16, 16, 360, 72, 12);

  fill("#f8fafc");
  textAlign(LEFT, TOP);
  textSize(16);
  text(`得分：${score} 分`, 30, 26);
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

  const boxW = min(560, width - 32);
  const boxH = 310;
  const bx = width / 2 - boxW / 2;
  const by = height / 2 - boxH / 2;

  fill("#1e293b");
  stroke("#38bdf8");
  strokeWeight(3);
  rect(bx, by, boxW, boxH, 16);

  fill("#f8fafc");
  noStroke();
  textAlign(LEFT, TOP);
  textSize(18);
  text(qObj.q, bx + 22, by + 22, boxW - 44, 68);

  optionRects = [];
  for (let i = 0; i < 3; i++) {
    const rx = bx + 22;
    const ry = by + 106 + i * 58;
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
```
:::
:::info
**index.html**
```html=
<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="icon" href="data:," />
  <title>小鎮電玩店 - 3D 冒險</title>
  <style>
    /* 全螢幕重設與禁止手機誤觸縮放 */
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      user-select: none;
      -webkit-user-select: none;
      touch-action: manipulation;
    }

    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background-color: #1b2432;
      font-family: "Noto Sans TC", "Microsoft JhengHei", sans-serif;
    }

    /* Three.js 畫布容器 */
    #town-container {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
    }

    /* 左上角操作說明與狀態列 */
    #hud-top {
      position: fixed;
      top: 14px;
      left: 14px;
      z-index: 20;
      background: rgba(15, 23, 42, 0.85);
      color: #f8fafc;
      padding: 10px 14px;
      border-radius: 12px;
      border: 1px solid rgba(255, 255, 255, 0.16);
      font-size: 13px;
      line-height: 1.55;
    }

    /* 開門提示氣泡 */
    #door-prompt {
      position: fixed;
      top: 22%;
      left: 50%;
      transform: translateX(-50%);
      z-index: 25;
      display: none;
      background: rgba(250, 204, 21, 0.96);
      color: #1e293b;
      font-weight: 700;
      font-size: 16px;
      padding: 10px 20px;
      border-radius: 999px;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.3);
      pointer-events: none;
    }

    /* 闖關完成與得分橫幅 */
    #result-banner {
      position: fixed;
      top: 18%;
      left: 50%;
      transform: translateX(-50%);
      z-index: 30;
      display: none;
      background: linear-gradient(135deg, #16a34a, #0d9488);
      color: #ffffff;
      padding: 16px 28px;
      border-radius: 16px;
      text-align: center;
      box-shadow: 0 10px 26px rgba(0, 0, 0, 0.35);
      border: 2px solid rgba(255, 255, 255, 0.45);
    }

    #result-banner h2 {
      font-size: 24px;
      margin-bottom: 6px;
    }

    #result-banner p {
      font-size: 18px;
      font-weight: 700;
    }

    /* p5.js 遊戲全螢幕容器（進入電玩店後顯示） */
    #game-overlay {
      position: fixed;
      inset: 0;
      z-index: 50;
      display: none;
      background: #090d16;
    }

    #game-frame {
      width: 100%;
      height: 100%;
      border: none;
    }

    /* 手機與觸控裝置控制面板 */
    #mobile-controls {
      position: fixed;
      inset: 0;
      z-index: 22;
      pointer-events: none;
    }

    .dpad {
      position: fixed;
      bottom: 22px;
      left: 22px;
      width: 156px;
      height: 156px;
      pointer-events: auto;
    }

    .ctrl-btn {
      position: absolute;
      width: 52px;
      height: 52px;
      border-radius: 14px;
      border: 1px solid rgba(255, 255, 255, 0.3);
      background: rgba(30, 41, 59, 0.85);
      color: #ffffff;
      font-size: 20px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .ctrl-btn:active,
    .ctrl-btn.active {
      background: rgba(59, 130, 246, 0.92);
      transform: scale(0.95);
    }

    #btn-up    { top: 0; left: 52px; }
    #btn-down  { bottom: 0; left: 52px; }
    #btn-left  { top: 52px; left: 0; }
    #btn-right { top: 52px; right: 0; }

    #btn-door {
      position: fixed;
      bottom: 36px;
      right: 24px;
      width: 84px;
      height: 84px;
      border-radius: 50%;
      border: 2px solid rgba(250, 204, 21, 0.85);
      background: rgba(234, 179, 8, 0.92);
      color: #0f172a;
      font-size: 17px;
      font-weight: 800;
      pointer-events: auto;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    #btn-door:active,
    #btn-door.active {
      background: #fde047;
      transform: scale(0.95);
    }
  </style>
</head>
<body>
  <div id="town-container"></div>

  <div id="hud-top">
    <div><strong>小鎮電玩店</strong>｜WASD / 方向鍵移動，靠近電玩店按 <strong>E</strong> 或點「開門」</div>
    <div id="score-hud">目前最高得分：尚未挑戰</div>
  </div>

  <div id="door-prompt">按下 E 或點擊「開門」進入電玩店</div>

  <div id="result-banner">
    <h2>🎉 闖關完成！</h2>
    <p id="result-score-text">本次得分：0 分</p>
  </div>

  <div id="mobile-controls">
    <div class="dpad">
      <button id="btn-up" class="ctrl-btn" aria-label="向上">▲</button>
      <button id="btn-down" class="ctrl-btn" aria-label="向下">▼</button>
      <button id="btn-left" class="ctrl-btn" aria-label="向左">◀</button>
      <button id="btn-right" class="ctrl-btn" aria-label="向右">▶</button>
    </div>
    <button id="btn-door" aria-label="開門">開門</button>
  </div>

  <div id="game-overlay">
    <iframe id="game-frame" src="about:blank" title="電玩店闖關遊戲"></iframe>
  </div>

  <script type="module">
    import * as THREE from './lib/three.module.js';

    // ==================== 1. 場景、相機與高效能渲染器初始化 ====================
    const container = document.getElementById('town-container');
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.Fog(0x87ceeb, 42, 100);

    const camera = new THREE.PerspectiveCamera(
      58,
      window.innerWidth / window.innerHeight,
      0.2,
      160
    );

    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.BasicShadowMap;
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.82);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xfffbeb, 0.95);
    dirLight.position.set(20, 32, 16);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 95;
    const d = 34;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);

    // ==================== 2. 小鎮邊界、道路與建築碰撞資料 ====================
    const TOWN_HALF_SIZE = 32;
    const colliders = [];

    function registerCollider(x, z, width, depth) {
      colliders.push({
        minX: x - width / 2,
        maxX: x + width / 2,
        minZ: z - depth / 2,
        maxZ: z + depth / 2
      });
    }

    const groundGeo = new THREE.PlaneGeometry(TOWN_HALF_SIZE * 2 + 12, TOWN_HALF_SIZE * 2 + 12);
    const groundMat = new THREE.MeshLambertMaterial({ color: 0x4ade80 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const roadMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const roadNS = new THREE.Mesh(new THREE.PlaneGeometry(8, TOWN_HALF_SIZE * 2), roadMat);
    roadNS.rotation.x = -Math.PI / 2;
    roadNS.position.y = 0.02;
    roadNS.receiveShadow = true;
    scene.add(roadNS);

    const roadEW = new THREE.Mesh(new THREE.PlaneGeometry(TOWN_HALF_SIZE * 2, 8), roadMat);
    roadEW.rotation.x = -Math.PI / 2;
    roadEW.position.y = 0.025;
    roadEW.receiveShadow = true;
    scene.add(roadEW);

    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const dashGeoNS = new THREE.PlaneGeometry(0.28, 2.4);
    const dashGeoEW = new THREE.PlaneGeometry(2.4, 0.28);

    for (let z = -26; z <= 26; z += 6) {
      const dash = new THREE.Mesh(dashGeoNS, lineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.035, z);
      scene.add(dash);
    }
    for (let x = -26; x <= 26; x += 6) {
      const dash = new THREE.Mesh(dashGeoEW, lineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.035, 0);
      scene.add(dash);
    }

    const winMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd });
    const winGeo = new THREE.BoxGeometry(1.3, 1.3, 0.2);

    function createHouse({ x, z, width, height, depth, wallColor, roofColor }) {
      const group = new THREE.Group();
      group.position.set(x, 0, z);

      const wallMat = new THREE.MeshLambertMaterial({ color: wallColor });
      const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
      body.position.y = height / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);

      const roofMat = new THREE.MeshLambertMaterial({ color: roofColor });
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(width, depth) * 0.78, height * 0.55, 4),
        roofMat
      );
      roof.position.y = height + (height * 0.55) / 2;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      group.add(roof);

      const win1 = new THREE.Mesh(winGeo, winMat);
      win1.position.set(-width * 0.24, height * 0.55, depth / 2 + 0.05);
      const win2 = win1.clone();
      win2.position.x = width * 0.24;
      group.add(win1, win2);

      scene.add(group);
      registerCollider(x, z, width, depth);
      return group;
    }

    createHouse({ x: -13, z: -12, width: 8, height: 5.2, depth: 7, wallColor: 0xfde68a, roofColor: 0xdc2626 });
    createHouse({ x: 13,  z: -12, width: 8.5, height: 5.8, depth: 7.5, wallColor: 0xfbcfe8, roofColor: 0x7c3aed });
    createHouse({ x: -13, z: 13,  width: 8, height: 5.0, depth: 7, wallColor: 0xbfdbfe, roofColor: 0x0284c7 });

    // ==================== 3. 建造「電玩店」與可旋轉店門 ====================
    const ARCADE_POS = { x: 12, z: 11 };
    const ARCADE_W = 10;
    const ARCADE_H = 6.2;
    const ARCADE_D = 8;

    const arcadeGroup = new THREE.Group();
    arcadeGroup.position.set(ARCADE_POS.x, 0, ARCADE_POS.z);

    const doorWidth = 2.4;
    const doorHeight = 3.2;
    const wallThickness = 0.6;
    const sideWallW = (ARCADE_W - doorWidth) / 2;

    const arcadeWallMat = new THREE.MeshLambertMaterial({ color: 0x1e1b4b });
    const trimMat = new THREE.MeshLambertMaterial({ color: 0xf43f5e });

    const frontLeftWall = new THREE.Mesh(
      new THREE.BoxGeometry(sideWallW, ARCADE_H, wallThickness),
      arcadeWallMat
    );
    frontLeftWall.position.set(-(doorWidth / 2 + sideWallW / 2), ARCADE_H / 2, ARCADE_D / 2 - wallThickness / 2);
    frontLeftWall.castShadow = true;
    frontLeftWall.receiveShadow = true;

    const frontRightWall = frontLeftWall.clone();
    frontRightWall.position.x = doorWidth / 2 + sideWallW / 2;

    const frontTopWall = new THREE.Mesh(
      new THREE.BoxGeometry(doorWidth, ARCADE_H - doorHeight, wallThickness),
      arcadeWallMat
    );
    frontTopWall.position.set(0, doorHeight + (ARCADE_H - doorHeight) / 2, ARCADE_D / 2 - wallThickness / 2);
    frontTopWall.castShadow = true;

    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(ARCADE_W, ARCADE_H, wallThickness),
      arcadeWallMat
    );
    backWall.position.set(0, ARCADE_H / 2, -ARCADE_D / 2 + wallThickness / 2);
    backWall.castShadow = true;

    const leftWall = new THREE.Mesh(
      new THREE.BoxGeometry(wallThickness, ARCADE_H, ARCADE_D),
      arcadeWallMat
    );
    leftWall.position.set(-ARCADE_W / 2 + wallThickness / 2, ARCADE_H / 2, 0);
    leftWall.castShadow = true;

    const rightWall = leftWall.clone();
    rightWall.position.x = ARCADE_W / 2 - wallThickness / 2;

    const neonStrip = new THREE.Mesh(
      new THREE.BoxGeometry(ARCADE_W + 0.3, 0.35, 0.35),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    neonStrip.position.set(0, ARCADE_H - 1.35, ARCADE_D / 2 + 0.15);

    const arcadeRoof = new THREE.Mesh(
      new THREE.BoxGeometry(ARCADE_W + 0.8, 0.7, ARCADE_D + 0.8),
      trimMat
    );
    arcadeRoof.position.set(0, ARCADE_H + 0.35, 0);
    arcadeRoof.castShadow = true;

    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 128;
    const sCtx = signCanvas.getContext('2d');
    sCtx.fillStyle = '#090d16';
    sCtx.fillRect(0, 0, 512, 128);
    sCtx.strokeStyle = '#facc15';
    sCtx.lineWidth = 8;
    sCtx.strokeRect(8, 8, 496, 112);
    sCtx.fillStyle = '#fde047';
    sCtx.font = 'bold 54px "Microsoft JhengHei", sans-serif';
    sCtx.textAlign = 'center';
    sCtx.textBaseline = 'middle';
    sCtx.fillText('電玩店 ARCADE', 256, 66);

    const signTexture = new THREE.CanvasTexture(signCanvas);
    const signMesh = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 1.5, 0.3),
      new THREE.MeshBasicMaterial({ map: signTexture })
    );
    signMesh.position.set(0, ARCADE_H + 1.35, ARCADE_D / 2 - 0.3);

    const doorPivot = new THREE.Group();
    doorPivot.position.set(-doorWidth / 2, 0, ARCADE_D / 2 - wallThickness / 2);

    const doorPanel = new THREE.Mesh(
      new THREE.BoxGeometry(doorWidth, doorHeight, 0.18),
      new THREE.MeshLambertMaterial({ color: 0xf59e0b })
    );
    doorPanel.position.set(doorWidth / 2, doorHeight / 2, 0);
    doorPanel.castShadow = true;
    doorPivot.add(doorPanel);

    const handle = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    handle.position.set(doorWidth - 0.3, doorHeight * 0.48, 0.14);
    doorPivot.add(handle);

    arcadeGroup.add(
      frontLeftWall,
      frontRightWall,
      frontTopWall,
      backWall,
      leftWall,
      rightWall,
      neonStrip,
      arcadeRoof,
      signMesh,
      doorPivot
    );
    scene.add(arcadeGroup);

    registerCollider(ARCADE_POS.x - (doorWidth / 2 + sideWallW / 2), ARCADE_POS.z + ARCADE_D / 2 - wallThickness / 2, sideWallW, wallThickness);
    registerCollider(ARCADE_POS.x + (doorWidth / 2 + sideWallW / 2), ARCADE_POS.z + ARCADE_D / 2 - wallThickness / 2, sideWallW, wallThickness);
    registerCollider(ARCADE_POS.x, ARCADE_POS.z - ARCADE_D / 2 + wallThickness / 2, ARCADE_W, wallThickness);
    registerCollider(ARCADE_POS.x - ARCADE_W / 2 + wallThickness / 2, ARCADE_POS.z, wallThickness, ARCADE_D);
    registerCollider(ARCADE_POS.x + ARCADE_W / 2 - wallThickness / 2, ARCADE_POS.z, wallThickness, ARCADE_D);

    // ==================== 4. 建造小鎮樹木 ====================
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
    const foliageMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
    const trunkGeo = new THREE.CylinderGeometry(0.32, 0.45, 2.2, 6);
    const crown1Geo = new THREE.ConeGeometry(1.9, 3.2, 6);
    const crown2Geo = new THREE.ConeGeometry(1.45, 2.5, 6);

    function createTree(x, z, scale = 1) {
      const tree = new THREE.Group();
      tree.position.set(x, 0, z);
      tree.scale.setScalar(scale);

      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 1.1;

      const crown1 = new THREE.Mesh(crown1Geo, foliageMat);
      crown1.position.y = 3.3;

      const crown2 = new THREE.Mesh(crown2Geo, foliageMat);
      crown2.position.y = 4.8;

      tree.add(trunk, crown1, crown2);
      scene.add(tree);
      registerCollider(x, z, 1.1 * scale, 1.1 * scale);
    }

    const treeCoords = [
      [-6, -6, 1.0], [-22, -6, 1.15], [-24, 6, 0.95], [-6, 7, 1.1],
      [6, -7, 1.05], [22, -6, 1.2], [23, 5, 1.0], [5, 17, 1.1],
      [-20, -22, 1.2], [20, -22, 1.0], [-21, 22, 1.15], [0, -22, 1.05]
    ];
    treeCoords.forEach(([x, z, s]) => createTree(x, z, s));

    // ==================== 5. 建立主角（含可擺動的手臂與雙腿） ====================
    const hero = new THREE.Group();
    hero.position.set(0, 0, 14);

    const shirtMat = new THREE.MeshLambertMaterial({ color: 0x3b82f6 });
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xfdba74 });
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const hairMat = new THREE.MeshLambertMaterial({ color: 0x292524 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.1, 0.45), shirtMat);
    torso.position.y = 1.55;
    torso.castShadow = true;
    hero.add(torso);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.68), skinMat);
    head.position.y = 2.48;
    head.castShadow = true;
    hero.add(head);

    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.25, 0.72), hairMat);
    hair.position.y = 2.78;
    hero.add(hair);

    const armGeo = new THREE.BoxGeometry(0.26, 0.95, 0.28);
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.56, 2.02, 0);
    const leftArmMesh = new THREE.Mesh(armGeo, shirtMat);
    leftArmMesh.position.y = -0.4;
    leftArmPivot.add(leftArmMesh);
    hero.add(leftArmPivot);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.56, 2.02, 0);
    const rightArmMesh = new THREE.Mesh(armGeo, shirtMat);
    rightArmMesh.position.y = -0.4;
    rightArmPivot.add(rightArmMesh);
    hero.add(rightArmPivot);

    const legGeo = new THREE.BoxGeometry(0.32, 1.0, 0.34);
    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(-0.22, 1.0, 0);
    const leftLegMesh = new THREE.Mesh(legGeo, pantsMat);
    leftLegMesh.position.y = -0.5;
    leftLegPivot.add(leftLegMesh);
    hero.add(leftLegPivot);

    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(0.22, 1.0, 0);
    const rightLegMesh = new THREE.Mesh(legGeo, pantsMat);
    rightLegMesh.position.y = -0.5;
    rightLegPivot.add(rightLegMesh);
    hero.add(rightLegPivot);

    scene.add(hero);

    // ==================== 6. 控制狀態、門動畫與進出店流程 ====================
    const keys = {};
    const touchInput = { up: false, down: false, left: false, right: false };

    let doorOpenProgress = 0;
    let isDoorOpening = false;
    let isEnteringArcade = false;
    let isExitingArcade = false;
    let exitRunTimer = 0;
    let walkCycle = 0;

    const doorPromptEl = document.getElementById('door-prompt');
    const gameOverlayEl = document.getElementById('game-overlay');
    const gameFrameEl = document.getElementById('game-frame');
    const resultBannerEl = document.getElementById('result-banner');
    const resultScoreTextEl = document.getElementById('result-score-text');
    const scoreHudEl = document.getElementById('score-hud');

    function getDoorWorldPos() {
      return new THREE.Vector3(
        ARCADE_POS.x,
        0,
        ARCADE_POS.z + ARCADE_D / 2 + 0.6
      );
    }

    function isNearDoor() {
      const doorPos = getDoorWorldPos();
      const dx = hero.position.x - doorPos.x;
      const dz = hero.position.z - doorPos.z;
      return Math.hypot(dx, dz) < 3.4;
    }

    function triggerOpenDoor() {
      if (isEnteringArcade || isExitingArcade || gameOverlayEl.style.display === 'block') return;
      if (!isNearDoor()) return;
      isDoorOpening = true;
      doorPromptEl.style.display = 'none';
    }

    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      keys[k] = true;
      if (k === 'e' || e.key === ' ') {
        triggerOpenDoor();
      }
    });

    window.addEventListener('keyup', (e) => {
      keys[e.key.toLowerCase()] = false;
    });

    function bindHoldButton(btnId, dirKey) {
      const btn = document.getElementById(btnId);
      const setState = (active) => {
        touchInput[dirKey] = active;
        btn.classList.toggle('active', active);
      };
      btn.addEventListener('pointerdown', (e) => { e.preventDefault(); setState(true); });
      btn.addEventListener('pointerup', () => setState(false));
      btn.addEventListener('pointerleave', () => setState(false));
      btn.addEventListener('pointercancel', () => setState(false));
    }

    bindHoldButton('btn-up', 'up');
    bindHoldButton('btn-down', 'down');
    bindHoldButton('btn-left', 'left');
    bindHoldButton('btn-right', 'right');

    const doorBtn = document.getElementById('btn-door');
    doorBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      doorBtn.classList.add('active');
      triggerOpenDoor();
    });
    doorBtn.addEventListener('pointerup', () => doorBtn.classList.remove('active'));
    doorBtn.addEventListener('pointerleave', () => doorBtn.classList.remove('active'));

    function canMoveTo(nextX, nextZ) {
      const radius = 0.55;
      if (
        nextX < -TOWN_HALF_SIZE + radius ||
        nextX > TOWN_HALF_SIZE - radius ||
        nextZ < -TOWN_HALF_SIZE + radius ||
        nextZ > TOWN_HALF_SIZE - radius
      ) {
        return false;
      }

      for (const box of colliders) {
        if (
          nextX + radius > box.minX &&
          nextX - radius < box.maxX &&
          nextZ + radius > box.minZ &&
          nextZ - radius < box.maxZ
        ) {
          return false;
        }
      }
      return true;
    }

    function enterArcadeGame() {
      isEnteringArcade = false;
      gameOverlayEl.style.display = 'block';
      gameFrameEl.onload = () => {
        try {
          gameFrameEl.contentWindow.focus();
        } catch (err) {}
      };
      gameFrameEl.src = `./game/index.html?t=${Date.now()}`;
    }

    window.addEventListener('message', (event) => {
      const data = event.data;
      if (!data || data.type !== 'ARCADE_COMPLETED') return;

      const finalScore = typeof data.score === 'number' ? data.score : 0;

      gameOverlayEl.style.display = 'none';
      gameFrameEl.src = 'about:blank';
      window.focus();

      hero.position.set(ARCADE_POS.x, 0, ARCADE_POS.z + ARCADE_D / 2 - 0.5);
      hero.rotation.y = 0;
      doorOpenProgress = 1;
      doorPivot.rotation.y = -Math.PI * 0.58;
      isExitingArcade = true;
      exitRunTimer = 0;

      scoreHudEl.textContent = `最近闖關得分：${finalScore} 分`;
      resultScoreTextEl.textContent = `本次得分：${finalScore} 分`;
      resultBannerEl.style.display = 'block';

      clearTimeout(window.__resultBannerTimer);
      window.__resultBannerTimer = setTimeout(() => {
        resultBannerEl.style.display = 'none';
      }, 6000);
    });

    function updateLimbSwing(isMoving, dt, speedMultiplier = 1) {
      if (isMoving) {
        walkCycle += dt * 11 * speedMultiplier;
        const swing = Math.sin(walkCycle) * 0.75;
        leftArmPivot.rotation.x = swing;
        rightArmPivot.rotation.x = -swing;
        leftLegPivot.rotation.x = -swing;
        rightLegPivot.rotation.x = swing;
      } else {
        walkCycle = 0;
        leftArmPivot.rotation.x *= 0.8;
        rightArmPivot.rotation.x *= 0.8;
        leftLegPivot.rotation.x *= 0.8;
        rightLegPivot.rotation.x *= 0.8;
      }
    }

    // ==================== 7. 主迴圈 ====================
    const clock = new THREE.Clock();
    const desiredCamPos = new THREE.Vector3();

    function animate() {
      requestAnimationFrame(animate);

      if (gameOverlayEl.style.display === 'block') {
        clock.getDelta();
        return;
      }

      const dt = Math.min(clock.getDelta(), 0.05);

      if (isDoorOpening || isEnteringArcade || isExitingArcade) {
        doorOpenProgress = Math.min(1, doorOpenProgress + dt * 3.5);
      } else if (!isNearDoor()) {
        doorOpenProgress = Math.max(0, doorOpenProgress - dt * 2.5);
      }
      doorPivot.rotation.y = -doorOpenProgress * (Math.PI * 0.58);

      let moving = false;

      if (isExitingArcade) {
        exitRunTimer += dt;
        const runSpeed = 8.5;
        hero.position.z += runSpeed * dt;
        hero.rotation.y = 0;
        moving = true;
        updateLimbSwing(true, dt, 1.45);
        doorPromptEl.style.display = 'none';

        if (exitRunTimer >= 0.55) {
          isExitingArcade = false;
        }
      } else if (isDoorOpening || isEnteringArcade) {
        doorPromptEl.style.display = 'none';
        if (doorOpenProgress >= 0.75) {
          isDoorOpening = false;
          isEnteringArcade = true;
        }
        if (isEnteringArcade) {
          const targetZ = ARCADE_POS.z + ARCADE_D / 2 - 1.2;
          const dx = ARCADE_POS.x - hero.position.x;
          const dz = targetZ - hero.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.15) {
            hero.position.x += (dx / dist) * 5 * dt;
            hero.position.z += (dz / dist) * 5 * dt;
            hero.rotation.y = Math.atan2(dx, dz);
            moving = true;
          } else {
            enterArcadeGame();
          }
        }
        updateLimbSwing(moving, dt, 1);
      } else {
        let moveX = 0;
        let moveZ = 0;

        if (keys['w'] || keys['arrowup'] || touchInput.up) moveZ -= 1;
        if (keys['s'] || keys['arrowdown'] || touchInput.down) moveZ += 1;
        if (keys['a'] || keys['arrowleft'] || touchInput.left) moveX -= 1;
        if (keys['d'] || keys['arrowright'] || touchInput.right) moveX += 1;

        if (moveX !== 0 || moveZ !== 0) {
          const len = Math.hypot(moveX, moveZ);
          moveX /= len;
          moveZ /= len;

          const speed = 7.2;
          const nextX = hero.position.x + moveX * speed * dt;
          const nextZ = hero.position.z + moveZ * speed * dt;

          if (canMoveTo(nextX, hero.position.z)) {
            hero.position.x = nextX;
            moving = true;
          }
          if (canMoveTo(hero.position.x, nextZ)) {
            hero.position.z = nextZ;
            moving = true;
          }

          hero.rotation.y = Math.atan2(moveX, moveZ);
        }

        updateLimbSwing(moving, dt, 1);
        doorPromptEl.style.display = isNearDoor() ? 'block' : 'none';
      }

      desiredCamPos.set(hero.position.x, hero.position.y + 6.5, hero.position.z + 9.5);
      camera.position.lerp(desiredCamPos, 1 - Math.exp(-8 * dt));
      camera.lookAt(hero.position.x, hero.position.y + 1.6, hero.position.z - 1.5);

      renderer.render(scene, camera);
    }

    animate();

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  </script>
</body>
</html>
```
:::
::::

![貼圖_1]()

---


## 作業檢核清單

> 完成 2 / 8 項（打包時間：2026/12/15 11:28:22）

- [x] 有詢問 AI 的筆記紀錄（1 段）
- [x] 驗收條件全部通過（5 / 5）
- [ ] 筆記有網頁截圖（0 張）
- [ ] 反思三題都寫了（0 / 3）
- [ ] GitHub Pages 網址打得開，電腦和手機都能玩　*自行勾選*
- [ ] 程式每一段都有中文註解　*自行勾選*
- [ ] 筆記裡有每一次詢問 AI 的提示和截圖　*自行勾選*
- [ ] 繳交資料夾已上傳到學校作業區　*自行勾選*
