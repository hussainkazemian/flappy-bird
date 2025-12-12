import * as THREE from 'three';
import { Coin } from './Coin.js';

export class CoinManager {
    constructor(scene) {
        this.scene = scene;
        this.coins = [];
        this.coinSpacing = 10; // Closer spacing for more coins
        this.nextCoinZ = -20;
    }

    generateInitialCoins() {
        for (let i = 0; i < 10; i++) {
            this.createCoinGroup(this.nextCoinZ);
            this.nextCoinZ -= this.coinSpacing;
        }
    }

    createCoinGroup(z) {
        // Random patterns for coins
        const patterns = [
            'line',      // Straight line
            'wave',      // Wave pattern
            'circle',    // Circle
            'zigzag',    // Zigzag
            'vertical',  // Vertical line
            'scattered', // Scattered around
            'diagonal',  // Diagonal line
        ];

        const pattern = patterns[Math.floor(Math.random() * patterns.length)];
        const coinsInGroup = 3 + Math.floor(Math.random() * 4); // 3-6 coins per group
        const baseX = (Math.random() - 0.5) * 8; // Random X offset (wider spread)
        const baseY = 3 + Math.random() * 5; // Height between 3-8

        for (let i = 0; i < coinsInGroup; i++) {
            let position = new THREE.Vector3();

            switch (pattern) {
                case 'line':
                    // Horizontal line
                    position.set(
                        baseX + (i - coinsInGroup / 2) * 1.5,
                        baseY,
                        z
                    );
                    break;

                case 'wave':
                    // Wave pattern
                    const waveX = baseX + (i - coinsInGroup / 2) * 1.5;
                    const waveY = baseY + Math.sin(i * 0.8) * 2;
                    position.set(waveX, waveY, z);
                    break;

                case 'circle':
                    // Circular pattern
                    const angle = (i / coinsInGroup) * Math.PI * 2;
                    const radius = 2;
                    position.set(
                        baseX + Math.cos(angle) * radius,
                        baseY + Math.sin(angle) * radius,
                        z
                    );
                    break;

                case 'zigzag':
                    // Zigzag pattern
                    const zigX = baseX + (i % 2 === 0 ? -1.5 : 1.5);
                    const zigY = baseY + i * 0.8;
                    position.set(zigX, zigY, z);
                    break;

                case 'vertical':
                    // Vertical line
                    position.set(
                        baseX,
                        baseY + (i - coinsInGroup / 2) * 1.2,
                        z
                    );
                    break;

                case 'scattered':
                    // Random scattered positions
                    position.set(
                        baseX + (Math.random() - 0.5) * 6,
                        baseY + (Math.random() - 0.5) * 4,
                        z + (Math.random() - 0.5) * 3
                    );
                    break;

                case 'diagonal':
                    // Diagonal line
                    const diagOffset = (i - coinsInGroup / 2);
                    position.set(
                        baseX + diagOffset * 1.5,
                        baseY + diagOffset * 1,
                        z
                    );
                    break;
            }

            const coin = new Coin(this.scene, position);
            this.coins.push(coin);
        }
    }

    update(delta, birdZ, birdPosition) {
        // Generate new coins ahead
        while (this.nextCoinZ > birdZ - 100) {
            this.createCoinGroup(this.nextCoinZ);
            this.nextCoinZ -= this.coinSpacing;
        }

        // Update existing coins
        this.coins.forEach(coin => coin.update(delta));

        // Remove coins that are far behind
        this.coins = this.coins.filter(coin => {
            if (coin.mesh && coin.mesh.position.z > birdZ + 30) {
                coin.remove();
                return false;
            }
            return true;
        });

        return null;
    }

    checkCollisions(birdPosition) {
        let collectedCoins = [];

        this.coins.forEach(coin => {
            if (!coin.collected && coin.checkCollision(birdPosition)) {
                coin.collect();
                collectedCoins.push(coin);
            }
        });

        return collectedCoins.length;
    }

    reset() {
        // Remove all coins
        this.coins.forEach(coin => coin.remove());
        this.coins = [];
        this.nextCoinZ = -20;

        // Regenerate initial coins
        this.generateInitialCoins();
    }

    getCoins() {
        return this.coins;
    }
}
