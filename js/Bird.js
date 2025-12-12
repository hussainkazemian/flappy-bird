import * as THREE from 'three';

export class Bird {
    constructor(scene) {
        this.scene = scene;
        this.velocity = new THREE.Vector3(0, 0, -15); // Forward speed
        this.gravity = -30; // Increased gravity for better feel
        this.jumpForce = 12; // Increased jump force
        this.horizontalSpeed = 10; // Increased horizontal speed
        this.maxVelocityY = 15; // Max fall/rise speed
        this.drag = 0.98; // Air resistance

        this.moveLeft = false;
        this.moveRight = false;
        this.dive = false;

        this.wingAngle = 0;
        this.wingSpeed = 15;

        this.createBird();
    }

    createBird() {
        this.mesh = new THREE.Group();

        // Body
        const bodyGeometry = new THREE.SphereGeometry(0.5, 16, 16);
        bodyGeometry.scale(1.2, 0.9, 1);
        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: 0xFFD700,
            roughness: 0.4,
            metalness: 0.1
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.castShadow = true;
        this.mesh.add(body);

        // Head
        const headGeometry = new THREE.SphereGeometry(0.35, 16, 16);
        const headMaterial = new THREE.MeshStandardMaterial({
            color: 0xFFD700,
            roughness: 0.4,
            metalness: 0.1
        });
        const head = new THREE.Mesh(headGeometry, headMaterial);
        head.position.set(0, 0.3, -0.4);
        head.castShadow = true;
        this.mesh.add(head);

        // Beak
        const beakGeometry = new THREE.ConeGeometry(0.12, 0.4, 8);
        const beakMaterial = new THREE.MeshStandardMaterial({
            color: 0xFF6B00,
            roughness: 0.3
        });
        const beak = new THREE.Mesh(beakGeometry, beakMaterial);
        beak.rotation.x = -Math.PI / 2;
        beak.position.set(0, 0.3, -0.8);
        this.mesh.add(beak);

        // Eyes
        const eyeGeometry = new THREE.SphereGeometry(0.1, 8, 8);
        const eyeMaterial = new THREE.MeshStandardMaterial({ color: 0x000000 });
        const pupilGeometry = new THREE.SphereGeometry(0.05, 8, 8);
        const pupilMaterial = new THREE.MeshStandardMaterial({ color: 0xFFFFFF });

        // Left eye
        const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
        leftEye.position.set(-0.2, 0.4, -0.6);
        this.mesh.add(leftEye);

        const leftPupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
        leftPupil.position.set(-0.22, 0.42, -0.68);
        this.mesh.add(leftPupil);

        // Right eye
        const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
        rightEye.position.set(0.2, 0.4, -0.6);
        this.mesh.add(rightEye);

        const rightPupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
        rightPupil.position.set(0.22, 0.42, -0.68);
        this.mesh.add(rightPupil);

        // Wings
        this.leftWing = this.createWing();
        this.leftWing.position.set(-0.5, 0, 0);
        this.mesh.add(this.leftWing);

        this.rightWing = this.createWing();
        this.rightWing.position.set(0.5, 0, 0);
        this.rightWing.scale.x = -1;
        this.mesh.add(this.rightWing);

        // Tail
        const tailGeometry = new THREE.ConeGeometry(0.2, 0.5, 8);
        const tailMaterial = new THREE.MeshStandardMaterial({
            color: 0xFFA500,
            roughness: 0.4
        });
        const tail = new THREE.Mesh(tailGeometry, tailMaterial);
        tail.rotation.x = Math.PI / 2;
        tail.position.set(0, 0, 0.6);
        this.mesh.add(tail);

        // Position bird
        this.mesh.position.set(0, 5, 0);
        this.scene.add(this.mesh);
    }

    createWing() {
        const wing = new THREE.Group();

        const wingGeometry = new THREE.BoxGeometry(0.8, 0.1, 0.4);
        const wingMaterial = new THREE.MeshStandardMaterial({
            color: 0xFFA500,
            roughness: 0.4
        });
        const wingMesh = new THREE.Mesh(wingGeometry, wingMaterial);
        wingMesh.position.set(-0.3, 0, 0);
        wingMesh.castShadow = true;
        wing.add(wingMesh);

        return wing;
    }

    jump() {
        // Limit jump if already moving up too fast
        if (this.velocity.y < 8) {
            this.velocity.y = this.jumpForce;
        }
    }

    update(delta) {
        // Apply gravity
        this.velocity.y += this.gravity * delta;

        // Apply dive with extra downward force
        if (this.dive) {
            this.velocity.y -= 20 * delta;
        }

        // Clamp vertical velocity
        this.velocity.y = THREE.MathUtils.clamp(this.velocity.y, -this.maxVelocityY, this.maxVelocityY);

        // Apply drag to vertical velocity
        this.velocity.y *= this.drag;

        // Horizontal movement with acceleration
        const horizontalAccel = 30 * delta;
        if (this.moveLeft) {
            this.mesh.position.x -= this.horizontalSpeed * delta;
        }
        if (this.moveRight) {
            this.mesh.position.x += this.horizontalSpeed * delta;
        }

        // Clamp horizontal position (wider movement)
        this.mesh.position.x = THREE.MathUtils.clamp(this.mesh.position.x, -12, 12);

        // Update position
        this.mesh.position.y += this.velocity.y * delta;
        this.mesh.position.z += this.velocity.z * delta;

        // Rotate bird based on velocity (more pronounced)
        const targetRotationX = THREE.MathUtils.clamp(this.velocity.y * 0.08, -0.8, 0.8);
        this.mesh.rotation.x = THREE.MathUtils.lerp(this.mesh.rotation.x, targetRotationX, 0.15);

        // Slight roll when moving horizontally
        const targetRotationZ = (this.moveLeft ? 0.2 : 0) + (this.moveRight ? -0.2 : 0);
        this.mesh.rotation.z = THREE.MathUtils.lerp(this.mesh.rotation.z, targetRotationZ, 0.1);

        // Animate wings (faster when jumping or diving)
        const wingSpeedMultiplier = (Math.abs(this.velocity.y) > 5) ? 2 : 1;
        this.wingAngle += this.wingSpeed * delta * wingSpeedMultiplier;
        const wingFlap = Math.sin(this.wingAngle) * 0.6;
        this.leftWing.rotation.z = wingFlap;
        this.rightWing.rotation.z = -wingFlap;
    }

    getBoundingBox() {
        const box = new THREE.Box3();
        box.setFromCenterAndSize(
            this.mesh.position,
            new THREE.Vector3(1.2, 1, 1.5)
        );
        return box;
    }

    reset() {
        this.mesh.position.set(0, 5, 0);
        this.mesh.rotation.set(0, 0, 0);
        this.velocity.set(0, 0, -15);
        this.moveLeft = false;
        this.moveRight = false;
        this.dive = false;
    }
}
