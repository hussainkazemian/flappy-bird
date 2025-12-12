import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import * as CANNON from 'cannon-es';
import { Rabbit } from './Rabbit.js';
import { TerrainEnvironment } from './TerrainEnvironment.js';
import { BoxManager } from './BoxManager.js';
import { ParticleSystem } from './ParticleSystem.js';
import { AudioSystem } from './AudioSystem.js';
import { Coin } from './Coin.js';

class Game {
    constructor() {
        this.container = document.getElementById('game-container');
        this.scoreElement = document.getElementById('score');
        this.gameOverElement = document.getElementById('game-over');
        this.gameWinElement = document.getElementById('game-win');
        this.finalScoreElement = document.getElementById('final-score');
        this.winScoreElement = document.getElementById('win-score');
        this.startScreenElement = document.getElementById('start-screen');
        this.fpsElement = document.getElementById('fps-counter');
        this.boxCountElement = document.getElementById('box-count');

        this.score = 0;
        this.isGameOver = false;
        this.isGameWon = false;
        this.isGameStarted = false;
        this.clock = new THREE.Clock();
        this.isTeleporting = false;
        this.frameCount = 0;
        this.fpsTimer = 0;
        this.isVRMode = false;
        this.controllers = [];
        this.raycaster = new THREE.Raycaster();
        this.tempMatrix = new THREE.Matrix4();
        this.grabbedBoxes = [null, null]; // Track grabbed box per controller
        this.grabOffsets = [new THREE.Vector3(), new THREE.Vector3()];

        // Physics world
        this.world = new CANNON.World();
        this.world.gravity.set(0, -9.82, 0);
        this.world.defaultContactMaterial.friction = 0.4;

        this.init();
        this.setupEventListeners();
        this.animate();
    }

    init() {
        // Scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87CEEB);
        this.scene.fog = new THREE.Fog(0x87CEEB, 50, 150);

        // Camera - Stationary first-person view
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            10000
        );
        // Player stays at spawn point, just looks around
        this.camera.position.set(0, 1.6, 0); // Human eye height
        this.camera.lookAt(0, 1.6, -5);

        // Camera offset for third-person view
        this.cameraOffset = new THREE.Vector3(0, 3, 8);
        this.cameraLookAtOffset = new THREE.Vector3(0, 0, -5);

        // Renderer with WebXR support
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.xr.enabled = true; // Enable WebXR
        this.container.appendChild(this.renderer.domElement);

        // Add VR Button
        document.body.appendChild(VRButton.createButton(this.renderer));

        // Setup XR Controllers
        this.setupXRControllers();

        // Lighting
        this.setupLighting();

        // Terrain Environment
        this.environment = new TerrainEnvironment(this.scene);

        // Rabbit
        this.rabbit = new Rabbit(this.scene, this.environment);

        // Box System (with physics)
        this.boxManager = new BoxManager(this.scene, this.environment, this.world);

        // Temporary coins storage
        this.tempCoins = [];

        // Particle System
        this.particleSystem = new ParticleSystem(this.scene);

        // Audio System
        this.audioSystem = new AudioSystem();

        this.updateBoxCount();

        // Listen for VR session start/end
        this.renderer.xr.addEventListener('sessionstart', () => {
            this.isVRMode = true;
            this.rabbit.mesh.visible = false; // Hide rabbit in VR mode
        });

