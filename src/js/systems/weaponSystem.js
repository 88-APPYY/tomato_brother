import { System, Transform, Velocity, Player, EnemyAI, Renderer, Bullet, Particle } from '../ecs/index.js';

export class WeaponSystem extends System {
    constructor() {
        super();
    }

    update(dt) {
        const player = this.getPlayerEntity();
        if (!player) return;
        
        const playerTransform = player.getComponent(Transform);
        const playerComponent = player.getComponent(Player);
        
        const asBonus = playerComponent.inBuffZone ? 1.5 : 1;
        const now = Date.now();
        
        for (const weapon of playerComponent.weapons) {
            if (now - weapon.lastFire > weapon.fireRate / (playerComponent.asMod * asBonus)) {
                const closestEnemy = this.findClosestEnemy(playerTransform, weapon.range);
                
                if (closestEnemy) {
                    const enemyTransform = closestEnemy.getComponent(Transform);
                    
                    if (weapon.pellets) {
                        for (let i = 0; i < weapon.pellets; i++) {
                            const spread = (Math.random() - 0.5) * 0.4;
                            const angle = Math.atan2(
                                enemyTransform.y - playerTransform.y,
                                enemyTransform.x - playerTransform.x
                            ) + spread;
                            
                            this.spawnBullet(
                                playerTransform.x,
                                playerTransform.y,
                                playerTransform.x + Math.cos(angle) * weapon.range,
                                playerTransform.y + Math.sin(angle) * weapon.range,
                                weapon,
                                playerComponent
                            );
                        }
                    } else {
                        this.spawnBullet(
                            playerTransform.x,
                            playerTransform.y,
                            enemyTransform.x,
                            enemyTransform.y,
                            weapon,
                            playerComponent
                        );
                    }
                    
                    weapon.lastFire = now;
                    
                    const audio = this.world.getResource('audioManager');
                    audio?.shoot();
                }
            }
        }
    }

    getPlayerEntity() {
        const entities = this.getEntitiesWithComponents(Transform, Player);
        return entities.length > 0 ? entities[0] : null;
    }

    findClosestEnemy(playerTransform, range) {
        const enemies = this.getEntitiesWithComponents(Transform, EnemyAI, Renderer, Health);
        
        let closest = null;
        let minDist = range;
        
        for (const enemy of enemies) {
            const enemyTransform = enemy.getComponent(Transform);
            const dist = Math.hypot(
                enemyTransform.x - playerTransform.x,
                enemyTransform.y - playerTransform.y
            );
            
            if (dist < minDist) {
                minDist = dist;
                closest = enemy;
            }
        }
        
        return closest;
    }

    spawnBullet(x, y, targetX, targetY, weapon, player) {
        const bullet = this.world.createEntity();
        bullet.addComponent(new Transform(x, y));
        
        const angle = Math.atan2(targetY - y, targetX - x);
        bullet.addComponent(new Velocity(
            Math.cos(angle) * weapon.bulletSpeed,
            Math.sin(angle) * weapon.bulletSpeed
        ));
        
        const damage = weapon.damage * player.dmgMod;
        const isCrit = Math.random() < player.critChance;
        const finalDamage = isCrit ? damage * 2 : damage;
        
        const radius = weapon.type === 'aoe' ? 12 : 5;
        const life = weapon.range / weapon.bulletSpeed;
        
        bullet.addComponent(new Bullet({
            damage: finalDamage,
            isEnemy: false,
            isCrit: isCrit,
            radius: radius,
            life: life,
            weapon: weapon
        }));
        
        bullet.addComponent(new Renderer(
            weapon.color,
            radius,
            'circle'
        ));
    }
}
