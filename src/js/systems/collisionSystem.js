import { System, Transform, Velocity, Renderer, Health, EnemyAI, Player, Bullet, Obstacle, Particle, Explosion, QuadTree, CircleCollider } from '../ecs/index.js';

export class CollisionSystem extends System {
    constructor() {
        super();
        this.quadTree = null;
    }

    initQuadTree(width, height) {
        this.quadTree = new QuadTree(
            { x: 0, y: 0, width: width, height: height },
            10, 4
        );
    }

    update(dt) {
        this.quadTree?.clear();
        
        const player = this.getPlayerEntity();
        if (!player) return;
        
        const playerTransform = player.getComponent(Transform);
        const playerRenderer = player.getComponent(Renderer);
        const playerHealth = player.getComponent(Health);
        const playerComponent = player.getComponent(Player);
        
        this.insertIntoQuadTree();
        
        this.handleEnemyPlayerCollisions(player, playerTransform, playerRenderer);
        this.handleBulletEnemyCollisions();
        this.handleBulletPlayerCollisions(player, playerTransform, playerRenderer, playerHealth, playerComponent);
        this.handleEnemyObstacleCollisions();
    }

    getPlayerEntity() {
        const entities = this.getEntitiesWithComponents(Transform, Player);
        return entities.length > 0 ? entities[0] : null;
    }

    insertIntoQuadTree() {
        if (!this.quadTree) return;
        
        const enemies = this.getEntitiesWithComponents(Transform, EnemyAI, Renderer, Health);
        for (const enemy of enemies) {
            const transform = enemy.getComponent(Transform);
            const renderer = enemy.getComponent(Renderer);
            const collider = new CircleCollider(transform.x, transform.y, renderer.radius, enemy);
            this.quadTree.insert(collider.getRect());
        }
    }

    handleEnemyPlayerCollisions(player, playerTransform, playerRenderer) {
        const enemies = this.getEntitiesWithComponents(Transform, EnemyAI, Renderer, Health);
        
        for (const enemy of enemies) {
            const enemyTransform = enemy.getComponent(Transform);
            const enemyRenderer = enemy.getComponent(Renderer);
            
            const dist = Math.hypot(
                enemyTransform.x - playerTransform.x,
                enemyTransform.y - playerTransform.y
            );
            
            if (dist < enemyRenderer.radius + playerRenderer.radius) {
                const playerComponent = player.getComponent(Player);
                if (Math.random() >= playerComponent.dodge) {
                    const actualDamage = Math.max(1, 0.8 - playerComponent.armor * 0.3);
                    const playerHealth = player.getComponent(Health);
                    playerHealth.takeDamage(actualDamage);
                    this.world.setResource('screenShake', 12);
                    const audio = this.world.getResource('audioManager');
                    audio?.hit();
                }
            }
        }
    }

