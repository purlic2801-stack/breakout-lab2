// dohvaćanje Canvas elementa iz HTML dokumenta
const canvas = document.getElementById("gameCanvas");
// 2D kontekst preko kojeg se crta po platnu
const ctx = canvas.getContext("2d");

// ukupan broj cigli u igri
const BRICK_COUNT = 50;
// broj stupaca cigli
const BRICK_COLUMNS = 10;
// broj redova cigli (50 / 10 = 5)
const BRICK_ROWS = BRICK_COUNT / BRICK_COLUMNS;
// širina i visina jedne cigle u pikselima
const BRICK_WIDTH = 60;
const BRICK_HEIGHT = 20;
// vodoravni i okomiti razmak između cigli
const BRICK_GAP_X = 30;
const BRICK_GAP_Y = 15;
// udaljenost prvog reda cigli od gornjeg ruba platna
const BRICK_OFFSET_TOP = 60;
// udaljenost prvog stupca od lijevog ruba, izračunata tako da cigle budu centrirane
const BRICK_OFFSET_LEFT = (canvas.width - (BRICK_COLUMNS * BRICK_WIDTH + (BRICK_COLUMNS - 1) * BRICK_GAP_X)) / 2;
// boje redova cigli, od gornjeg prema donjem redu
const BRICK_COLORS = [
    "rgb(153, 51, 0)",    // smeđa
    "rgb(255, 0, 0)",     // crvena
    "rgb(255, 153, 204)", // ružičasta
    "rgb(0, 255, 0)",     // zelena
    "rgb(255, 255, 153)"  // žuta
];

// širina i visina palice
const PADDLE_WIDTH = 100;
const PADDLE_HEIGHT = 15;
// udaljenost palice od donjeg ruba platna
const PADDLE_OFFSET_BOTTOM = 15;
// brzina pomicanja palice (piksela po koraku animacije)
const PADDLE_SPEED = 8;
// boja palice (svijetlo siva)
const PADDLE_COLOR = "rgb(220, 220, 220)";

// duljina stranice kvadratne loptice
const BALL_SIZE = 10;
// početna brzina loptice (piksela po koraku animacije)
const BALL_SPEED = 5;
// najveća brzina koju loptica može postići
const BALL_MAX_SPEED = 8;
// faktor povećanja brzine kod udarca u kut cigle
const BALL_SPEED_UP = 1.1;
// kut kretanja loptice, 45 stupnjeva u radijanima
const BALL_ANGLE = Math.PI / 4;
// boja loptice
const BALL_COLOR = "rgb(255, 255, 255)";

// debljina osvijetljenog i zatamnjenog ruba za 3D efekt
const EDGE_SIZE = 2;
// trajanje jednog koraka animacije u milisekundama (60 koraka u sekundi)
const FRAME_TIME = 1000 / 60;
// ključ pod kojim se najbolji rezultat sprema u local storage
const STORAGE_KEY = "breakoutHighScore";

// polje sa svim ciglama
let bricks = [];
// objekt palice
let paddle = {};
// objekt loptice
let ball = {};
// trenutni broj bodova
let score = 0;
// najbolji rezultat pročitan iz local storagea, 0 ako još ne postoji
let highScore = Number(localStorage.getItem(STORAGE_KEY)) || 0;
// stanje igre: "start", "playing", "gameover" ili "win"
let gameState = "start";
// oznake jesu li pritisnute strelice lijevo i desno
let leftPressed = false;
let rightPressed = false;
// vrijeme prethodnog koraka animacije
let lastTime = 0;

// stvara 50 cigli raspoređenih u 5 redova i 10 stupaca
function createBricks() {
    bricks = [];
    for (let row = 0; row < BRICK_ROWS; row++) {
        for (let col = 0; col < BRICK_COLUMNS; col++) {
            // objekt cigle s položajem, veličinom, bojom reda i oznakom je li cigla još cijela
            bricks.push({
                x: BRICK_OFFSET_LEFT + col * (BRICK_WIDTH + BRICK_GAP_X),
                y: BRICK_OFFSET_TOP + row * (BRICK_HEIGHT + BRICK_GAP_Y),
                width: BRICK_WIDTH,
                height: BRICK_HEIGHT,
                color: BRICK_COLORS[row],
                visible: true
            });
        }
    }
}

