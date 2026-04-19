import { System, Transform, Player, RandomEvent, Renderer, Health } from '../ecs/index.js';
import { RANDOM_EVENTS } from '../data.js';

export class RandomEventSystem extends System {
    constructor() {
        super();
    }

    update(dt) {
        const player = this.getPlayerEntity();
        if (!player) return;
        
        const playerTransform = player.getComponent(Transform);
        const playerComponent = player.getComponent(Player);
        const playerRenderer = player.getComponent(Renderer);
        
        playerComponent.inBuffZone = false;
        
        const events = this.getEntitiesWithComponents(Transform, RandomEvent, Renderer);
        const eventsToRemove = new Set();
        
        for (const event of events) {
            const eventTransform = event.getComponent(Transform);
            const eventComp = event.getComponent(RandomEvent);
            const renderer = event.getComponent(Renderer);
            
            if (eventComp.type === 'airdrop' && !eventComp.collected) {
                const dist = Math.hypot(
                    eventTransform.x - playerTransform.x,
                    eventTransform.y - playerTransform.y
                );
                
                if (dist < eventComp.radius + playerRenderer.radius) {
                    eventComp.collected = true;
                    playerComponent.materials += 50;
                    
                    this.world.setResource('showNotification', {
                        text: '📦 空投补给 +50💰',
                        color: '#fbbf24'
                    });
                    
                    const audio = this.world.getResource('audioManager');
                    audio?.collect();
                    
                    eventsToRemove.add(event.id);
                }
            } else if (eventComp.type === 'buff_zone') {
                const dist = Math.hypot(
                    eventTransform.x - playerTransform.x,
                    eventTransform.y - playerTransform.y
                );
                
                if (dist < eventComp.radius) {
                    playerComponent.inBuffZone = true;
                }
                
                eventComp.life--;
                if (eventComp.life <= 0) {
                    eventsToRemove.add(event.id);
                }
            } else if (eventComp.type === 'trap') {
                const dist = Math.hypot(
                    eventTransform.x - playerTransform.x,
                    eventTransform.y - playerTransform.y
                );
                
                const now = Date.now();
                if (dist < eventComp.radius && now - (eventComp.lastDmg || 0) > 1000) {
                    const playerHealth = player.getComponent(Health);
                    if (Math.random() >= playerComponent.dodge) {
                        const actualDamage = Math.max(1, 5 - playerComponent.armor * 0.3);
                        playerHealth.takeDamage(actualDamage);
                        this.world.setResource('screenShake', 12);
                        
                        const audio = this.world.getResource('audioManager');
                        audio?.hit();
                    }
                    eventComp.lastDmg = now;
                }
                
                eventComp.life--;
                if (eventComp.life <= 0) {
                    eventsToRemove.add(event.id);
                }
            }
        }
        
        eventsToRemove.forEach(id => this.world.removeEntity(id));
    }

    getPlayerEntity() {
        const entities = this.getEntitiesWithComponents(Transform, Player);
        return entities.length > 0 ? entities[0] : null;
    }
}
