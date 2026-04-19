import { System, Transform, Player, Renderer, EnemyAI, Health, Knockback, HitEffect, FreezeFrame, Particle, Velocity } from '../ecs/index.js';

export class FeedbackSystem extends System {
    constructor() {
        super();
        this.freezeFrameDuration = 0;
        this.freezeFrameTimer = 0;
        this.isFrozen = false;
    }

    update(dt) {
        this.handleFreezeFrame();
        
        this.handleKnockback();
        
        this.handleHitEffects();
    }

    handleFreezeFrame() {
        if (this.freezeFrameDuration > 0) {
            this.freezeFrameTimer++;
            if (this.freezeFrameTimer >= this.freezeFrameDuration) {
                this.isFrozen = false;
                this.freezeFrameDuration = 0;
                this.freezeFrameTimer = 0;
            } else {
                this.isFrozen = true;
            }
        }
    }

    triggerFreezeFrame(duration) {
        this.freezeFrameDuration = Math.max(this.freezeFrameDuration, duration);
        this.freezeFrameTimer = 0;
        this.isFrozen = true;
        
        this.world.setResource('freezeFrame', {
            active: true,
            duration: duration
        });
    }

    handleKnockback() {
        const entities = this.getEntitiesWithComponents(Transform, Knockback);
        
        for (const entity of entities) {
            const transform = entity.getComponent(Transform);
            const knockback = entity.getComponent(Knockback);
            
            if (knockback.isActive()) {
                transform.x += knockback.vx;
                transform.y += knockback.vy;
                
                knockback.vx *= knockback.friction;
                knockback.vy *= knockback.friction;
            } else {
                entity.removeComponent(Knockback);
            }
        }
    }

    handleHitEffects() {
        const entities = this.getEntitiesWithComponents(HitEffect, Renderer);
        
        for (const entity of entities) {
            const hitEffect = entity.getComponent(HitEffect);
            const renderer = entity.getComponent(Renderer);
            
            if (hitEffect.isFlashing) {
                hitEffect.flashCounter++;
                
                if (hitEffect.flashCounter >= hitEffect.flashDuration) {
                    hitEffect.isFlashing = false;
                    hitEffect.flashCounter = 0;
                    
                    if (hitEffect.originalColor) {
                        renderer.color = hitEffect.originalColor;
                    }
                    
                    entity.removeComponent(HitEffect);
                } else {
                    if (hitEffect.flashCounter % 2 === 0) {
                        renderer.color = hitEffect.flashColor;
                    } else if (hitEffect.originalColor) {
                        renderer.color = hitEffect.originalColor;
                    }
                }
            }
            
            if (Math.abs(hitEffect.scale - hitEffect.scaleTarget) > 0.001) {
                hitEffect.scale += (hitEffect.scaleTarget - hitEffect.scale) * hitEffect.scaleSpeed;
            }
        }
    }

    applyKnockback(entity, targetX, targetY, strength = 10) {
        const transform = entity.getComponent(Transform);
        
        const dx = transform.x - targetX;
        const dy = transform.y - targetY;
        
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const nx = dx / dist;
        const ny = dy / dist;
        
        let knockback = entity.getComponent(Knockback);
        if (!knockback) {
            knockback = new Knockback();
            entity.addComponent(knockback);
        }
        
        knockback.vx += nx * strength;
        knockback.vy += ny * strength;
    }

    applyHitEffect(entity, flashColor = '#fff', scaleEffect = false) {
        const renderer = entity.getComponent(Renderer);
        let hitEffect = entity.getComponent(HitEffect);
        
        if (!hitEffect) {
            hitEffect = new HitEffect({
                flashColor: flashColor,
                originalColor: renderer?.color
            });
            entity.addComponent(hitEffect);
        }
        
        hitEffect.isFlashing = true;
        hitEffect.flashCounter = 0;
        
        if (scaleEffect) {
            hitEffect.scale = 1.3;
            hitEffect.scaleTarget = 1;
        }
    }

