let rows = 6;
let cols = 12;

let board = [];

let currentPlayer = "A";
let moveCount = 0;
let playersPlayed = new Set();
let gameOver = false;

let turnTime = 10;
let totalTime = 120;
let isPaused = false;

let turnTimerInterval = null;
let gameTimerInterval = null;

// Persistent explosion points
let explosionBonus = { A: 0, B: 0 };

function initBoard() {
  board = [];
  for (let i = 0; i < rows; i++) {
    let row = [];
    for (let j = 0; j < cols; j++) {
      row.push({ count: 0, player: null });
    }
    board.push(row);
  }
}

/* 🔊 SOUND FIX */
function playSound(id) {
  let sound = document.getElementById(id);
  if (!sound) return;
  sound.currentTime = 0;
  sound.play().catch(() => {});
}

function getCapacity(r, c) {
  let cap = 0;
  if (r > 0) cap++;
  if (r < rows - 1) cap++;
  if (c > 0) cap++;
  if (c < cols - 1) cap++;
  return cap;
}

function getNeighbors(r, c) {
  let n = [];
  if (r > 0) n.push({ r: r - 1, c });
  if (r < rows - 1) n.push({ r: r + 1, c });
  if (c > 0) n.push({ r, c: c - 1 });
  if (c < cols - 1) n.push({ r, c: c + 1 });
  return n;
}

function makeMove(r, c) {
  if (gameOver || isPaused) return false;

  let cell = board[r][c];

  // Logic: Can't click opponent cell. 
  // After your first move, you can only click your own cells.
  if (cell.player !== null && cell.player !== currentPlayer) {
    return false;
  }
  if (cell.player === null && playersPlayed.has(currentPlayer)) {
    return false;
  }

  playSound("placeSound");

  if (moveCount < 2 && cell.player === null) {
    cell.count = getCapacity(r, c) - 1;
  } else {
    cell.count++;
  }

  cell.player = currentPlayer;
  playersPlayed.add(currentPlayer);

  processExplosions();

  // Switch Player
  currentPlayer = currentPlayer === "A" ? "B" : "A";
  moveCount++;

  turnTime = 10;
  updateTurnUI();

  // Winner check after board settles
  if (playersPlayed.size >= 2) {
    let winner = checkWinner();
    if (winner) {
      gameOver = true;
      showWinner(winner);
    }
  }

  return true;
}

function processExplosions() {
  let queue = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (board[r][c].count >= getCapacity(r, c)) {
        queue.push({ r, c });
      }
    }
  }

  while (queue.length) {
    let { r, c } = queue.shift();
    let cell = board[r][c];

    if (cell.count < getCapacity(r, c)) continue;

    playSound("explodeSound");

    let player = cell.player;
    let neighbors = getNeighbors(r, c);

    cell.count = 0;
    cell.player = null;

    neighbors.forEach(n => {
      let nb = board[n.r][n.c];

      // --- NEW SCORING LOGIC ---
      // Bonus point for exploding an opponent's cell
      if (nb.player !== null && nb.player !== player) {
        explosionBonus[player]++;
      }

      nb.count++;
      nb.player = player;

      if (nb.count >= getCapacity(n.r, n.c)) {
        queue.push({ r: n.r, c: n.c });
      }
    });
  }
}

function updateScoreUI() {
  let currentOrbs = { A: 0, B: 0 };

  // Calculate current board ownership
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (board[r][c].player === "A") currentOrbs.A += board[r][c].count;
      if (board[r][c].player === "B") currentOrbs.B += board[r][c].count;
    }
  }

  // Display: Explosion points + Current Orbs
  document.getElementById("scoreA").innerText = explosionBonus.A + currentOrbs.A;
  document.getElementById("scoreB").innerText = explosionBonus.B + currentOrbs.B;
}

function checkWinner() {
  let first = null;
  for (let row of board) {
    for (let cell of row) {
      if (cell.player !== null) {
        if (!first) first = cell.player;
        else if (cell.player !== first) return null;
      }
    }
  }
  return first;
}

