import { System, Transform, Player, Renderer, Particle } from '../ecs/index.js';

export class GemSystem extends System {
    constructor() {
        super();
    }

    update(dt) {
        const player = this.getPlayerEntity();
        if (!player) return;
        
        const playerTransform = player.getComponent(Transform);
        const playerComponent = player.getComponent(Player);
        const playerRenderer = player.getComponent(Renderer);
        
        const gems = this.getEntitiesWithComponents(Transform, Renderer);
        const gemsToRemove = new Set();
        
        for (const gem of gems) {
            const renderer = gem.getComponent(Renderer);
            if (renderer.type !== 'gem') continue;
            
            const gemTransform = gem.getComponent(Transform);
            
            const dist = Math.hypot(
                gemTransform.x - playerTransform.x,
                gemTransform.y - playerTransform.y
            );
            
            if (dist < playerComponent.pickupRange) {
                const angle = Math.atan2(
                    playerTransform.y - gemTransform.y,
                    playerTransform.x - gemTransform.x
                );
                gemTransform.x += Math.cos(angle) * 20;
                gemTransform.y += Math.sin(angle) * 20;
            }
            
            if (dist < playerRenderer.radius) {
                playerComponent.materials++;
                playerComponent.exp++;
                
                if (playerComponent.exp >= playerComponent.nextExp) {
                    playerComponent.exp -= playerComponent.nextExp;
                    playerComponent.nextExp = Math.floor(playerComponent.nextExp * 1.3);
                    playerComponent.lvl++;
                    
                    this.world.setResource('showLevelUp', true);
                    
                    const audio = this.world.getResource('audioManager');
                    audio?.levelUp();
                }
                
                const audio = this.world.getResource('audioManager');
                audio?.collect();
                
                gemsToRemove.add(gem.id);
            }
        }
        
        gemsToRemove.forEach(id => this.world.removeEntity(id));
    }

    getPlayerEntity() {
        const entities = this.getEntitiesWithComponents(Transform, Player);
        return entities.length > 0 ? entities[0] : null;
    }
}
