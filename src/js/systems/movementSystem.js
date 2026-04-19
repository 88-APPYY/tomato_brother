import { System, Transform, Velocity, Particle, Knockback } from '../ecs/index.js';

export class MovementSystem extends System {
    constructor() {
        super();
    }

    update(dt) {
        const entitiesWithVelocity = this.getEntitiesWithComponents(Transform, Velocity);
        
        for (const entity of entitiesWithVelocity) {
            const transform = entity.getComponent(Transform);
            const velocity = entity.getComponent(Velocity);
            
            transform.x += velocity.vx;
            transform.y += velocity.vy;
            
            const particle = entity.getComponent(Particle);
            if (particle) {
                velocity.vy += particle.gravity;
                velocity.vx *= 0.98;
                velocity.vy *= 0.98;
                particle.life -= 0.02;
            }
        }
        
        const entitiesWithKnockback = this.getEntitiesWithComponents(Transform, Knockback);
        
        for (const entity of entitiesWithKnockback) {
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
}
