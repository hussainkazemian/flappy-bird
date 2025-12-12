import * as THREE from 'three';

export class ParticleSystem {
    constructor(scene) {
        this.scene = scene;
        this.particleSystems = [];
    }

    // Create bird trail effect
    createBirdTrail(position) {
        const particleCount = 3;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);
        const sizes = new Float32Array(particleCount);

        for (let i = 0; i < particleCount; i++) {
            const offset = (Math.random() - 0.5) * 0.3;
            positions[i * 3] = position.x + offset;
            positions[i * 3 + 1] = position.y + offset;
            positions[i * 3 + 2] = position.z + offset;

            // Golden yellow particles
            colors[i * 3] = 1.0;
            colors[i * 3 + 1] = 0.8 + Math.random() * 0.2;
            colors[i * 3 + 2] = 0.0;

            sizes[i] = 0.2 + Math.random() * 0.1;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

        const material = new THREE.PointsMaterial({
            size: 0.2,
            vertexColors: true,
            transparent: true,
            opacity: 0.6,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        const particles = new THREE.Points(geometry, material);
        this.scene.add(particles);

        this.particleSystems.push({
            mesh: particles,
            velocity: new THREE.Vector3(0, -0.5, 0.5),
            life: 1.0,
            maxLife: 1.0
        });
    }

    // Create explosion on collision
    createExplosion(position, color = 0xff0000) {
        const particleCount = 30;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);
        const velocities = [];

        const baseColor = new THREE.Color(color);

        for (let i = 0; i < particleCount; i++) {
            positions[i * 3] = position.x;
            positions[i * 3 + 1] = position.y;
            positions[i * 3 + 2] = position.z;

            // Random velocities in all directions
            const velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 10,
                (Math.random() - 0.5) * 10,
                (Math.random() - 0.5) * 10
            );
            velocities.push(velocity);

            colors[i * 3] = baseColor.r;
            colors[i * 3 + 1] = baseColor.g;
            colors[i * 3 + 2] = baseColor.b;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        const material = new THREE.PointsMaterial({
            size: 0.3,
            vertexColors: true,
            transparent: true,
            opacity: 1.0,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        const particles = new THREE.Points(geometry, material);
        this.scene.add(particles);

        this.particleSystems.push({
            mesh: particles,
            velocities: velocities,
            life: 2.0,
            maxLife: 2.0,
            isExplosion: true
        });
    }

    // Create score celebration effect
    createScoreEffect(position) {
        const particleCount = 20;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);

        for (let i = 0; i < particleCount; i++) {
            const angle = (i / particleCount) * Math.PI * 2;
            const radius = 1.5;

            positions[i * 3] = position.x + Math.cos(angle) * radius;
            positions[i * 3 + 1] = position.y + Math.sin(angle) * radius;
            positions[i * 3 + 2] = position.z;

            // Rainbow colors
            const hue = i / particleCount;
            const color = new THREE.Color().setHSL(hue, 1.0, 0.6);
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        const material = new THREE.PointsMaterial({
            size: 0.4,
            vertexColors: true,
            transparent: true,
            opacity: 1.0,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        const particles = new THREE.Points(geometry, material);
        this.scene.add(particles);

        this.particleSystems.push({
            mesh: particles,
            life: 1.5,
            maxLife: 1.5,
            isScore: true,
            startPos: position.clone()
        });
    }

    // Create teleport effect
    createTeleportEffect(position) {
        const particleCount = 50;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);

        for (let i = 0; i < particleCount; i++) {
            const angle = (i / particleCount) * Math.PI * 2;
            const radius = Math.random() * 2;
            const height = (Math.random() - 0.5) * 4;

            positions[i * 3] = position.x + Math.cos(angle) * radius;
            positions[i * 3 + 1] = position.y + height;
            positions[i * 3 + 2] = position.z + Math.sin(angle) * radius;

            // Cyan/blue colors for teleport
            colors[i * 3] = 0.0;
            colors[i * 3 + 1] = 0.8;
            colors[i * 3 + 2] = 1.0;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        const material = new THREE.PointsMaterial({
            size: 0.3,
            vertexColors: true,
            transparent: true,
            opacity: 1.0,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        const particles = new THREE.Points(geometry, material);
        this.scene.add(particles);

        this.particleSystems.push({
            mesh: particles,
            life: 1.0,
            maxLife: 1.0,
            isTeleport: true,
            centerPos: position.clone()
        });
    }

    update(delta) {
        // Update all particle systems
        this.particleSystems = this.particleSystems.filter(system => {
            system.life -= delta;

            if (system.life <= 0) {
                this.scene.remove(system.mesh);
                system.mesh.geometry.dispose();
                system.mesh.material.dispose();
                return false;
            }

            const lifeRatio = system.life / system.maxLife;
            system.mesh.material.opacity = lifeRatio;

            // Update positions based on system type
            if (system.isExplosion) {
                const positions = system.mesh.geometry.attributes.position.array;
                for (let i = 0; i < system.velocities.length; i++) {
                    positions[i * 3] += system.velocities[i].x * delta;
                    positions[i * 3 + 1] += system.velocities[i].y * delta;
                    positions[i * 3 + 2] += system.velocities[i].z * delta;

                    // Apply gravity
                    system.velocities[i].y -= 20 * delta;
                }
                system.mesh.geometry.attributes.position.needsUpdate = true;
            } else if (system.isScore) {
                const positions = system.mesh.geometry.attributes.position.array;
                for (let i = 0; i < positions.length / 3; i++) {
                    positions[i * 3 + 1] += 3 * delta; // Rise up
                }
                system.mesh.geometry.attributes.position.needsUpdate = true;
                system.mesh.rotation.z += 2 * delta; // Rotate
            } else if (system.isTeleport) {
                const positions = system.mesh.geometry.attributes.position.array;
                for (let i = 0; i < positions.length / 3; i++) {
                    const angle = (i / (positions.length / 3)) * Math.PI * 2 + system.life * 5;
                    const radius = 2 * (1 - lifeRatio);

                    positions[i * 3] = system.centerPos.x + Math.cos(angle) * radius;
                    positions[i * 3 + 1] += 2 * delta;
                    positions[i * 3 + 2] = system.centerPos.z + Math.sin(angle) * radius;
                }
                system.mesh.geometry.attributes.position.needsUpdate = true;
            } else if (system.velocity) {
                // Regular trail particles
                system.mesh.position.add(system.velocity.clone().multiplyScalar(delta));
            }

            return true;
        });
    }

    clear() {
        this.particleSystems.forEach(system => {
            this.scene.remove(system.mesh);
            system.mesh.geometry.dispose();
            system.mesh.material.dispose();
        });
        this.particleSystems = [];
    }
}