// stvara palicu na sredini donjeg dijela platna
function createPaddle() {
    paddle = {
        x: (canvas.width - PADDLE_WIDTH) / 2,
        y: canvas.height - PADDLE_HEIGHT - PADDLE_OFFSET_BOTTOM,
        width: PADDLE_WIDTH,
        height: PADDLE_HEIGHT
    };
}

// stvara lopticu na sredini palice sa slučajnim smjerom gore-lijevo ili gore-desno pod 45 stupnjeva
function createBall() {
    // -1 je smjer lijevo, 1 je smjer desno
    const direction = Math.random() < 0.5 ? -1 : 1;
    ball = {
        x: paddle.x + paddle.width / 2 - BALL_SIZE / 2,
        y: paddle.y - BALL_SIZE,
        width: BALL_SIZE,
        height: BALL_SIZE,
        speed: BALL_SPEED,
        dx: direction * BALL_SPEED * Math.cos(BALL_ANGLE),
        dy: -BALL_SPEED * Math.sin(BALL_ANGLE)
    };
}

// briše platno i boji ga u crno
function clearCanvas() {
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

// crta pravokutnik zadane boje sa sjenom i osjenčanim rubovima (3D efekt)
function drawRect3D(x, y, width, height, color) {
    // spremanje stanja konteksta prije postavljanja sjene
    ctx.save();
    ctx.shadowColor = "rgba(150, 150, 150, 0.7)";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
    // vraćanje stanja konteksta kako se sjena ne bi crtala i na rubovima
    ctx.restore();

    // osvijetljeni gornji i lijevi rub
    ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
    ctx.fillRect(x, y, width, EDGE_SIZE);
    ctx.fillRect(x, y, EDGE_SIZE, height);

    // zatamnjeni donji i desni rub
    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    ctx.fillRect(x, y + height - EDGE_SIZE, width, EDGE_SIZE);
    ctx.fillRect(x + width - EDGE_SIZE, y, EDGE_SIZE, height);
}

// crta sve cigle koje još nisu razbijene
function drawBricks() {
    for (const brick of bricks) {
        if (brick.visible) {
            // crtanje jedne cigle s 3D efektom
            drawRect3D(brick.x, brick.y, brick.width, brick.height, brick.color);
        }
    }
}

// crta palicu
function drawPaddle() {
    // crtanje palice s 3D efektom
    drawRect3D(paddle.x, paddle.y, paddle.width, paddle.height, PADDLE_COLOR);
}

// crta lopticu
function drawBall() {
    // crtanje loptice s 3D efektom
    drawRect3D(ball.x, ball.y, ball.width, ball.height, BALL_COLOR);
}

// ispisuje trenutni broj bodova gore lijevo i najbolji rezultat gore desno
function drawScore() {
    ctx.font = "16px Verdana, Helvetica";
    ctx.fillStyle = "white";
    ctx.textBaseline = "top";
    // trenutni bodovi: 20 px od lijevog i 20 px od gornjeg ruba, poravnanje lijevo
    ctx.textAlign = "left";
    ctx.fillText("Score: " + score, 20, 20);
    // najbolji rezultat: 100 px od desnog i 20 px od gornjeg ruba, poravnanje desno
    ctx.textAlign = "right";
    ctx.fillText("High score: " + highScore, canvas.width - 100, 20);
}

// crta početni ekran s natpisom BREAKOUT i uputom za pokretanje igre
function drawStartScreen() {
    // brisanje platna
    clearCanvas();
    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";

    // natpis BREAKOUT, bold 36 px
    ctx.font = "bold 36px Verdana, Helvetica";
    // izmjere natpisa (visina slova iznad i ispod osnovne linije)
    const title = ctx.measureText("BREAKOUT");
    // osnovna linija natpisa postavljena tako da natpis bude točno na sredini platna
    const titleY = canvas.height / 2 + (title.actualBoundingBoxAscent - title.actualBoundingBoxDescent) / 2;
    ctx.fillText("BREAKOUT", canvas.width / 2, titleY);

    // uputa, bold i italic 18 px
    ctx.font = "italic bold 18px Verdana, Helvetica";
    // izmjere teksta upute
    const subtitle = ctx.measureText("Press SPACE to begin");
    // vrh upute je 10 px ispod donjeg ruba natpisa BREAKOUT
    const subtitleY = titleY + title.actualBoundingBoxDescent + 10 + subtitle.actualBoundingBoxAscent;
    ctx.fillText("Press SPACE to begin", canvas.width / 2, subtitleY);
}

// ispisuje završnu poruku žutom bojom na sredini platna
function drawMessage(text) {
    ctx.font = "bold 40px Verdana, Helvetica";
    ctx.fillStyle = "yellow";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    // izmjere poruke
    const metrics = ctx.measureText(text);
    // osnovna linija postavljena tako da poruka bude točno na sredini platna
    const textY = canvas.height / 2 + (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2;
    ctx.fillText(text, canvas.width / 2, textY);
}

// crta cijelo stanje igre u jednom koraku animacije
function draw() {
    // brisanje platna
    clearCanvas();
    // crtanje cigli, palice i loptice
    drawBricks();
    drawPaddle();
    drawBall();
    // ispis bodova
    drawScore();
    // ispis poruke na kraju igre
    if (gameState === "gameover") {
        drawMessage("GAME OVER");
    } else if (gameState === "win") {
        drawMessage("YOU WIN!");
    }
}

// provjerava preklapaju li se dva pravokutna objekta
function isColliding(a, b) {
    return a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y;
}

// dodaje jedan bod i sprema novi najbolji rezultat u local storage
function addPoint() {
    score++;
    if (score > highScore) {
        highScore = score;
        localStorage.setItem(STORAGE_KEY, highScore);
    }
}

// povećava brzinu loptice nakon udarca u kut cigle, smjer kretanja ostaje isti
function changeBallSpeed() {
    ball.speed = Math.min(ball.speed * BALL_SPEED_UP, BALL_MAX_SPEED);
    ball.dx = Math.sign(ball.dx) * ball.speed * Math.cos(BALL_ANGLE);
    ball.dy = Math.sign(ball.dy) * ball.speed * Math.sin(BALL_ANGLE);
}

// pomiče palicu prema pritisnutim strelicama, palica ne može izaći izvan platna
function movePaddle(step) {
    if (leftPressed) {
        paddle.x -= PADDLE_SPEED * step;
    }
    if (rightPressed) {
        paddle.x += PADDLE_SPEED * step;
    }
    if (paddle.x < 0) {
        paddle.x = 0;
    }
    if (paddle.x + paddle.width > canvas.width) {
        paddle.x = canvas.width - paddle.width;
    }
}

// odbijanje loptice od lijevog, desnog i gornjeg ruba platna
function checkWallCollision() {
    if (ball.x <= 0) {
        ball.x = 0;
        ball.dx = Math.abs(ball.dx);
    }
    if (ball.x + ball.width >= canvas.width) {
        ball.x = canvas.width - ball.width;
        ball.dx = -Math.abs(ball.dx);
    }
    if (ball.y <= 0) {
        ball.y = 0;
        ball.dy = Math.abs(ball.dy);
    }
}

// odbijanje loptice od palice, provjerava se samo dok loptica ide prema dolje
function checkPaddleCollision() {
    if (ball.dy > 0 && isColliding(ball, paddle)) {
        ball.y = paddle.y - ball.height;
        ball.dy = -ball.dy;
    }
}

// sudar loptice s ciglom, prevX i prevY su položaj loptice prije pomaka
function checkBrickCollision(prevX, prevY) {
    for (const brick of bricks) {
        // provjera sudara samo s ciglama koje još nisu razbijene
        if (brick.visible && isColliding(ball, brick)) {
            // cigla nestaje
            brick.visible = false;
            // dodavanje boda za razbijenu ciglu
            addPoint();

            // je li loptica prije pomaka bila lijevo ili desno od cigle
            const wasBeside = prevX + ball.width <= brick.x || prevX >= brick.x + brick.width;
            // je li loptica prije pomaka bila iznad ili ispod cigle
            const wasAboveOrBelow = prevY + ball.height <= brick.y || prevY >= brick.y + brick.height;

            if (wasBeside && wasAboveOrBelow) {
                // udarac u kut cigle mijenja smjer po obje osi
                ball.dx = -ball.dx;
                ball.dy = -ball.dy;
                // promjena brzine loptice zbog udarca u kut
                changeBallSpeed();
            } else if (wasBeside) {
                // udarac u lijevu ili desnu stranu cigle
                ball.dx = -ball.dx;
            } else {
                // udarac u gornju ili donju stranu cigle
                ball.dy = -ball.dy;
            }
            // u jednom koraku loptica može razbiti samo jednu ciglu
            break;
        }
    }
}

// pomiče lopticu i provjerava sve sudare u trenutnom koraku animacije
function moveBall(step) {
    // položaj loptice prije pomaka
    const prevX = ball.x;
    const prevY = ball.y;
    ball.x += ball.dx * step;
    ball.y += ball.dy * step;
    // provjera sudara s rubovima, palicom i ciglama
    checkWallCollision();
    checkPaddleCollision();
    checkBrickCollision(prevX, prevY);
}

// ažurira položaje objekata i provjerava kraj igre
function update(step) {
    // pomicanje palice i loptice
    movePaddle(step);
    moveBall(step);
    if (ball.y > canvas.height) {
        // loptica je izašla kroz donji rub
        gameState = "gameover";
    } else if (bricks.every(brick => !brick.visible)) {
        // sve cigle su razbijene
        gameState = "win";
    }
}

// glavna petlja igre, poziva se za svaki novi okvir animacije
function gameLoop() {
    const now = performance.now();
    // broj koraka od 1/60 sekunde od prethodnog poziva, kako brzina ne bi ovisila o monitoru
    const step = Math.min((now - lastTime) / FRAME_TIME, 3);
    lastTime = now;
    // ažuriranje stanja i crtanje
    update(step);
    draw();
    // nastavak animacije dok igra traje
    if (gameState === "playing") {
        requestAnimationFrame(gameLoop);
    }
}

// postavlja cigle, palicu i lopticu te pokreće animaciju
function startGame() {
    score = 0;
    // stvaranje objekata igre
    createBricks();
    createPaddle();
    createBall();
    gameState = "playing";
    lastTime = performance.now();
    // pokretanje glavne petlje igre
    requestAnimationFrame(gameLoop);
}

// obrada pritiska tipke
function keyDownHandler(event) {
    if (event.code === "Space") {
        // razmaknica ne pomiče stranicu
        event.preventDefault();
        if (gameState === "start") {
            // pokretanje igre razmaknicom
            startGame();
        }
    } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        leftPressed = true;
    } else if (event.key === "ArrowRight") {
        event.preventDefault();
        rightPressed = true;
    }
}

// obrada otpuštanja tipke
function keyUpHandler(event) {
    if (event.key === "ArrowLeft") {
        leftPressed = false;
    } else if (event.key === "ArrowRight") {
        rightPressed = false;
    }
}

// registracija funkcija za obradu tipkovnice
document.addEventListener("keydown", keyDownHandler);
document.addEventListener("keyup", keyUpHandler);

// prikaz početnog ekrana odmah nakon učitavanja stranice
drawStartScreen();
