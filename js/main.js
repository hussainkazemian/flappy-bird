import * as THREE from 'three';
import { Bird } from './Bird.js';
import { ObstacleManager } from './ObstacleManager.js';
import { Environment } from './Environment.js';
import { ParticleSystem } from './ParticleSystem.js';
import { AudioSystem } from './AudioSystem.js';
import { CoinManager } from './CoinManager.js';

class Game {
    constructor() {
        this.container = document.getElementById('game-container');
        this.scoreElement = document.getElementById('score');
        this.gameOverElement = document.getElementById('game-over');
        this.finalScoreElement = document.getElementById('final-score');
        this.startScreenElement = document.getElementById('start-screen');
        this.fpsElement = document.getElementById('fps-counter');
        this.levelElement = document.getElementById('level');
        this.timerElement = document.getElementById('timer');

        this.score = 0;
        this.level = 1;
        this.maxLevel = 2;
        this.level1Target = 10; // Level 1: 10 coins
        this.level2Target = 15; // Level 2: 15 coins
        this.levelCoins = 0; // Coins collected in current level
        this.levelTime = 15; // 15 seconds per level
        this.currentLevelTime = 0;
        this.isGameOver = false;
        this.isGameStarted = false;
        this.clock = new THREE.Clock();
        this.isTeleporting = false;
        this.frameCount = 0;
        this.fpsTimer = 0;

        this.init();
        this.setupEventListeners();
        this.animate();
    }

    init() {
        // Scene - consistent environment (no random changes)
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87CEEB);
        this.scene.fog = new THREE.Fog(0x87CEEB, 30, 100);

        // Camera - Third-person view behind the bird
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.camera.position.set(0, 7, 12);
        this.camera.lookAt(0, 5, 0);

        // Camera offset for third-person view
        this.cameraOffset = new THREE.Vector3(0, 2, 8);
        this.cameraLookAtOffset = new THREE.Vector3(0, 0, -5);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.container.appendChild(this.renderer.domElement);

        // Lighting
        this.setupLighting();

        // Environment
        this.environment = new Environment(this.scene);

        // Bird
        this.bird = new Bird(this.scene);

        // Obstacles
        this.obstacleManager = new ObstacleManager(this.scene);

        // Coin System
        this.coinManager = new CoinManager(this.scene);
        this.coinManager.generateInitialCoins();

        // Particle System
        this.particleSystem = new ParticleSystem(this.scene);

