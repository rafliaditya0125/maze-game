// Get canvas and context
const canvas = document.getElementById('mazeCanvas');
const ctx = canvas.getContext('2d');
// UI elements
const levelDisplay = document.getElementById('level-display');
const livesDisplay = document.getElementById('lives-display');
const timerDisplay = document.getElementById('timer-display');
const startButton = document.getElementById('startButton');
const resetButton = document.getElementById('resetButton');
const messageBox = document.getElementById('message-box');
// Game variables
let maze = [];
let player = { x: 0, y: 0 };
let end = { x: 0, y: 0 };
let cellSize = 20; // Size of each cell in pixels
let mazeWidth = 20; // Number of cells wide
let mazeHeight = 20; // Number of cells high
let currentLevel = 1;
let maxLevels = 5; // Define maximum levels
let lives = 3;
let timeRemaining = 0;
let timerInterval;
let gameStarted = false;
let gameOver = false;
// Time limits for each level (in seconds)
const levelTimeLimits = [
    null, // Level 0 (unused)
    60, // Level 1: 60 seconds
    50, // Level 2: 50 seconds
    40, // Level 3: 40 seconds
    30, // Level 4: 30 seconds
    30 // Level 5: 25 seconds
];
// Player and wall colors
const playerColor = '#f6e05e'; // Yellow
const wallColor = '#2d3748'; // Dark blue-gray
const pathColor = '#4a5568'; // Medium dark background for path
const endColor = '#e53e3e'; // Red

// --- Maze Generation Algorithm (Recursive Backtracking) ---
function generateMaze(width, height) {
    // Initialize grid with all walls
    const grid = Array(height).fill(0).map(() => Array(width).fill(1));
    // Stack for backtracking
    const stack = [];
    // Start at a random cell (must be odd coordinates for path carving)
    let startX = 1; // Always start at (1,1) for consistency
    let startY = 1; // Always start at (1,1) for consistency
    grid[startY][startX] = 0; // Mark as path
    stack.push({ x: startX, y: startY });
    while (stack.length > 0) {
        const current = stack[stack.length - 1]; // Peek at the top of the stack
        // Get unvisited neighbors (2 steps away for path carving)
        const neighbors = [];
        // Check North
        if (current.y - 2 >= 0 && grid[current.y - 2][current.x] === 1) {
            neighbors.push({ x: current.x, y: current.y - 2, wallX: current.x,wallY: current.y - 1 });
        }
        // Check South
        if (current.y + 2 < height && grid[current.y + 2][current.x] === 1) {
            neighbors.push({ x: current.x, y: current.y + 2, wallX: current.x,wallY: current.y + 1 });
        }
        // Check West
        if (current.x - 2 >= 0 && grid[current.y][current.x - 2] === 1) {
            neighbors.push({ x: current.x - 2, y: current.y, wallX: current.x - 1, wallY: current.y });
        }
        // Check East
        if (current.x + 2 < width && grid[current.y][current.x + 2] === 1) {
            neighbors.push({ x: current.x + 2, y: current.y, wallX: current.x + 1, wallY: current.y });
        }
        if (neighbors.length > 0) {
            // Choose a random neighbor
            const next = neighbors[Math.floor(Math.random() * neighbors.length)];
            // Carve path to the neighbor (remove wall between current and next)
            grid[next.wallY][next.wallX] = 0;
            grid[next.y][next.x] = 0;
            // Push neighbor to stack
            stack.push({ x: next.x, y: next.y });
        } else {
            // No unvisited neighbors, backtrack
            stack.pop();
        }
    }
    // Ensure start and end points are always accessible and at opposite corners for challenge
    // Start is always (1,1)
    player.x = 1;
    player.y = 1;
    grid[player.y][player.x] = 0; // Ensure start is a path
    // End is always (width-2, height-2)
    end.x = width - 2;
    end.y = height - 2;
    grid[end.y][end.x] = 0; // Ensure end is a path
    return grid;
}

// --- Drawing Functions ---
function drawMaze() {
    ctx.clearRect(0, 0, canvas.width, canvas.height); // Clear canvas
    for (let y = 0; y < mazeHeight; y++) {
        for (let x = 0; x < mazeWidth; x++) {
            ctx.fillStyle = maze[y][x] === 1 ? wallColor : pathColor;
            ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
        }
    }
    // Draw the end point
    ctx.fillStyle = endColor;
    ctx.fillRect(end.x * cellSize, end.y * cellSize, cellSize, cellSize);
}

function drawPlayer() {
    ctx.fillStyle = playerColor;
    ctx.beginPath();
    ctx.arc(player.x * cellSize + cellSize / 2, player.y * cellSize + cellSize /
    2, cellSize / 3, 0, Math.PI * 2);
    ctx.fill();
}

