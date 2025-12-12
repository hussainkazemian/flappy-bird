import * as THREE from 'three';

export class Environment {
    constructor(scene, theme = 'city') {
        this.scene = scene;
        this.theme = theme; // 'city' or 'forest'
        this.clouds = [];
        this.groundTiles = [];
        this.trees = [];
        this.mountains = [];
        this.buildings = [];

        this.createGround();
        this.createMountains(); // NEW: 3D mountains for depth

        if (this.theme === 'city') {
            this.createBuildings(); // City theme: buildings
        } else {
            this.createForestElements(); // Forest theme: more trees, rocks
        }

        this.createClouds();
        this.createSun();
        this.createTrees();
    }

    createGround() {
        // Create multiple ground tiles for infinite scrolling effect
        const groundGeometry = new THREE.PlaneGeometry(100, 200);
        const groundColor = this.theme === 'city' ? 0x7CBA5D : 0x4A7C3A; // Darker green for forest
        const groundMaterial = new THREE.MeshStandardMaterial({
            color: groundColor,
            roughness: 0.8,
            metalness: 0
        });

        for (let i = 0; i < 5; i++) {
            const ground = new THREE.Mesh(groundGeometry, groundMaterial);
            ground.rotation.x = -Math.PI / 2;
            ground.position.y = -5;
            ground.position.z = -i * 200;
            ground.receiveShadow = true;
            this.scene.add(ground);
            this.groundTiles.push(ground);
        }

        // Add grass texture effect with small bumps
        this.addGrassDetails();
    }

    addGrassDetails() {
        const grassGeometry = new THREE.ConeGeometry(0.1, 0.3, 4);
        const grassMaterial = new THREE.MeshStandardMaterial({
            color: 0x5DA34A,
            roughness: 1
        });

        // Create instanced grass
        const grassCount = 500;
        const grassMesh = new THREE.InstancedMesh(grassGeometry, grassMaterial, grassCount);

        const dummy = new THREE.Object3D();
        for (let i = 0; i < grassCount; i++) {
            dummy.position.set(
                (Math.random() - 0.5) * 80,
                -4.85,
                -Math.random() * 200
            );
            dummy.scale.setScalar(0.5 + Math.random() * 0.5);
            dummy.updateMatrix();
            grassMesh.setMatrixAt(i, dummy.matrix);
        }

        this.scene.add(grassMesh);
    }

    createClouds() {
        const cloudCount = 20;

        for (let i = 0; i < cloudCount; i++) {
            const cloud = this.createCloud();
            cloud.position.set(
                (Math.random() - 0.5) * 60,
                10 + Math.random() * 15,
                -Math.random() * 300
            );
            cloud.scale.setScalar(0.5 + Math.random() * 1.5);
            this.scene.add(cloud);
            this.clouds.push(cloud);
        }
    }

    createCloud() {
        const cloud = new THREE.Group();

        const cloudMaterial = new THREE.MeshStandardMaterial({
            color: 0xFFFFFF,
            roughness: 1,
            metalness: 0,
            transparent: true,
            opacity: 0.9
        });

        // Create cloud puffs
        const puffCount = 5 + Math.floor(Math.random() * 4);
        for (let i = 0; i < puffCount; i++) {
            const puffGeometry = new THREE.SphereGeometry(
                1 + Math.random() * 0.5,
                8,
                8
            );
            const puff = new THREE.Mesh(puffGeometry, cloudMaterial);
            puff.position.set(
                (Math.random() - 0.5) * 3,
                (Math.random() - 0.5) * 0.5,
                (Math.random() - 0.5) * 2
            );
            cloud.add(puff);
        }

        return cloud;
    }

