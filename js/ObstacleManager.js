import * as THREE from 'three';
import { Obstacle } from './Obstacle.js';

export class ObstacleManager {
    constructor(scene) {
        this.scene = scene;
        this.obstacles = [];
        this.obstacleSpacing = 20;
        this.nextObstacleZ = -30;
        this.maxObstacles = 10;

        // Pre-generate some obstacles
        this.generateInitialObstacles();
    }

    generateInitialObstacles() {
        for (let i = 0; i < 5; i++) {
            this.createObstacle(this.nextObstacleZ);
            this.nextObstacleZ -= this.obstacleSpacing;
        }
    }

    createObstacle(z) {
        const gapHeight = 5 + Math.random() * 2; // Random gap size
        const gapY = 2 + Math.random() * 6; // Random gap position
        const obstacleX = (Math.random() - 0.5) * 8; // Random X position

        const obstacle = new Obstacle(this.scene, z, gapY, gapHeight, obstacleX);
        this.obstacles.push(obstacle);
    }

    update(delta, birdZ) {
        // Generate new obstacles ahead
        while (this.nextObstacleZ > birdZ - 100) {
            this.createObstacle(this.nextObstacleZ);
            this.nextObstacleZ -= this.obstacleSpacing;
        }

        // Remove obstacles behind the bird
        this.obstacles = this.obstacles.filter(obstacle => {
            if (obstacle.z > birdZ + 30) {
                obstacle.remove();
                return false;
            }
            return true;
        });
    }

    getObstacles() {
        return this.obstacles;
    }

    reset() {
        // Remove all obstacles
        this.obstacles.forEach(obstacle => obstacle.remove());
        this.obstacles = [];
        this.nextObstacleZ = -30;
        this.obstacleSpacing = 20; // Reset spacing

        // Regenerate initial obstacles
        this.generateInitialObstacles();
    }

    increaseSpeed() {
        // Make obstacles appear more frequently (closer together)
        this.obstacleSpacing = Math.max(15, this.obstacleSpacing - 3);
    }
}