    applyPlayerKnockback(player, directionX, directionY, strength = 5) {
        const dist = Math.sqrt(directionX * directionX + directionY * directionY) || 1;
        const nx = directionX / dist;
        const ny = directionY / dist;
        
        let knockback = player.getComponent(Knockback);
        if (!knockback) {
            knockback = new Knockback();
            player.addComponent(knockback);
        }
        
        knockback.vx += nx * strength;
        knockback.vy += ny * strength;
        
        this.world.setResource('playerKnockback', {
            vx: knockback.vx,
            vy: knockback.vy
        });
    }

    applyRecoil(player, targetX, targetY, weapon) {
        const transform = player.getComponent(Transform);
        
        const dx = transform.x - targetX;
        const dy = transform.y - targetY;
        
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const nx = dx / dist;
        const ny = dy / dist;
        
        let recoilStrength = 2;
        
        if (weapon) {
            if (weapon.type === 'aoe') {
                recoilStrength = 12;
            } else if (weapon.type === 'pierce') {
                recoilStrength = 4;
            } else if (weapon.pellets) {
                recoilStrength = 8;
            }
            
            recoilStrength *= (weapon.tier || 1) * 0.5;
        }
        
        this.applyPlayerKnockback(player, nx, ny, recoilStrength);
    }

    triggerCritFreeze() {
        this.triggerFreezeFrame(3);
    }

    triggerEliteKillFreeze() {
        this.triggerFreezeFrame(8);
    }

    triggerBossKillFreeze() {
        this.triggerFreezeFrame(15);
    }

    spawnDamageNumbers(x, y, damage, isCrit = false, isHeal = false) {
        const particle = this.world.createEntity();
        particle.addComponent(new Transform(x, y));
        
        const vx = (Math.random() - 0.5) * 2;
        const vy = -2 - Math.random() * 2;
        particle.addComponent(new Velocity(vx, vy));
        
        particle.addComponent(new Particle({
            color: isHeal ? '#22c55e' : (isCrit ? '#fbbf24' : '#fff'),
            size: isCrit ? 16 : 10,
            life: 1,
            gravity: 0.05
        }));
        
        const renderer = new Renderer(
            isHeal ? '#22c55e' : (isCrit ? '#fbbf24' : '#fff'),
            isCrit ? 8 : 5,
            'particle'
        );
        particle.addComponent(renderer);
        
        const damageNumber = {
            x: x,
            y: y,
            value: Math.round(damage),
            isCrit: isCrit,
            isHeal: isHeal,
            life: 60,
            vy: -1.5
        };
        
        let damageNumbers = this.world.getResource('damageNumbers');
        if (!damageNumbers) {
            damageNumbers = [];
            this.world.setResource('damageNumbers', damageNumbers);
        }
        damageNumbers.push(damageNumber);
    }

    spawnHitParticles(x, y, color, count = 8) {
        for (let i = 0; i < count; i++) {
            const particle = this.world.createEntity();
            particle.addComponent(new Transform(x, y));
            
            const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
            const speed = 2 + Math.random() * 4;
            particle.addComponent(new Velocity(
                Math.cos(angle) * speed,
                Math.sin(angle) * speed
            ));
            
            particle.addComponent(new Particle({
                color: color,
                size: 3 + Math.random() * 4,
                life: 0.5 + Math.random() * 0.5,
                gravity: 0.1
            }));
            
            particle.addComponent(new Renderer(color, 3, 'particle'));
        }
    }

    spawnDeathExplosion(x, y, color, isElite = false) {
        const particleCount = isElite ? 20 : 12;
        for (let i = 0; i < particleCount; i++) {
            const particle = this.world.createEntity();
            particle.addComponent(new Transform(x, y));
            
            const angle = (Math.PI * 2 * i) / particleCount;
            const speed = 3 + Math.random() * 5;
            particle.addComponent(new Velocity(
                Math.cos(angle) * speed,
                Math.sin(angle) * speed
            ));
            
            particle.addComponent(new Particle({
                color: color,
                size: isElite ? 5 + Math.random() * 6 : 4 + Math.random() * 4,
                life: isElite ? 1.5 : 1,
                gravity: 0.15
            }));
            
            particle.addComponent(new Renderer(color, 3, 'particle'));
        }
    }
}