    createSun() {
        const sunGeometry = new THREE.SphereGeometry(5, 32, 32);
        const sunMaterial = new THREE.MeshBasicMaterial({
            color: 0xFFFF00
        });
        const sun = new THREE.Mesh(sunGeometry, sunMaterial);
        sun.position.set(30, 40, -50);
        this.scene.add(sun);

        // Sun glow
        const glowGeometry = new THREE.SphereGeometry(7, 32, 32);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: 0xFFFF88,
            transparent: true,
            opacity: 0.3
        });
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        glow.position.copy(sun.position);
        this.scene.add(glow);

        this.sun = sun;
        this.sunGlow = glow;
    }

    createForestElements() {
        // Dense forest with rocks and bushes
        const rockMaterial = new THREE.MeshStandardMaterial({
            color: 0x696969,
            roughness: 0.9,
            flatShading: true
        });

        // Add rocks scattered around
        for (let side = -1; side <= 1; side += 2) {
            for (let i = 0; i < 15; i++) {
                const rockSize = 1 + Math.random() * 2;
                const rockGeometry = new THREE.DodecahedronGeometry(rockSize, 0);
                const rock = new THREE.Mesh(rockGeometry, rockMaterial);

                rock.position.set(
                    side * (18 + Math.random() * 15),
                    -5 + rockSize / 2,
                    -i * 40 - Math.random() * 20
                );
                rock.rotation.set(
                    Math.random() * Math.PI,
                    Math.random() * Math.PI,
                    Math.random() * Math.PI
                );
                rock.castShadow = true;
                this.scene.add(rock);
                this.buildings.push(rock); // Reuse buildings array for forest elements
            }
        }

        // Add bushes
        const bushMaterial = new THREE.MeshStandardMaterial({
            color: 0x2D5016,
            roughness: 0.9
        });

        for (let side = -1; side <= 1; side += 2) {
            for (let i = 0; i < 20; i++) {
                const bushGeometry = new THREE.SphereGeometry(0.8 + Math.random() * 0.5, 8, 8);
                const bush = new THREE.Mesh(bushGeometry, bushMaterial);

                bush.position.set(
                    side * (16 + Math.random() * 18),
                    -4.5,
                    -i * 30 - Math.random() * 15
                );
                bush.scale.y = 0.6;
                bush.castShadow = true;
                this.scene.add(bush);
                this.buildings.push(bush);
            }
        }
    }

    createTrees() {
        // Create trees on both sides (more in forest theme)
        const treeCount = this.theme === 'forest' ? 50 : 30;
        for (let side = -1; side <= 1; side += 2) {
            for (let i = 0; i < treeCount; i++) {
                const tree = this.createTree();
                tree.position.set(
                    side * (15 + Math.random() * 20),
                    -5,
                    -i * 15 - Math.random() * 10
                );
                tree.scale.setScalar(0.8 + Math.random() * 0.6);
                this.scene.add(tree);
                this.trees.push(tree);
            }
        }
    }

    createTree() {
        const tree = new THREE.Group();

        // Trunk
        const trunkGeometry = new THREE.CylinderGeometry(0.3, 0.5, 3, 8);
        const trunkMaterial = new THREE.MeshStandardMaterial({
            color: 0x8B4513,
            roughness: 0.9
        });
        const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
        trunk.position.y = 1.5;
        trunk.castShadow = true;
        tree.add(trunk);

        // Foliage (multiple layers)
        const foliageColor = this.theme === 'forest' ? 0x1B5E20 : 0x228B22; // Darker for forest
        const foliageMaterial = new THREE.MeshStandardMaterial({
            color: foliageColor,
            roughness: 0.8
        });

        for (let i = 0; i < 3; i++) {
            const foliageGeometry = new THREE.ConeGeometry(
                2 - i * 0.4,
                2.5 - i * 0.3,
                8
            );
            const foliage = new THREE.Mesh(foliageGeometry, foliageMaterial);
            foliage.position.y = 3.5 + i * 1.2;
            foliage.castShadow = true;
            tree.add(foliage);
        }

        return tree;
    }

    createMountains() {
        // Create distant mountains for 3D depth (like Bike Blast)
        const mountainColor = this.theme === 'forest' ? 0x4A6741 : 0x6B8E98; // Green mountains for forest
        const mountainMaterial = new THREE.MeshStandardMaterial({
            color: mountainColor,
            roughness: 0.9,
            flatShading: true
        });

        // Left side mountains
        for (let i = 0; i < 10; i++) {
            const height = 20 + Math.random() * 30;
            const width = 15 + Math.random() * 10;
            const mountainGeometry = new THREE.ConeGeometry(width, height, 4);
            const mountain = new THREE.Mesh(mountainGeometry, mountainMaterial);

            mountain.position.set(
                -40 - Math.random() * 20,
                height / 2 - 5,
                -i * 80 - Math.random() * 40
            );
            mountain.rotation.y = Math.random() * Math.PI;
            mountain.castShadow = true;
            this.scene.add(mountain);
            this.mountains.push(mountain);
        }

        // Right side mountains
        for (let i = 0; i < 10; i++) {
            const height = 20 + Math.random() * 30;
            const width = 15 + Math.random() * 10;
            const mountainGeometry = new THREE.ConeGeometry(width, height, 4);
            const mountain = new THREE.Mesh(mountainGeometry, mountainMaterial);

            mountain.position.set(
                40 + Math.random() * 20,
                height / 2 - 5,
                -i * 80 - Math.random() * 40
            );
            mountain.rotation.y = Math.random() * Math.PI;
            mountain.castShadow = true;
            this.scene.add(mountain);
            this.mountains.push(mountain);
        }

        // Distant background mountains (darker, for depth)
        const distantColor = this.theme === 'forest' ? 0x2F4538 : 0x4A6670;
        const distantMountainMaterial = new THREE.MeshStandardMaterial({
            color: distantColor,
            roughness: 1,
            flatShading: true
        });

        for (let i = 0; i < 8; i++) {
            const height = 40 + Math.random() * 40;
            const width = 25 + Math.random() * 15;
            const mountainGeometry = new THREE.ConeGeometry(width, height, 4);
            const mountain = new THREE.Mesh(mountainGeometry, distantMountainMaterial);

            const side = Math.random() > 0.5 ? 1 : -1;
            mountain.position.set(
                side * (70 + Math.random() * 30),
                height / 2 - 5,
                -i * 100 - Math.random() * 50
            );
            mountain.rotation.y = Math.random() * Math.PI;
            this.scene.add(mountain);
            this.mountains.push(mountain);
        }
    }

    createBuildings() {
        // Create simple 3D buildings/landmarks like Bike Blast
        const buildingColors = [0xE74C3C, 0x3498DB, 0xF39C12, 0x9B59B6, 0x1ABC9C];

        for (let side = -1; side <= 1; side += 2) {
            for (let i = 0; i < 8; i++) {
                const building = new THREE.Group();

                // Main building body
                const width = 2 + Math.random() * 2;
                const height = 5 + Math.random() * 10;
                const depth = 2 + Math.random() * 2;

                const bodyGeometry = new THREE.BoxGeometry(width, height, depth);
                const bodyMaterial = new THREE.MeshStandardMaterial({
                    color: buildingColors[Math.floor(Math.random() * buildingColors.length)],
                    roughness: 0.7
                });
                const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
                body.position.y = height / 2 - 5;
                body.castShadow = true;
                building.add(body);

                // Roof
                const roofGeometry = new THREE.ConeGeometry(width * 0.7, 2, 4);
                const roofMaterial = new THREE.MeshStandardMaterial({
                    color: 0x8B4513,
                    roughness: 0.8
                });
                const roof = new THREE.Mesh(roofGeometry, roofMaterial);
                roof.position.y = height - 5 + 1;
                roof.rotation.y = Math.PI / 4;
                building.add(roof);

                // Windows (small cubes)
                const windowMaterial = new THREE.MeshStandardMaterial({
                    color: 0xFFFFAA,
                    emissive: 0xFFFF00,
                    emissiveIntensity: 0.3
                });

                const windowCount = Math.floor(height / 2);
                for (let w = 0; w < windowCount; w++) {
                    const windowGeometry = new THREE.BoxGeometry(0.3, 0.4, 0.1);
                    const window1 = new THREE.Mesh(windowGeometry, windowMaterial);
                    window1.position.set(width / 3, -5 + w * 2 + 1, depth / 2 + 0.05);
                    building.add(window1);

                    const window2 = new THREE.Mesh(windowGeometry, windowMaterial);
                    window2.position.set(-width / 3, -5 + w * 2 + 1, depth / 2 + 0.05);
                    building.add(window2);
                }

                building.position.set(
                    side * (20 + Math.random() * 10),
                    0,
                    -i * 60 - Math.random() * 30
                );

                this.scene.add(building);
                this.buildings.push(building);
            }
        }
    }

    changeTheme(newTheme) {
        if (this.theme === newTheme) return;

        this.theme = newTheme;

        // Update ground color
        const groundColor = this.theme === 'city' ? 0x7CBA5D : 0x4A7C3A;
        this.groundTiles.forEach(tile => {
            tile.material.color.setHex(groundColor);
        });

        // Clear old buildings/forest elements
        this.buildings.forEach(obj => {
            this.scene.remove(obj);
        });
        this.buildings = [];

        // Create new theme elements
        if (this.theme === 'city') {
            this.createBuildings();
        } else {
            this.createForestElements();
        }

        // Update mountain colors
        const mountainColor = this.theme === 'forest' ? 0x4A6741 : 0x6B8E98;
        this.mountains.forEach((mountain, index) => {
            if (index < 20) { // First 20 are close mountains
                mountain.material.color.setHex(mountainColor);
            } else { // Rest are distant
                const distantColor = this.theme === 'forest' ? 0x2F4538 : 0x4A6670;
                mountain.material.color.setHex(distantColor);
            }
        });
    }

    update(delta, birdZ) {
        // Update sun position to follow the bird
        this.sun.position.z = birdZ - 50;
        this.sunGlow.position.z = birdZ - 50;

        // Recycle clouds that are behind
        this.clouds.forEach(cloud => {
            if (cloud.position.z > birdZ + 50) {
                cloud.position.z = birdZ - 250 - Math.random() * 50;
                cloud.position.x = (Math.random() - 0.5) * 60;
            }
        });

        // Recycle ground tiles
        this.groundTiles.forEach(tile => {
            if (tile.position.z > birdZ + 100) {
                tile.position.z -= 1000;
            }
        });

        // Recycle trees
        this.trees.forEach(tree => {
            if (tree.position.z > birdZ + 30) {
                tree.position.z = birdZ - 400 - Math.random() * 50;
            }
        });

        // Recycle mountains
        this.mountains.forEach(mountain => {
            if (mountain.position.z > birdZ + 100) {
                mountain.position.z = birdZ - 800 - Math.random() * 100;
            }
        });

        // Recycle buildings
        this.buildings.forEach(building => {
            if (building.position.z > birdZ + 50) {
                building.position.z = birdZ - 500 - Math.random() * 50;
            }
        });
    }
}
