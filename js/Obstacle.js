import * as THREE from 'three';

export class Obstacle {
    constructor(scene, z, gapY, gapHeight, x = 0) {
        this.scene = scene;
        this.z = z;
        this.x = x;
        this.gapY = gapY;
        this.gapHeight = gapHeight;
        this.passed = false;

        this.meshes = [];
        this.boundingBoxes = [];

        this.createObstacle();
    }

    createObstacle() {
        const pipeRadius = 1.2;
        const pipeHeight = 20;

        // Create materials with gradient-like effect
        const pipeMaterial = new THREE.MeshStandardMaterial({
            color: 0x2ECC71,
            roughness: 0.3,
            metalness: 0.2
        });

        const pipeCapMaterial = new THREE.MeshStandardMaterial({
            color: 0x27AE60,
            roughness: 0.3,
            metalness: 0.2
        });

        // Bottom pipe
        const bottomPipeHeight = this.gapY - this.gapHeight / 2;
        if (bottomPipeHeight > 0) {
            const bottomPipe = this.createPipe(
                bottomPipeHeight,
                pipeRadius,
                pipeMaterial,
                pipeCapMaterial
            );
            bottomPipe.position.set(this.x, bottomPipeHeight / 2 - 5, this.z);
            this.scene.add(bottomPipe);
            this.meshes.push(bottomPipe);

            // Bounding box for bottom pipe
            const bottomBox = new THREE.Box3();
            bottomBox.setFromCenterAndSize(
                new THREE.Vector3(this.x, bottomPipeHeight / 2 - 5, this.z),
                new THREE.Vector3(pipeRadius * 2.5, bottomPipeHeight, pipeRadius * 2.5)
            );
            this.boundingBoxes.push(bottomBox);
        }

        // Top pipe
        const topPipeStart = this.gapY + this.gapHeight / 2;
        const topPipeHeight = pipeHeight - topPipeStart + 10;
        if (topPipeHeight > 0) {
            const topPipe = this.createPipe(
                topPipeHeight,
                pipeRadius,
                pipeMaterial,
                pipeCapMaterial
            );
            topPipe.position.set(this.x, topPipeStart + topPipeHeight / 2, this.z);
            topPipe.rotation.z = Math.PI; // Flip upside down
            this.scene.add(topPipe);
            this.meshes.push(topPipe);

            // Bounding box for top pipe
            const topBox = new THREE.Box3();
            topBox.setFromCenterAndSize(
                new THREE.Vector3(this.x, topPipeStart + topPipeHeight / 2, this.z),
                new THREE.Vector3(pipeRadius * 2.5, topPipeHeight, pipeRadius * 2.5)
            );
            this.boundingBoxes.push(topBox);
        }

        // Add decorative ring at gap edges
        this.addGapRings(pipeRadius);
    }

    createPipe(height, radius, material, capMaterial) {
        const group = new THREE.Group();

        // Main pipe body
        const pipeGeometry = new THREE.CylinderGeometry(radius, radius, height, 16);
        const pipe = new THREE.Mesh(pipeGeometry, material);
        pipe.castShadow = true;
        pipe.receiveShadow = true;
        group.add(pipe);

        // Pipe cap (lip at the opening)
        const capGeometry = new THREE.CylinderGeometry(
            radius * 1.3,
            radius * 1.3,
            0.5,
            16
        );
        const cap = new THREE.Mesh(capGeometry, capMaterial);
        cap.position.y = height / 2;
        cap.castShadow = true;
        group.add(cap);

        return group;
    }

    addGapRings(pipeRadius) {
        const ringGeometry = new THREE.TorusGeometry(pipeRadius * 1.3, 0.15, 8, 24);
        const ringMaterial = new THREE.MeshStandardMaterial({
            color: 0xF1C40F,
            roughness: 0.3,
            metalness: 0.5,
            emissive: 0xF1C40F,
            emissiveIntensity: 0.2
        });

        // Bottom ring
        const bottomRing = new THREE.Mesh(ringGeometry, ringMaterial);
        bottomRing.position.set(this.x, this.gapY - this.gapHeight / 2 - 5 + 0.3, this.z);
        bottomRing.rotation.x = Math.PI / 2;
        this.scene.add(bottomRing);
        this.meshes.push(bottomRing);

        // Top ring
        const topRing = new THREE.Mesh(ringGeometry, ringMaterial);
        topRing.position.set(this.x, this.gapY + this.gapHeight / 2 - 0.3, this.z);
        topRing.rotation.x = Math.PI / 2;
        this.scene.add(topRing);
        this.meshes.push(topRing);
    }

    checkCollision(birdBox) {
        for (const box of this.boundingBoxes) {
            if (birdBox.intersectsBox(box)) {
                return true;
            }
        }
        return false;
    }

    isPassed(birdZ) {
        return birdZ < this.z;
    }

    remove() {
        this.meshes.forEach(mesh => {
            this.scene.remove(mesh);
            if (mesh.geometry) mesh.geometry.dispose();
            if (mesh.material) {
                if (Array.isArray(mesh.material)) {
                    mesh.material.forEach(m => m.dispose());
                } else {
                    mesh.material.dispose();
                }
            }
        });
        this.meshes = [];
        this.boundingBoxes = [];
    }
}
