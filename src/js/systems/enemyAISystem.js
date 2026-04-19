import { System, Transform, Velocity, EnemyAI, Player, Health, Renderer, Bullet, Particle } from '../ecs/index.js';
import { ENEMY_TYPES } from '../data.js';

export class EnemyAISystem extends System {
    constructor() {
        super();
    }

    update(dt) {
        const player = this.getPlayerEntity();
        if (player) {
            this.updateEnemies(player);
        }
    }

    getPlayerEntity() {
        const entities = this.getEntitiesWithComponents(Transform, Player);
        return entities.length > 0 ? entities[0] : null;
    }

    updateEnemies(player) {
        const playerTransform = player.getComponent(Transform);
        
        const enemies = this.getEntitiesWithComponents(Transform, EnemyAI, Health, Renderer);
        
        for (const enemy of enemies) {
            const transform = enemy.getComponent(Transform);
            const enemyAI = enemy.getComponent(EnemyAI);
            const renderer = enemy.getComponent(Renderer);
            
            if (renderer.hitTimer > 0) {
                renderer.hitTimer--;
                renderer.isHit = renderer.hitTimer > 0;
            }
            
            const dist = Math.hypot(
                playerTransform.y - transform.y,
                playerTransform.x - transform.x
            );
            const angle = Math.atan2(
                playerTransform.y - transform.y,
                playerTransform.x - transform.x
            );
            
            switch (enemyAI.type) {
                case 'basic':
                case 'tank':
                    transform.x += Math.cos(angle) * enemyAI.speed;
                    transform.y += Math.sin(angle) * enemyAI.speed;
                    break;
                    
                case 'charger':
                    if (enemyAI.state === 'follow') {
                        transform.x += Math.cos(angle) * enemyAI.speed;
                        transform.y += Math.sin(angle) * enemyAI.speed;
                        
                        if (dist < 280) {
                            enemyAI.state = 'chg';
                            enemyAI.stateTimer = 45;
                        }
                    } else if (enemyAI.state === 'chg') {
                        enemyAI.stateTimer--;
                        if (enemyAI.stateTimer <= 0) {
                            enemyAI.state = 'dash';
                            enemyAI.stateTimer = 20;
                            enemyAI.dvx = Math.cos(angle) * enemyAI.speed * 8;
                            enemyAI.dvy = Math.sin(angle) * enemyAI.speed * 8;
                        }
                    } else {
                        transform.x += enemyAI.dvx;
                        transform.y += enemyAI.dvy;
                        enemyAI.stateTimer--;
                        if (enemyAI.stateTimer <= 0) {
                            enemyAI.state = 'follow';
                        }
                    }
                    break;
                    
                case 'ranger':
                    if (dist > 350) {
                        transform.x += Math.cos(angle) * enemyAI.speed;
                        transform.y += Math.sin(angle) * enemyAI.speed;
                    } else if (dist < 300) {
                        transform.x -= Math.cos(angle) * enemyAI.speed;
                        transform.y -= Math.sin(angle) * enemyAI.speed;
                    }
                    
                    const now = Date.now();
                    if (now - enemyAI.lastShot > 2500) {
                        this.spawnEnemyBullet(
                            transform.x,
                            transform.y,
                            playerTransform.x,
                            playerTransform.y
                        );
                        enemyAI.lastShot = now;
                    }
                    break;
                    
                case 'flyer':
                    transform.x += Math.cos(angle) * enemyAI.speed;
                    transform.y += Math.sin(angle) * enemyAI.speed + Math.sin(Date.now() / 300 + transform.x) * 3;
                    break;
                    
                case 'summoner':
                    if (dist > 400) {
                        transform.x += Math.cos(angle) * enemyAI.speed;
                        transform.y += Math.sin(angle) * enemyAI.speed;
                    } else if (dist < 350) {
                        transform.x -= Math.cos(angle) * enemyAI.speed;
                        transform.y -= Math.sin(angle) * enemyAI.speed;
                    }
                    
                    const summonNow = Date.now();
                    if (summonNow - enemyAI.summonCooldown > 5000) {
                        this.spawnMinion(transform.x, transform.y, enemyAI.wave);
                        enemyAI.summonCooldown = summonNow;
                        
                        for (let i = 0; i < 15; i++) {
                            const particle = this.world.createEntity();
                            particle.addComponent(new Transform(transform.x, transform.y));
                            particle.addComponent(new Velocity(
                                (Math.random() - 0.5) * 8,
                                (Math.random() - 0.5) * 8
                            ));
                            particle.addComponent(new Particle({
                                color: '#c0f',
                                size: Math.random() * 4 + 2,
                                life: 1
                            }));
                            particle.addComponent(new Renderer('#c0f', 3, 'particle'));
                        }
                    }
                    break;
            }
            
            transform.x = Math.max(renderer.radius, Math.min(1000 - renderer.radius, transform.x));
            transform.y = Math.max(renderer.radius, Math.min(700 - renderer.radius, transform.y));
        }
    }

    spawnEnemyBullet(x, y, targetX, targetY) {
        const bullet = this.world.createEntity();
        bullet.addComponent(new Transform(x, y));
        
        const angle = Math.atan2(targetY - y, targetX - x);
        const bulletSpeed = 6;
        bullet.addComponent(new Velocity(
            Math.cos(angle) * bulletSpeed,
            Math.sin(angle) * bulletSpeed
        ));
        
        bullet.addComponent(new Bullet({
            damage: 10,
            isEnemy: true,
            radius: 6,
            life: 650 / 6
        }));
        
        bullet.addComponent(new Renderer('#f44', 6, 'circle'));
    }

    spawnMinion(x, y, wave) {
        const minion = this.world.createEntity();
        
        const typeData = ENEMY_TYPES['basic'];
        
        minion.addComponent(new Transform(x, y));
        
        minion.addComponent(new EnemyAI('basic', wave));
        
        const hp = (15 + wave * 8) * typeData.hp;
        minion.addComponent(new Health(hp * 0.3));
        
        minion.addComponent(new Renderer(
            typeData.color,
            15,
            'circle'
        ));
        
        const enemyAI = minion.getComponent(EnemyAI);
        enemyAI.speed = (1.6 + wave * 0.06) * typeData.speed;
        enemyAI.flying = typeData.flying || false;
        enemyAI.reward = typeData.reward;
    }
}
