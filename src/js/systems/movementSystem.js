import { System, Transform, Velocity, Particle } from '../ecs/index.js';

export class MovementSystem extends System {
    constructor() {
        super();
    }

    update(dt) {
        const entities = this.getEntitiesWithComponents(Transform, Velocity);
        
        for (const entity of entities) {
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
    }
}
