import { System, Transform, Particle, Bullet, Explosion, Health, Renderer } from '../ecs/index.js';

export class LifecycleSystem extends System {
    constructor() {
        super();
    }

    update(dt) {
        const entitiesToRemove = new Set();
        
        const particles = this.getEntitiesWithComponents(Transform, Particle);
        for (const entity of particles) {
            const particle = entity.getComponent(Particle);
            if (particle.life <= 0) {
                entitiesToRemove.add(entity.id);
            }
        }
        
        const bullets = this.getEntitiesWithComponents(Transform, Bullet);
        for (const entity of bullets) {
            const bullet = entity.getComponent(Bullet);
            const transform = entity.getComponent(Transform);
            
            bullet.life--;
            
            if (bullet.life <= 0 || 
                transform.x < -50 || transform.x > 1050 ||
                transform.y < -50 || transform.y > 750) {
                entitiesToRemove.add(entity.id);
            }
        }
        
        const explosions = this.getEntitiesWithComponents(Transform, Explosion);
        for (const entity of explosions) {
            const explosion = entity.getComponent(Explosion);
            explosion.life--;
            if (explosion.life <= 0) {
                entitiesToRemove.add(entity.id);
            }
        }
        
        const healthEntities = this.getEntitiesWithComponents(Transform, Health, Renderer);
        for (const entity of healthEntities) {
            if (entity.hasComponent(Player)) continue;
            
            const health = entity.getComponent(Health);
            if (health.isDead()) {
                entitiesToRemove.add(entity.id);
            }
        }
        
        entitiesToRemove.forEach(id => this.world.removeEntity(id));
    }
}