function updateUI() {
    levelDisplay.textContent = `Level: ${currentLevel}`;
    livesDisplay.textContent = `Lives: ${lives}`;
    const minutes = Math.floor(timeRemaining / 60);
    const seconds = timeRemaining % 60;
    timerDisplay.textContent = `Time: ${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
}

function showMessage(msg, isError = false) {
    messageBox.textContent = msg;
    messageBox.classList.add('show');
    if (isError) {
        messageBox.style.backgroundColor = '#e53e3e'; // Red for errors
    } else {
        messageBox.style.backgroundColor = '#2b6cb0'; // Blue for info/success
    }
}

function hideMessage() {
    messageBox.classList.remove('show');
}

// --- Game Logic ---
function initGame(isReset = false) {
    hideMessage();
    gameOver = false;
    gameStarted = true;
    startButton.style.display = 'none';
    resetButton.style.display = 'block';
    if (!isReset) {
        currentLevel = 1;
        lives = 3;
    }
    // Adjust maze size based on level
    mazeWidth = 10 + currentLevel * 2; // e.g., Level 1: 12x12, Level 5: 20x20
    mazeHeight = 10 + currentLevel * 2;
    // Ensure dimensions are odd for maze generation algorithm
    if (mazeWidth % 2 === 0) mazeWidth++;
    if (mazeHeight % 2 === 0) mazeHeight++;
    canvas.width = mazeWidth * cellSize;
    canvas.height = mazeHeight * cellSize;
    maze = generateMaze(mazeWidth, mazeHeight);
    player.x = 1; // Start at (1,1)
    player.y = 1;
    end.x = mazeWidth - 2; // End at (width-2, height-2)
    end.y = mazeHeight - 2;
    startTimer();
    drawGame();
    updateUI();
}

function drawGame() {
    drawMaze();
    drawPlayer();
}

function startTimer() {
    clearInterval(timerInterval); // Clear any existing timer
    timeRemaining = levelTimeLimits[currentLevel];
    updateUI(); // Update immediately to show initial time
    timerInterval = setInterval(() => {
    timeRemaining--;
    updateUI();
    if (timeRemaining <= 0) {
        clearInterval(timerInterval);
        loseLife();
    }
    }, 1000);
}

function movePlayer(dx, dy) {
    if (gameOver || !gameStarted) return;
    const newX = player.x + dx;
    const newY = player.y + dy;
    // Check boundaries
    if (newX < 0 || newX >= mazeWidth || newY < 0 || newY >= mazeHeight) {
        return; // Out of bounds
    }
    // Check for wall collision
    if (maze[newY][newX] === 1) {
        // Player hit a wall, no movement
        return;
    }
    // Valid move
    player.x = newX;
    player.y = newY;
    drawGame(); // Redraw after move
    // Check if player reached the end
    if (player.x === end.x && player.y === end.y) {
        nextLevel();
    }
}

function nextLevel() {
    clearInterval(timerInterval); // Stop current level timer
    currentLevel++;
    if (currentLevel > maxLevels) {
        gameWin();
    } else {
        showMessage(`Level ${currentLevel} Unlocked!`, false);
        setTimeout(() => {
            initGame(true); // Re-initialize game for the next level, keeping lives
        }, 1500); // Short delay to show message
    }
}

function loseLife() {
    lives--;
    updateUI();
    if (lives <= 0) {
        gameOver = true;
        showMessage("Game Over! You ran out of lives.", true);
        clearInterval(timerInterval);
        startButton.style.display = 'block'; // Show start button to restart
        resetButton.style.display = 'none'; // Hide reset button
        gameStarted = false;
    } else {
        showMessage("Time's up! You lost a life. Retrying level...", true);
        setTimeout(() => {
        initGame(true); // Re-initialize current level
        }, 1500); // Short delay to show message
    }
}

function gameWin(){
    gameOver = true;
    showMessage("Congratulations! You completed all levels",false);
    clearInterval(timerInterval);
    startButton.style.display = 'block';
    resetButton.style.display = 'none';
    gameStarted = false;
}

startButton.addEventListener('click', () => initGame(false));
resetButton.addEventListener('click', () => initGame(false));

// Keyboard controls
document.addEventListener('keydown', (e) => {
    if (gameOver || !gameStarted) return;
    switch (e.key) {
        case 'ArrowUp':
            movePlayer(0, -1);
            break;
        case 'ArrowDown':
            movePlayer(0, 1);
            break;
        case 'ArrowLeft':
            movePlayer(-1, 0);
            break;
        case 'ArrowRight':
            movePlayer(1, 0);
            break;
    }
});

// Touch controls (simple swipe detection)
let touchStartX = 0;
let touchStartY = 0;
canvas.addEventListener('touchstart', (e) => {
if (gameOver || !gameStarted) return;
e.preventDefault(); // Prevent scrolling
touchStartX = e.touches[0].clientX;
touchStartY = e.touches[0].clientY;
}, { passive: false });
canvas.addEventListener('touchend', (e) => {
    if (gameOver || !gameStarted) return;
    e.preventDefault(); // Prevent scrolling
    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    const dx = touchEndX - touchStartX;
    const dy = touchEndY - touchStartY;
    if (Math.abs(dx) > Math.abs(dy)) { // Horizontal swipe
        if (dx > 0) {
            movePlayer(1, 0); // Right
        } else {
            movePlayer(-1, 0); // Left
        }
    } else { // Vertical swipe
        if (dy > 0) {
            movePlayer(0, 1); // Down
        } else {
            movePlayer(0, -1); // Up
        }
    }
}, { passive: false });

// Initial setup on window load
window.onload = function() {
    // Set initial canvas size (will be updated by initGame)
    canvas.width = mazeWidth * cellSize;
    canvas.height = mazeHeight * cellSize;
    updateUI(); // Display initial lives and level
    showMessage("Press 'Start Game' to begin!", false);
};