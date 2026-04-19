import { System, Transform, Player, Obstacle, Renderer } from '../ecs/index.js';

export class PlayerInputSystem extends System {
    constructor() {
        super();
    }

    update(dt) {
        const player = this.getPlayerEntity();
        if (!player) return;
        
        const transform = player.getComponent(Transform);
        const playerComponent = player.getComponent(Player);
        const renderer = player.getComponent(Renderer);
        
        let mx = 0, my = 0;
        
        if (playerComponent.joystickActive) {
            mx = playerComponent.joystickX;
            my = playerComponent.joystickY;
        } else {
            if (playerComponent.keys['KeyW'] || playerComponent.keys['ArrowUp']) my -= 1;
            if (playerComponent.keys['KeyS'] || playerComponent.keys['ArrowDown']) my += 1;
            if (playerComponent.keys['KeyA'] || playerComponent.keys['ArrowLeft']) mx -= 1;
            if (playerComponent.keys['KeyD'] || playerComponent.keys['ArrowRight']) mx += 1;
        }
        
        if (mx !== 0 || my !== 0) {
            const mag = Math.sqrt(mx * mx + my * my);
            const nx = transform.x + (mx / mag) * playerComponent.speed;
            const ny = transform.y + (my / mag) * playerComponent.speed;
            
            if (!this.checkObstacleCollision(nx, ny, renderer.radius)) {
                transform.x = nx;
                transform.y = ny;
            }
        }
        
        transform.x = Math.max(renderer.radius, Math.min(1000 - renderer.radius, transform.x));
        transform.y = Math.max(renderer.radius, Math.min(700 - renderer.radius, transform.y));
    }

    getPlayerEntity() {
        const entities = this.getEntitiesWithComponents(Transform, Player);
        return entities.length > 0 ? entities[0] : null;
    }

    checkObstacleCollision(x, y, radius) {
        const obstacles = this.getEntitiesWithComponents(Transform, Obstacle);
        
        for (const obstacle of obstacles) {
            const obsTransform = obstacle.getComponent(Transform);
            const obs = obstacle.getComponent(Obstacle);
            
            const closestX = Math.max(obsTransform.x, Math.min(x, obsTransform.x + obs.width));
            const closestY = Math.max(obsTransform.y, Math.min(y, obsTransform.y + obs.height));
            
            const dist = Math.hypot(x - closestX, y - closestY);
            
            if (dist < radius) {
                return true;
            }
        }
        
        return false;
    }
}
