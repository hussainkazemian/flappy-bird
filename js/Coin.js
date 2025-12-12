import * as THREE from 'three';

export class Coin {
    constructor(scene, position) {
        this.scene = scene;
        this.position = position.clone();
        this.collected = false;
        this.rotationSpeed = 3;
        this.floatSpeed = 2;
        this.floatAmount = 0.3;
        this.time = Math.random() * Math.PI * 2;

        this.createCoin();
    }

    createCoin() {
        this.mesh = new THREE.Group();

        // Main coin body
        const coinGeometry = new THREE.CylinderGeometry(0.5, 0.5, 0.1, 32);
        const coinMaterial = new THREE.MeshStandardMaterial({
            color: 0xFFD700,
            metalness: 0.8,
            roughness: 0.2,
            emissive: 0xFFD700,
            emissiveIntensity: 0.3
        });
        const coin = new THREE.Mesh(coinGeometry, coinMaterial);
        coin.rotation.z = Math.PI / 2;
        coin.castShadow = true;
        this.mesh.add(coin);

        // Add a star symbol on the coin
        const starShape = this.createStarShape();
        const starGeometry = new THREE.ExtrudeGeometry(starShape, {
            depth: 0.05,
            bevelEnabled: false
        });
        const starMaterial = new THREE.MeshStandardMaterial({
            color: 0xFFA500,
            metalness: 0.9,
            roughness: 0.1
        });
        const star = new THREE.Mesh(starGeometry, starMaterial);
        star.scale.setScalar(0.3);
        star.position.set(-0.025, 0, 0);
        star.rotation.y = Math.PI / 2;
        this.mesh.add(star);

        // Glow ring around coin
        const ringGeometry = new THREE.TorusGeometry(0.6, 0.05, 16, 32);
        const ringMaterial = new THREE.MeshBasicMaterial({
            color: 0xFFFF00,
            transparent: true,
            opacity: 0.4
        });
        const ring = new THREE.Mesh(ringGeometry, ringMaterial);
        ring.rotation.y = Math.PI / 2;
        this.mesh.add(ring);
        this.glowRing = ring;

        this.mesh.position.copy(this.position);
        this.scene.add(this.mesh);
    }

    createStarShape() {
        const shape = new THREE.Shape();
        const outerRadius = 0.4;
        const innerRadius = 0.2;
        const points = 5;

        for (let i = 0; i < points * 2; i++) {
            const radius = i % 2 === 0 ? outerRadius : innerRadius;
            const angle = (i * Math.PI) / points;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;

            if (i === 0) {
                shape.moveTo(x, y);
            } else {
                shape.lineTo(x, y);
            }
        }
        shape.closePath();

        return shape;
    }

    update(delta) {
        if (this.collected) return;

        // Rotate the coin
        this.mesh.rotation.y += this.rotationSpeed * delta;

        // Float up and down
        this.time += this.floatSpeed * delta;
        const floatOffset = Math.sin(this.time) * this.floatAmount;
        this.mesh.position.y = this.position.y + floatOffset;

        // Pulse the glow ring
        this.glowRing.scale.setScalar(1 + Math.sin(this.time * 2) * 0.1);
    }

    checkCollision(birdPosition) {
        if (this.collected) return false;

        const distance = this.mesh.position.distanceTo(birdPosition);
        return distance < 1.5; // Collection radius
    }

    collect() {
        this.collected = true;

        // Animate collection
        const startScale = this.mesh.scale.clone();
        const startTime = Date.now();
        const duration = 300;

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // Scale up and fade out
            const scale = 1 + progress * 2;
            this.mesh.scale.setScalar(scale);
            this.mesh.children.forEach(child => {
                if (child.material) {
                    child.material.opacity = 1 - progress;
                    child.material.transparent = true;
                }
            });

            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                this.remove();
            }
        };

        animate();
    }

    remove() {
        this.scene.remove(this.mesh);
        this.mesh.traverse((child) => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (Array.isArray(child.material)) {
                    child.material.forEach(m => m.dispose());
                } else {
                    child.material.dispose();
                }
            }
        });
    }

    getBoundingBox() {
        const box = new THREE.Box3();
        box.setFromCenterAndSize(
            this.mesh.position,
            new THREE.Vector3(1, 1, 1)
        );
        return box;
    }
}