    handleBulletEnemyCollisions() {
        const bullets = this.getEntitiesWithComponents(Transform, Bullet, Renderer);
        const allEnemies = this.getEntitiesWithComponents(Transform, EnemyAI, Renderer, Health);
        
        const bulletsToRemove = new Set();
        const enemiesToRemove = new Set();
        
        const enemyMap = new Map();
        allEnemies.forEach(enemy => {
            const transform = enemy.getComponent(Transform);
            const renderer = enemy.getComponent(Renderer);
            const collider = new CircleCollider(transform.x, transform.y, renderer.radius, enemy);
            
            if (this.quadTree) {
                const rect = collider.getRect();
                const nearbyRects = this.quadTree.retrieve(rect);
                nearbyRects.forEach(rect => {
                    enemyMap.set(enemy.id, enemy);
                });
            } else {
                enemyMap.set(enemy.id, enemy);
            }
        });
        
        const nearbyEnemies = Array.from(enemyMap.values());
        
        for (const bullet of bullets) {
            if (bullet.getComponent(Bullet).isEnemy) continue;
            
            const bulletTransform = bullet.getComponent(Transform);
            const bulletComp = bullet.getComponent(Bullet);
            const bulletRenderer = bullet.getComponent(Renderer);
            
            const bulletRect = {
                x: bulletTransform.x - bulletComp.radius,
                y: bulletTransform.y - bulletComp.radius,
                width: bulletComp.radius * 2,
                height: bulletComp.radius * 2
            };
            
            let potentialTargets = nearbyEnemies;
            if (this.quadTree) {
                const rectResults = this.quadTree.retrieve(bulletRect);
            }
            
            for (const enemy of potentialTargets) {
                if (enemiesToRemove.has(enemy.id)) continue;
                
                const enemyTransform = enemy.getComponent(Transform);
                const enemyRenderer = enemy.getComponent(Renderer);
                const enemyHealth = enemy.getComponent(Health);
                
                const dx = bulletTransform.x - enemyTransform.x;
                const dy = bulletTransform.y - enemyTransform.y;
                const distSq = dx * dx + dy * dy;
                const minDist = enemyRenderer.radius + bulletComp.radius;
                
                if (distSq < minDist * minDist) {
                    const weapon = bulletComp.weapon;
                    
                    if (weapon?.type === 'aoe') {
                        this.createExplosion(bulletTransform.x, bulletTransform.y, weapon);
                        this.spawnParticles(bulletTransform.x, bulletTransform.y, 'rgb(255,100,0)', 20);
                        this.world.setResource('screenShake', 10);
                        bulletsToRemove.add(bullet.id);
                        break;
                    } else if (weapon?.type === 'pierce') {
                        if (!bulletComp.hitList.has(enemy.id)) {
                            this.applyDamageToEnemy(enemy, bulletComp.damage, enemyHealth, enemyRenderer);
                            bulletComp.hitList.add(enemy.id);
                            this.spawnParticles(enemyTransform.x, enemyTransform.y, weapon.color, 5);
                        }
                    } else {
                        this.applyDamageToEnemy(enemy, bulletComp.damage, enemyHealth, enemyRenderer);
                        this.spawnParticles(enemyTransform.x, enemyTransform.y, weapon?.color || bulletRenderer.color, 5);
                        bulletsToRemove.add(bullet.id);
                        break;
                    }
                    
                    if (enemyHealth.isDead()) {
                        enemiesToRemove.add(enemy.id);
                    }
                }
            }
        }
        
        bulletsToRemove.forEach(id => this.world.removeEntity(id));
        enemiesToRemove.forEach(id => this.removeEnemy(id));
    }

    createExplosion(x, y, weapon) {
        const explosion = this.world.createEntity();
        explosion.addComponent(new Transform(x, y));
        explosion.addComponent(new Renderer('#ff6400', weapon.radius, 'circle'));
        
        const explosionComp = new Explosion({
            radius: weapon.radius,
            damage: weapon.damage * this.world.getResource('player')?.dmgMod || 85,
            life: 15
        });
        explosion.addComponent(explosionComp);
        
        const enemies = this.getEntitiesWithComponents(Transform, EnemyAI, Renderer, Health);
        for (const enemy of enemies) {
            const enemyTransform = enemy.getComponent(Transform);
            const enemyRenderer = enemy.getComponent(Renderer);
            const enemyHealth = enemy.getComponent(Health);
            
            const dist = Math.hypot(x - enemyTransform.x, y - enemyTransform.y);
            if (dist < weapon.radius + enemyRenderer.radius) {
                this.applyDamageToEnemy(enemy, explosionComp.damage, enemyHealth, enemyRenderer);
            }
        }
    }

    applyDamageToEnemy(enemy, damage, health, renderer) {
        health.takeDamage(damage);
        renderer.isHit = true;
        renderer.hitTimer = 5;
        
        const player = this.world.getResource('player');
        if (player?.lifeSteal > 0) {
            const playerEntities = this.getEntitiesWithComponents(Player, Health);
            if (playerEntities.length > 0) {
                const playerHealth = playerEntities[0].getComponent(Health);
                playerHealth.heal(damage * player.lifeSteal);
            }
        }
    }

