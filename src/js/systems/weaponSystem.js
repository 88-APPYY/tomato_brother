import { System, Transform, Velocity, Player, EnemyAI, Renderer, Bullet, Particle, Knockback, Health } from '../ecs/index.js';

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
                    
                    this.applyRecoil(player, enemyTransform, weapon);
                    
                    const audio = this.world.getResource('audioManager');
                    audio?.shoot();
                }
            }
        }
    }

    applyRecoil(player, targetTransform, weapon) {
        const playerTransform = player.getComponent(Transform);
        
        const dx = playerTransform.x - targetTransform.x;
        const dy = playerTransform.y - targetTransform.y;
        
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const nx = dx / dist;
        const ny = dy / dist;
        
        let recoilStrength = 1.5;
        
        if (weapon) {
            if (weapon.type === 'aoe') {
                recoilStrength = 8;
                this.world.setResource('screenShake', 8);
            } else if (weapon.type === 'pierce') {
                recoilStrength = 3;
            } else if (weapon.pellets) {
                recoilStrength = 5;
                this.world.setResource('screenShake', 5);
            }
            
            recoilStrength *= (weapon.tier || 1) * 0.4;
        }
        
        let knockback = player.getComponent(Knockback);
        if (!knockback) {
            knockback = new Knockback();
            player.addComponent(knockback);
        }
        
        knockback.vx += nx * recoilStrength;
        knockback.vy += ny * recoilStrength;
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
