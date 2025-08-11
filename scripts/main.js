$(function () {
  const board = $(".game-board");
  const paddle = $(".paddle");
  const ball = $(".ball");
  const startText = $(".start-text");
  const scoreDisplay = $(".score");
  const livesDisplay = $(".lives");

  let bricks = [];
  let gameRunning = false;
  let score = 0;
  let lives = 3;

  // Velocidad base inicial
  let baseSpeed = 1;
  let ballSpeedX = baseSpeed;
  let ballSpeedY = -baseSpeed;

  let ballX, ballY;
  let paddleX;
  const paddleSpeed = 8;
  const boardWidth = board.width();
  const boardHeight = board.height();

  let movingLeft = false;
  let movingRight = false;

  let waitingForEnter = true;
  let level = 1;

  // Para el boost de velocidad (barra espacio)
  let speedBoost = false;

  function updateScore() {
    scoreDisplay.text(`Score: ${score}`);
  }

  function updateLives() {
    livesDisplay.text(`Lives: ${lives}`);
  }

  function resetBall() {
    ballX = boardWidth / 2 - ball.width() / 2;
    ballY = boardHeight - paddle.height() - 50;
    ball.css({ left: ballX, top: ballY });
  }

  function resetPaddle() {
    paddleX = boardWidth / 2 - paddle.width() / 2;
    paddle.css("left", paddleX);
  }

  function spawnBricks(rows = 3, cols = 8) {
    bricks.forEach((b) => b.remove());
    bricks = [];

    const margin = 5;
    const totalMarginX = margin * (cols - 1);
    const brickWidth = (board.width() - 40 - totalMarginX) / cols;
    const brickHeight = brickWidth * 0.33;
    const offsetX = 20;
    const offsetY = 20;

    const classes = ["first", "second", "third"];
    //const classes = ["first", "second", "third", "fourth", "fiveth"];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const brick = $('<div class="brick"></div>');
        brick.css({
          width: `${brickWidth}px`,
          height: `${brickHeight}px`,
          position: "absolute",
          top: offsetY + r * (brickHeight + margin),
          left: offsetX + c * (brickWidth + margin),
        });
        const classIndex = (r * cols + c) % classes.length;
        brick.addClass(classes[classIndex]);
        board.append(brick);
        bricks.push(brick);
      }
    }
  }

  function moveBall() {
    let currentSpeedX = ballSpeedX;
    let currentSpeedY = ballSpeedY;

    if (speedBoost) {
      currentSpeedX *= 2;
      currentSpeedY *= 2;
    }

    ballX += currentSpeedX;
    ballY += currentSpeedY;

    if (ballX <= 0 || ballX >= boardWidth - ball.width()) {
      ballSpeedX *= -1;
    }
    if (ballY <= 0) {
      ballSpeedY *= -1;
    }

    // Rebote con la pala con precisión y efecto en ángulo
    const paddleTop = parseInt(paddle.css("top"));
    const paddleBottom = paddleTop + paddle.height();
    const paddleLeft = paddleX;
    const paddleRight = paddleX + paddle.width();

    const ballBottom = ballY + ball.height();
    const ballRight = ballX + ball.width();

    if (
      ballBottom >= paddleTop &&       // La bola ha llegado a la altura de la pala
      ballY <= paddleBottom &&         // No está por debajo de la pala
      ballRight >= paddleLeft &&       // Parte derecha de la bola toca parte izquierda de la pala
      ballX <= paddleRight &&          // Parte izquierda de la bola toca parte derecha de la pala
      ballSpeedY > 0                    // Bola yendo hacia abajo
    ) {
      // Calcula punto de impacto relativo (0 = izquierda, 1 = derecha)
      const hitPoint = (ballX + ball.width() / 2 - paddleLeft) / paddle.width();
      const angle = (hitPoint - 0.5) * 2; // -1 (izquierda) a 1 (derecha)

      // Ajusta velocidad X según punto de impacto
      const maxAngleSpeed = 1.5; // límite horizontal
      ballSpeedX = angle * maxAngleSpeed;

      // Evita que sea demasiado horizontal
      const minVerticalSpeed = 1.5;
      if (Math.abs(ballSpeedY) < minVerticalSpeed) {
        ballSpeedY = -minVerticalSpeed;
      } else {
        ballSpeedY *= -1;
      }
    }

    bricks.forEach((brick, i) => {
      const bTop = parseInt(brick.css("top"));
      const bLeft = parseInt(brick.css("left"));

      if (
        ballX < bLeft + brick.width() &&
        ballX + ball.width() > bLeft &&
        ballY < bTop + brick.height() &&
        ballY + ball.height() > bTop
      ) {
        brick.remove();
        bricks.splice(i, 1);
        ballSpeedY *= -1;
        score += 10;
        updateScore();
      }
    });

    if (ballY >= boardHeight) {
      lives--;
      updateLives();
      if (lives > 0) {
        resetForNextLife();
      } else {
        gameRunning = false;
        waitingForEnter = true;
        updateStartText();
      }
    }

    ball.css({ left: ballX, top: ballY });
  }

  function movePaddle() {
    if (movingLeft) {
      paddleX -= paddleSpeed;
    }
    if (movingRight) {
      paddleX += paddleSpeed;
    }
    if (paddleX < 0) paddleX = 0;
    if (paddleX > boardWidth - paddle.width())
      paddleX = boardWidth - paddle.width();
    paddle.css("left", paddleX);
  }

  function gameLoop() {
    if (!gameRunning) return;
    moveBall();
    movePaddle();

    if (bricks.length === 0) {
      gameRunning = false;
      waitingForEnter = true;
      level++;

      baseSpeed = 1 + (level - 1) * 0.3;
      ballSpeedX = (ballSpeedX > 0 ? 1 : -1) * baseSpeed;
      ballSpeedY = (ballSpeedY > 0 ? 1 : -1) * -baseSpeed;

      spawnBricks(3 + level - 1, 8);
      resetBall();
      resetPaddle();

      startText
        .html(
          `Level ${level}! Press <span class="enter-key">Enter</span> to continue`
        )
        .show();

      return;
    }

    requestAnimationFrame(gameLoop);
  }

  function resetForNextLife() {
    resetBall();
    resetPaddle();
    waitingForEnter = true;
    gameRunning = false;
    startText
      .html(
        `You have ${lives} ${lives === 1 ? "life" : "lives"} left. Press <span class="enter-key">Enter</span> to continue`
      )
      .show();
  }

  function startLevel() {
    baseSpeed = 1 + (level - 1) * 0.3;
    ballSpeedX = baseSpeed;
    ballSpeedY = -baseSpeed;
    spawnBricks(3 + level - 1, 8);
    resetBall();
    resetPaddle();
    startText.hide();
    gameRunning = true;
    waitingForEnter = false;
    gameLoop();
  }

  function resumeAfterLifeLoss() {
    resetBall();
    resetPaddle();
    startText.hide();
    gameRunning = true;
    waitingForEnter = false;
    gameLoop();
  }

  function updateStartText() {
    const isMobile = window.innerWidth <= 991;

    if (waitingForEnter) {
      if (lives === 0) {
        startText
          .html(`Game Over - Press <span class="enter-key">Enter</span> to Start`)
          .show();
      } else if (isMobile) {
        startText.text("Press to Start").show();
      } else {
        startText
          .html(`Press <span class="enter-key">Enter</span> to Start`)
          .show();
      }
    } else {
      startText.hide();
    }
  }

  // Controles teclado
  $(document).on("keydown", function (e) {
    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") movingLeft = true;
    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") movingRight = true;
    if (e.key === "Enter") {
      if (!gameRunning && waitingForEnter) {
        if (lives > 0) {
          resumeAfterLifeLoss();
        } else {
          score = 0;
          lives = 3;
          level = 1;
          baseSpeed = 1;
          updateScore();
          updateLives();
          startLevel();
        }
      }
    }
    if (e.key === " " || e.key === "Spacebar") speedBoost = true;
  });

  $(document).on("keyup", function (e) {
    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") movingLeft = false;
    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") movingRight = false;
    if (e.key === " " || e.key === "Spacebar") speedBoost = false;
  });

  // Controles táctiles
  $(".btn-left").on("touchstart mousedown", (e) => { e.preventDefault(); movingLeft = true; });
  $(".btn-left").on("touchend mouseup touchcancel mouseleave", (e) => { e.preventDefault(); movingLeft = false; });

  $(".btn-right").on("touchstart mousedown", (e) => { e.preventDefault(); movingRight = true; });
  $(".btn-right").on("touchend mouseup touchcancel mouseleave", (e) => { e.preventDefault(); movingRight = false; });

  $(".btn-boost").on("touchstart mousedown", (e) => { e.preventDefault(); speedBoost = true; });
  $(".btn-boost").on("touchend mouseup touchcancel mouseleave", (e) => { e.preventDefault(); speedBoost = false; });

  // Click/tap para iniciar
  board.on("click touchstart", function () {
    if (waitingForEnter && !gameRunning) {
      if (lives > 0) {
        resumeAfterLifeLoss();
      } else {
        score = 0;
        lives = 3;
        level = 1;
        baseSpeed = 1;
        updateScore();
        updateLives();
        startLevel();
      }
    }
  });

  $(window).on("resize", updateStartText);

  paddle.css("top", boardHeight - paddle.height() - 20);
  resetPaddle();
  resetBall();
  updateScore();
  updateLives();

  waitingForEnter = true;
  updateStartText();

  spawnBricks(3, 8);
});