    removeEnemy(entityId) {
        const entity = this.world.getEntity(entityId);
        if (!entity) return;
        
        const transform = entity.getComponent(Transform);
        const enemyAI = entity.getComponent(EnemyAI);
        const renderer = entity.getComponent(Renderer);
        
        for (let i = 0; i < enemyAI.reward; i++) {
            const gem = this.world.createEntity();
            gem.addComponent(new Transform(
                transform.x + (Math.random() - 0.5) * 20,
                transform.y + (Math.random() - 0.5) * 20
            ));
            const gemRenderer = new Renderer('#22d3ee', 4, 'gem');
            gem.addComponent(gemRenderer);
        }
        
        this.spawnParticles(transform.x, transform.y, renderer.color, 15);
        this.world.removeEntity(entityId);
    }

    handleBulletPlayerCollisions(player, playerTransform, playerRenderer, playerHealth, playerComponent) {
        const bullets = this.getEntitiesWithComponents(Transform, Bullet, Renderer);
        
        for (const bullet of bullets) {
            const bulletComp = bullet.getComponent(Bullet);
            if (!bulletComp.isEnemy) continue;
            
            const bulletTransform = bullet.getComponent(Transform);
            
            const dist = Math.hypot(
                bulletTransform.x - playerTransform.x,
                bulletTransform.y - playerTransform.y
            );
            
            if (dist < playerRenderer.radius + bulletComp.radius) {
                if (Math.random() >= playerComponent.dodge) {
                    const actualDamage = Math.max(1, bulletComp.damage - playerComponent.armor * 0.3);
                    playerHealth.takeDamage(actualDamage);
                    this.world.setResource('screenShake', 12);
                    const audio = this.world.getResource('audioManager');
                    audio?.hit();
                }
                this.world.removeEntity(bullet.id);
            }
        }
    }

    handleEnemyObstacleCollisions() {
        const enemies = this.getEntitiesWithComponents(Transform, EnemyAI, Renderer);
        const obstacles = this.getEntitiesWithComponents(Transform, Obstacle);
        
        for (const enemy of enemies) {
            const enemyAI = enemy.getComponent(EnemyAI);
            if (enemyAI.flying) continue;
            
            const enemyTransform = enemy.getComponent(Transform);
            const enemyRenderer = enemy.getComponent(Renderer);
            
            for (const obstacle of obstacles) {
                const obsTransform = obstacle.getComponent(Transform);
                const obsComp = obstacle.getComponent(Obstacle);
                
                const closestX = Math.max(obsTransform.x, Math.min(enemyTransform.x, obsTransform.x + obsComp.width));
                const closestY = Math.max(obsTransform.y, Math.min(enemyTransform.y, obsTransform.y + obsComp.height));
                
                const dist = Math.hypot(enemyTransform.x - closestX, enemyTransform.y - closestY);
                
                if (dist < enemyRenderer.radius) {
                    const angle = Math.atan2(enemyTransform.y - closestY, enemyTransform.x - closestX);
                    enemyTransform.x -= Math.cos(angle) * enemyAI.speed * 2;
                    enemyTransform.y -= Math.sin(angle) * enemyAI.speed * 2;
                }
            }
        }
    }

    spawnParticles(x, y, color, count = 10) {
        for (let i = 0; i < count; i++) {
            const particle = this.world.createEntity();
            particle.addComponent(new Transform(x, y));
            
            const vx = (Math.random() - 0.5) * 8;
            const vy = (Math.random() - 0.5) * 8;
            particle.addComponent(new Velocity(vx, vy));
            
            particle.addComponent(new Particle({
                color: color,
                size: Math.random() * 4 + 2,
                life: 1
            }));
            
            particle.addComponent(new Renderer(color, 3, 'particle'));
        }
    }
}