        this.renderer.xr.addEventListener('sessionend', () => {
            this.isVRMode = false;
            this.rabbit.mesh.visible = true; // Show rabbit in desktop mode
            // Drop any grabbed boxes
            this.grabbedBoxes.forEach((box, idx) => {
                if (box) this.releaseBox(idx);
            });
        });
    }

    setupXRControllers() {
        const controllerModelFactory = new XRControllerModelFactory();

        // Controller 0 (usually right hand)
        const controller0 = this.renderer.xr.getController(0);
        controller0.addEventListener('selectstart', () => this.onSelectStart(0));
        controller0.addEventListener('selectend', () => this.onSelectEnd(0));
        this.scene.add(controller0);

        const controllerGrip0 = this.renderer.xr.getControllerGrip(0);
        controllerGrip0.add(controllerModelFactory.createControllerModel(controllerGrip0));
        this.scene.add(controllerGrip0);

        // Controller 1 (usually left hand)
        const controller1 = this.renderer.xr.getController(1);
        controller1.addEventListener('selectstart', () => this.onSelectStart(1));
        controller1.addEventListener('selectend', () => this.onSelectEnd(1));
        this.scene.add(controller1);

        const controllerGrip1 = this.renderer.xr.getControllerGrip(1);
        controllerGrip1.add(controllerModelFactory.createControllerModel(controllerGrip1));
        this.scene.add(controllerGrip1);

        this.controllers = [controller0, controller1];

        // Add ray lines to controllers
        const geometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0, 0, -1)
        ]);

        const lineMaterial = new THREE.LineBasicMaterial({
            color: 0xffffff,
            linewidth: 2
        });

        controller0.add(new THREE.Line(geometry, lineMaterial));
        controller1.add(new THREE.Line(geometry, lineMaterial));
    }

    onSelectStart(controllerIndex) {
        // Trigger pressed - try to grab or release box
        if (this.grabbedBoxes[controllerIndex]) {
            // Release/throw the box
            this.releaseBox(controllerIndex);
        } else {
            // Try to grab a box
            this.tryGrabBox(controllerIndex);
        }
    }

    tryGrabBox(controllerIndex) {
        const controller = this.controllers[controllerIndex];

        // Set up raycaster from controller
        this.tempMatrix.identity().extractRotation(controller.matrixWorld);
        this.raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);
        this.raycaster.ray.direction.set(0, 0, -1).applyMatrix4(this.tempMatrix);

        // Check intersection with boxes
        const boxes = this.boxManager.boxes.filter(box => !box.isOpened && !box.isGrabbed);
        const boxMeshes = boxes.map(box => box.mesh);

        const intersects = this.raycaster.intersectObjects(boxMeshes, true);

        if (intersects.length > 0) {
            // Find which box was hit
            for (const box of boxes) {
                if (box.mesh === intersects[0].object || box.mesh.children.includes(intersects[0].object)) {
                    // Grab the box
                    this.grabbedBoxes[controllerIndex] = box;
                    box.isGrabbed = true;

                    // Calculate grab offset
                    const controllerPos = new THREE.Vector3();
                    controllerPos.setFromMatrixPosition(controller.matrixWorld);
                    this.grabOffsets[controllerIndex].copy(box.mesh.position).sub(controllerPos);

                    // Make box kinematic (controlled by player)
                    if (box.physicsBody) {
                        box.physicsBody.type = CANNON.Body.KINEMATIC;
                    }

                    // Haptic feedback
                    this.pulseHaptic(controllerIndex, 0.6, 50);
                    break;
                }
            }
        }
    }

    releaseBox(controllerIndex) {
        const box = this.grabbedBoxes[controllerIndex];
        if (!box) return;

        box.isGrabbed = false;

        // Restore physics
        if (box.physicsBody) {
            box.physicsBody.type = CANNON.Body.DYNAMIC;

            // Apply throw velocity from controller motion
            const controller = this.controllers[controllerIndex];
            if (controller.userData.velocity) {
                box.physicsBody.velocity.copy(controller.userData.velocity);
            }
        }

        this.grabbedBoxes[controllerIndex] = null;

        // Check if box should open (hits ground hard or player "squeezes")
        setTimeout(() => {
            if (!box.isOpened && box.physicsBody && box.physicsBody.velocity.length() > 3) {
                this.openBox(box);
            }
        }, 100);

        this.pulseHaptic(controllerIndex, 0.3, 30);
    }

    openBox(box) {
        if (box.isOpened) return;

        const result = {
            opened: true,
            isPositive: box.open(),
            totalOpened: ++this.boxManager.boxesOpened,
            totalBoxes: this.boxManager.totalBoxes
        };

        setTimeout(() => {
            box.remove();
            this.boxManager.removeBox(box);
        }, 2000);

        this.handleBoxOpened(result);
    }

    onSelectEnd(controllerIndex) {
        // Trigger released - handled by grab/release logic
    }

    pulseHaptic(controllerIndex, intensity, duration) {
        const session = this.renderer.xr.getSession();
        if (session) {
            const inputSources = session.inputSources;
            if (inputSources[controllerIndex] && inputSources[controllerIndex].gamepad) {
                const gamepad = inputSources[controllerIndex].gamepad;
                if (gamepad.hapticActuators && gamepad.hapticActuators[0]) {
                    gamepad.hapticActuators[0].pulse(intensity, duration);
                }
            }
        }
    }

    setupLighting() {
        // Ambient light
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambientLight);

        // Directional light (sun)
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(50, 50, 50);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        directionalLight.shadow.camera.near = 0.5;
        directionalLight.shadow.camera.far = 200;
        directionalLight.shadow.camera.left = -50;
        directionalLight.shadow.camera.right = 50;
        directionalLight.shadow.camera.top = 50;
        directionalLight.shadow.camera.bottom = -50;
        this.scene.add(directionalLight);

        // Hemisphere light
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
        if (this.isGameOver || this.isGameWon) {
            if (['Space', 'Enter'].includes(key)) {
                this.restartGame();
            }
            return;
        }

        // Desktop mode: Rabbit can still move and interact (non-VR fallback)
        if (!this.isVRMode) {
            switch (key) {
                case 'Space':
                    event.preventDefault();
                    // Try to open box if nearby, otherwise jump
                    const result = this.boxManager.tryOpenNearbyBox(this.rabbit.mesh.position);
                    if (result.opened) {
                        this.handleBoxOpened(result);
                    } else {
                        this.rabbit.jump();
                        this.audioSystem.playJumpSound();
                    }
                    break;
                case 'KeyW':
                    this.rabbit.moveForward = true;
                    break;
                case 'KeyS':
                    this.rabbit.moveBackward = true;
                    break;
                case 'KeyA':
                    this.rabbit.moveLeft = true;
                    break;
                case 'KeyD':
                    this.rabbit.moveRight = true;
                    break;
            }
        }
    }

    handleKeyUp(event) {
        const key = event.code;

        if (!this.isVRMode) {
            switch (key) {
                case 'KeyW':
                    this.rabbit.moveForward = false;
                    break;
                case 'KeyS':
                    this.rabbit.moveBackward = false;
                    break;
                case 'KeyA':
                    this.rabbit.moveLeft = false;
                    break;
                case 'KeyD':
                    this.rabbit.moveRight = false;
                    break;
            }
        }
    }

    handleBoxOpened(result) {
        this.updateBoxCount();

        if (result.isPositive) {
            // Positive box - spawn coins and add score
            this.spawnCoinsFromBox();
            this.addScore(5);
            this.particleSystem.createScoreEffect(this.rabbit.mesh.position);
            this.audioSystem.playScoreSound();
        } else {
            // Negative box - explosion and game over
            this.particleSystem.createExplosion(this.rabbit.mesh.position, 0xff0000);
            this.audioSystem.playCollisionSound();
            setTimeout(() => {
                this.gameOver();
            }, 500);
        }

        // Check for win condition
        if (result.totalOpened >= result.totalBoxes && result.isPositive) {
            setTimeout(() => {
                this.gameWin();
            }, 1000);
        }
    }

    spawnCoinsFromBox() {
        // Create 5 coins around the player position
        const centerPos = this.isVRMode ? this.camera.position : this.rabbit.mesh.position;

        for (let i = 0; i < 5; i++) {
            const angle = (i / 5) * Math.PI * 2;
            const radius = 2;
            const x = centerPos.x + Math.cos(angle) * radius;
            const z = centerPos.z + Math.sin(angle) * radius;
            const y = centerPos.y + 1;

            const position = new THREE.Vector3(x, y, z);
            const coin = new Coin(this.scene, position);
            this.tempCoins.push(coin);
        }
    }

    startGame() {
        this.isGameStarted = true;
        this.startScreenElement.style.display = 'none';
        this.audioSystem.init();
        this.audioSystem.playTeleportSound();
        this.particleSystem.createTeleportEffect(this.rabbit.mesh.position);
    }

    restartGame() {
        if (this.isTeleporting) return;

        this.isTeleporting = true;

        // Create teleport effect
        this.particleSystem.createTeleportEffect(this.rabbit.mesh.position);
        this.audioSystem.playTeleportSound();

        setTimeout(() => {
            this.score = 0;
            this.isGameOver = false;
            this.isGameWon = false;
            this.scoreElement.textContent = '0';
            this.gameOverElement.style.display = 'none';
            this.gameWinElement.style.display = 'none';

            this.rabbit.reset();
            this.boxManager.reset();
            this.particleSystem.clear();
            this.updateBoxCount();

            setTimeout(() => {
                this.particleSystem.createTeleportEffect(this.rabbit.mesh.position);
                this.audioSystem.playTeleportSound();
                this.isTeleporting = false;
            }, 100);
        }, 400);
    }

    gameOver() {
        if (this.isGameOver) return;

        this.isGameOver = true;
        this.finalScoreElement.textContent = this.score;
        this.gameOverElement.style.display = 'block';
    }

    gameWin() {
        if (this.isGameWon) return;

        this.isGameWon = true;
        this.winScoreElement.textContent = this.score;
        this.gameWinElement.style.display = 'block';

        // Victory celebration
        for (let i = 0; i < 10; i++) {
            setTimeout(() => {
                this.particleSystem.createScoreEffect(this.rabbit.mesh.position);
            }, i * 200);
        }
        this.audioSystem.playScoreSound();
    }

    addScore(points) {
        this.score += points;
        this.scoreElement.textContent = this.score;

        // Animate score
        this.scoreElement.classList.add('score-update');
        setTimeout(() => {
            this.scoreElement.classList.remove('score-update');
        }, 300);
    }

    updateBoxCount() {
        const remaining = this.boxManager.getRemainingBoxes();
        this.boxCountElement.textContent = `${remaining} / ${this.boxManager.totalBoxes}`;
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    animate() {
        this.renderer.setAnimationLoop(() => this.render());
    }

    render() {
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

        if (this.isGameStarted && !this.isGameOver && !this.isGameWon) {
            // Update game objects
            if (!this.isVRMode) {
                // Desktop mode: rabbit controls
                this.rabbit.update(delta);

                // Update camera to follow rabbit from behind
                const targetCameraPos = new THREE.Vector3();
                targetCameraPos.copy(this.rabbit.mesh.position);
                targetCameraPos.add(this.cameraOffset);

                this.camera.position.lerp(targetCameraPos, 0.1);

                const lookAtTarget = new THREE.Vector3();
                lookAtTarget.copy(this.rabbit.mesh.position);
                lookAtTarget.add(this.cameraLookAtOffset);
                this.camera.lookAt(lookAtTarget);
            } else {
                // VR mode: update grabbed boxes to follow controllers
                this.grabbedBoxes.forEach((box, idx) => {
                    if (box && this.controllers[idx]) {
                        const controllerPos = new THREE.Vector3();
                        controllerPos.setFromMatrixPosition(this.controllers[idx].matrixWorld);

                        // Move box with controller
                        const targetPos = controllerPos.clone().add(this.grabOffsets[idx]);
                        box.mesh.position.lerp(targetPos, 0.5);

                        // Sync physics body
                        if (box.physicsBody) {
                            box.physicsBody.position.copy(box.mesh.position);
                            box.physicsBody.quaternion.copy(box.mesh.quaternion);
                        }
                    }
                });
            }

            this.boxManager.update(delta, this.isVRMode ? this.camera.position : this.rabbit.mesh.position);
            this.environment.update(delta);

            // Update physics world
            this.world.step(1 / 60, delta, 3);

            // Update and collect temporary coins
            this.tempCoins = this.tempCoins.filter(coin => {
                coin.update(delta);
                const targetPos = this.isVRMode ? this.camera.position : this.rabbit.mesh.position;
                if (!coin.collected && coin.checkCollision(targetPos)) {
                    coin.collect();
                    this.addScore(1);
                    this.audioSystem.playScoreSound();
                    return false;
                }
                return !coin.collected;
            });
        }

        // Always update particle system
        this.particleSystem.update(delta);

        this.renderer.render(this.scene, this.camera);
    }
}

// Start the game
new Game();