function showWinner(player) {
  let banner = document.getElementById("winnerBanner");
  let text = document.getElementById("winnerText");
  text.innerText = player + " Wins!";
  banner.style.display = "flex";
  banner.classList.remove("hidden");
}

function updateTurnUI() {
  document.getElementById("turnIndicator").innerText = "Player " + currentPlayer + "'s Turn";
  document.getElementById("turnIndicator").style.color = (currentPlayer === "A") ? "red" : "blue";
}

function startTurnTimer() {
  clearInterval(turnTimerInterval);
  turnTimerInterval = setInterval(() => {
    if (isPaused || gameOver) return;

    turnTime--;
    document.getElementById("turnTimer").innerText = turnTime;

    if (turnTime <= 0) {
      currentPlayer = currentPlayer === "A" ? "B" : "A";
      turnTime = 10;
      updateTurnUI();
      render(); 
    }
  }, 1000);
}

function startGameTimer() {
  clearInterval(gameTimerInterval);
  gameTimerInterval = setInterval(() => {
    if (isPaused || gameOver) return;

    totalTime--;
    document.getElementById("gameTimer").innerText = totalTime;

    if (totalTime <= 0) {
      gameOver = true;
      clearInterval(gameTimerInterval);
      let winner = checkWinner();
      showWinner(winner || "No one");
    }
  }, 1000);
}

function pauseGame() {
  isPaused = true;
  document.getElementById("pauseBtn").classList.add("hidden");
  document.getElementById("resumeBtn").classList.remove("hidden");
}

function resumeGame() {
  isPaused = false;
  document.getElementById("pauseBtn").classList.remove("hidden");
  document.getElementById("resumeBtn").classList.add("hidden");
}

function restartGame() {
  initBoard();
  currentPlayer = "A";
  moveCount = 0;
  playersPlayed.clear();
  gameOver = false;
  explosionBonus = { A: 0, B: 0 };
  turnTime = 10;
  totalTime = 120;
  isPaused = false;

  document.getElementById("turnTimer").innerText = turnTime;
  document.getElementById("gameTimer").innerText = totalTime;
  document.getElementById("winnerBanner").style.display = "none";
  document.getElementById("pauseBtn").classList.remove("hidden");
  document.getElementById("resumeBtn").classList.add("hidden");

  updateTurnUI();
  render();
  startTurnTimer();
  startGameTimer();
}

function positionOrb(orb, i, total) {
  const layouts = {
    1: [[50, 50]],
    2: [[30, 50], [70, 50]],
    3: [[50, 30], [30, 70], [70, 70]],
    4: [[30, 30], [70, 30], [30, 70], [70, 70]]
  };
  let pos = layouts[total][i] || [50, 50];
  orb.style.left = pos[0] + "%";
  orb.style.top = pos[1] + "%";
  orb.style.transform = "translate(-50%, -50%)";
}

function render() {
  let boardDiv = document.getElementById("board");
  boardDiv.innerHTML = "";

  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      let cellDiv = document.createElement("div");
      cellDiv.classList.add("cell");
      let cell = board[i][j];

      if (cell.count > 0) {
        let total = Math.min(cell.count, 4);
        for (let k = 0; k < total; k++) {
          let orb = document.createElement("div");
          orb.classList.add("orb");
          orb.style.background = cell.player === "A" ? "red" : "blue";
          orb.style.color = orb.style.background; // For box-shadow currentColor
          positionOrb(orb, k, total);
          cellDiv.appendChild(orb);
        }
      }

      cellDiv.onclick = () => {
        if (makeMove(i, j)) render();
      };
      boardDiv.appendChild(cellDiv);
    }
  }
  updateScoreUI();
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("restartBtnTop").onclick = restartGame;
  document.getElementById("restartBtnBanner").onclick = restartGame;
  document.getElementById("pauseBtn").onclick = pauseGame;
  document.getElementById("resumeBtn").onclick = resumeGame;

  restartGame(); // Use restart to initialize everything cleanly
});