        // Audio System
        this.audioSystem = new AudioSystem();
    }

    setupLighting() {
        // Ambient light
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);

        // Directional light (sun)
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(10, 20, 10);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        directionalLight.shadow.camera.near = 0.5;
        directionalLight.shadow.camera.far = 100;
        directionalLight.shadow.camera.left = -30;
        directionalLight.shadow.camera.right = 30;
        directionalLight.shadow.camera.top = 30;
        directionalLight.shadow.camera.bottom = -30;
        this.scene.add(directionalLight);

        // Hemisphere light for sky/ground color
        const hemisphereLight = new THREE.HemisphereLight(0x87CEEB, 0x8B4513, 0.3);
        this.scene.add(hemisphereLight);
    }

    setupEventListeners() {
        // Keyboard controls
        window.addEventListener('keydown', (e) => this.handleKeyDown(e));
        window.addEventListener('keyup', (e) => this.handleKeyUp(e));

        // Window resize
        window.addEventListener('resize', () => this.onWindowResize());
    }

    handleKeyDown(event) {
        const key = event.code;

        // Start game on first key press
        if (!this.isGameStarted) {
            this.startGame();
            return;
        }

        // Restart game if game over
        if (this.isGameOver) {
            if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].includes(key)) {
                this.restartGame();
            }
            return;
        }

        // Game controls
        switch (key) {
            case 'Space':
            case 'KeyW':
                this.bird.jump();
                this.audioSystem.playJumpSound();
                break;
            case 'KeyA':
                this.bird.moveLeft = true;
                break;
            case 'KeyD':
                this.bird.moveRight = true;
                break;
            case 'KeyS':
                this.bird.dive = true;
                this.audioSystem.playWhooshSound();
                break;
        }
    }

    handleKeyUp(event) {
        const key = event.code;

        switch (key) {
            case 'KeyA':
                this.bird.moveLeft = false;
                break;
            case 'KeyD':
                this.bird.moveRight = false;
                break;
            case 'KeyS':
                this.bird.dive = false;
                break;
        }
    }

    startGame() {
        this.isGameStarted = true;
        this.startScreenElement.style.display = 'none';
        this.audioSystem.init(); // Initialize audio on first interaction
        this.bird.jump();
        this.audioSystem.playJumpSound();
    }

    restartGame() {
        if (this.isTeleporting) return;

        this.isTeleporting = true;

        setTimeout(() => {
            this.score = 0;
            this.level = 1;
            this.levelCoins = 0;
            this.currentLevelTime = 0;
            this.isGameOver = false;
            this.scoreElement.textContent = '0';
            this.levelElement.textContent = 'Level 1';
            this.timerElement.textContent = 'Time: 15s';

            // Reset game over screen styling
            const gameOverTitle = this.gameOverElement.querySelector('h1');
            gameOverTitle.textContent = '💥 CRASH!';
            gameOverTitle.style.color = '#FF4444';
            this.gameOverElement.querySelector('p').textContent = 'You hit an obstacle!';
            this.gameOverElement.querySelector('.restart-hint').textContent = 'Press any key to try again';
            this.gameOverElement.style.display = 'none';

            this.bird.reset();
            this.obstacleManager.reset();
            this.coinManager.reset();
            this.particleSystem.clear();

            // Reset environment to city theme (Level 1)
            this.environment.changeTheme('city');

            setTimeout(() => {
                this.isTeleporting = false;
            }, 100);
        }, 100);
    }

    gameOver(message = 'CRASH!') {
        if (this.isGameOver) return;

        this.isGameOver = true;
        this.finalScoreElement.textContent = this.score;
        this.gameOverElement.querySelector('h1').textContent = `💥 ${message}`;
        this.gameOverElement.style.display = 'block';

        // Create explosion effect
        this.particleSystem.createExplosion(this.bird.mesh.position, 0xff6b6b);
        this.audioSystem.playCollisionSound();
    }

    levelUp() {
        // Pause game and show level complete screen
        this.isGameOver = true; // Stop game completely during transition

        const timeTaken = Math.ceil(this.currentLevelTime);
        document.getElementById('level-complete-title').textContent = `✅ Level ${this.level} Complete!`;
        document.getElementById('level-time-taken').textContent = timeTaken;
        document.getElementById('level-coins-collected').textContent = this.levelCoins;

        if (this.level === 1) {
            // Show countdown for Level 2
            const nextHint = document.querySelector('#level-complete .next-hint');
            let countdown = 3;
            nextHint.textContent = `Level 2 starts in ${countdown}... Get ready! (Collect 15 coins)`;

            const countdownInterval = setInterval(() => {
                countdown--;
                if (countdown > 0) {
                    nextHint.textContent = `Level 2 starts in ${countdown}... Get ready! (Collect 15 coins)`;
                } else {
                    clearInterval(countdownInterval);
                }
            }, 1000);
        }

        document.getElementById('level-complete').style.display = 'block';

        // Auto-continue to next level after 3 seconds (gives time to see completion and prepare)
        setTimeout(() => {
            document.getElementById('level-complete').style.display = 'none';
            this.level++;
            this.levelCoins = 0; // Reset level coins
            this.currentLevelTime = 0; // Reset timer
            this.levelElement.textContent = `Level ${this.level}`;
            this.isGameOver = false; // Resume game

            // Change to forest theme for Level 2
            if (this.level === 2) {
                this.environment.changeTheme('forest');
            }

            // Increase difficulty
            this.obstacleManager.increaseSpeed();
        }, 3000);
    }

    gameWin() {
        if (this.isGameOver) return;

        this.isGameOver = true;
        this.finalScoreElement.textContent = this.score;

        // Update game over screen for victory
        const gameOverTitle = this.gameOverElement.querySelector('h1');
        const gameOverText = this.gameOverElement.querySelector('p');
        const restartHint = this.gameOverElement.querySelector('.restart-hint');

        gameOverTitle.textContent = 'CONGRATULATIONS!';
        gameOverTitle.style.color = '#00FF88';
        gameOverText.textContent = `You completed all levels in ${Math.ceil(this.currentLevelTime)}s!`;
        restartHint.textContent = 'Press any key to play again';

        this.gameOverElement.style.display = 'block';

        // Victory particles
        for (let i = 0; i < 5; i++) {
            setTimeout(() => {
                this.particleSystem.createScoreEffect(this.bird.mesh.position);
            }, i * 200);
        }
        this.audioSystem.playScoreSound();
    }

    updateScore() {
        this.score++;
        this.levelCoins++;
        this.scoreElement.textContent = this.levelCoins; // Show current level coins, not total

        // Animate score
        this.scoreElement.classList.add('score-update');
        setTimeout(() => {
            this.scoreElement.classList.remove('score-update');
        }, 300);

        this.audioSystem.playScoreSound();
    }

    checkCollisions() {
        const birdBox = this.bird.getBoundingBox();

        // Check ground collision
        if (this.bird.mesh.position.y < -5) {
            this.gameOver();
            return;
        }

        // Check ceiling collision
        if (this.bird.mesh.position.y > 15) {
            this.bird.velocity.y = 0;
            this.bird.mesh.position.y = 15;
        }

        // Check obstacle collisions (only crash, no scoring)
        const obstacles = this.obstacleManager.getObstacles();
        for (const obstacle of obstacles) {
            if (obstacle.checkCollision(birdBox)) {
                this.gameOver();
                return;
            }
        }
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const delta = this.clock.getDelta();

        // Update FPS counter
        this.frameCount++;
        this.fpsTimer += delta;
        if (this.fpsTimer >= 0.5) {
            const fps = Math.round(this.frameCount / this.fpsTimer);
            this.fpsElement.textContent = `FPS: ${fps}`;
            this.frameCount = 0;
            this.fpsTimer = 0;
        }

        if (this.isGameStarted && !this.isGameOver) {
            // Update level timer
            this.currentLevelTime += delta;
            const timeLeft = Math.max(0, this.levelTime - this.currentLevelTime);
            this.timerElement.textContent = `Time: ${Math.ceil(timeLeft)}s`;

            // Check if time ran out
            if (timeLeft <= 0) {
                this.gameOver('Time Up!');
                return;
            }

            // Update game objects
            this.bird.update(delta);
            this.obstacleManager.update(delta, this.bird.mesh.position.z);
            this.coinManager.update(delta, this.bird.mesh.position.z, this.bird.mesh.position);
            this.environment.update(delta, this.bird.mesh.position.z);

            // Check coin collections
            const coinsCollected = this.coinManager.checkCollisions(this.bird.mesh.position);
            if (coinsCollected > 0) {
                for (let i = 0; i < coinsCollected; i++) {
                    this.updateScore();
                }

                // Check level completion
                const currentTarget = this.level === 1 ? this.level1Target : this.level2Target;
                if (this.levelCoins >= currentTarget && this.level < this.maxLevel) {
                    this.levelUp();
                } else if (this.levelCoins >= currentTarget && this.level === this.maxLevel) {
                    this.gameWin();
                }
            }

            // Check collisions
            this.checkCollisions();

            // Update camera to follow bird from behind (third-person view)
            const targetCameraPos = new THREE.Vector3();
            targetCameraPos.copy(this.bird.mesh.position);
            targetCameraPos.add(this.cameraOffset);

            // Smooth camera movement
            this.camera.position.lerp(targetCameraPos, 0.1);

            // Camera looks at point in front of bird
            const lookAtTarget = new THREE.Vector3();
            lookAtTarget.copy(this.bird.mesh.position);
            lookAtTarget.add(this.cameraLookAtOffset);
            this.camera.lookAt(lookAtTarget);
        }

        // Always update particle system
        this.particleSystem.update(delta);

        this.renderer.render(this.scene, this.camera);
    }
}

// Start the game
new Game();
