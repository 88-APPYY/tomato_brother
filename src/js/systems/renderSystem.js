import { System, Transform, Renderer, Particle, EnemyAI, Player, Health, RandomEvent, Obstacle, Explosion, Bullet } from '../ecs/index.js';

export class RenderSystem extends System {
    constructor() {
        super();
    }

    render(ctx) {
        this.renderGrid(ctx);
        this.renderObstacles(ctx);
        this.renderRandomEvents(ctx);
        this.renderGems(ctx);
        this.renderParticles(ctx);
        this.renderBullets(ctx);
        this.renderExplosions(ctx);
        this.renderEnemies(ctx);
        this.renderPlayer(ctx);
        this.renderDamageNumbers(ctx);
    }

    renderDamageNumbers(ctx) {
        const damageNumbers = this.world.getResource('damageNumbers');
        if (!damageNumbers || damageNumbers.length === 0) return;
        
        const numbersToRemove = [];
        
        for (let i = 0; i < damageNumbers.length; i++) {
            const dn = damageNumbers[i];
            
            dn.y += dn.vy;
            dn.life--;
            
            if (dn.life <= 0) {
                numbersToRemove.push(i);
                continue;
            }
            
            const alpha = dn.life / 60;
            const scale = dn.isCrit ? 1.5 + (60 - dn.life) * 0.02 : 1 + (60 - dn.life) * 0.01;
            
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(dn.x, dn.y);
            ctx.scale(scale, scale);
            
            ctx.fillStyle = dn.isCrit ? '#fbbf24' : '#ffffff';
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 3;
            ctx.font = dn.isCrit ? 'bold 18px Arial' : 'bold 14px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            
            const text = dn.isCrit ? `暴击! ${dn.value}` : `${dn.value}`;
            ctx.strokeText(text, 0, 0);
            ctx.fillText(text, 0, 0);
            
            ctx.restore();
        }
        
        for (let i = numbersToRemove.length - 1; i >= 0; i--) {
            damageNumbers.splice(numbersToRemove[i], 1);
        }
    }

    renderGrid(ctx) {
        const scene = this.world.getResource('currentScene');
        if (!scene) return;
        
        ctx.strokeStyle = scene.grid;
        ctx.lineWidth = 1;
        
        for (let i = 0; i < ctx.canvas.width; i += 50) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i, ctx.canvas.height);
            ctx.stroke();
        }
        for (let j = 0; j < ctx.canvas.height; j += 50) {
            ctx.beginPath();
            ctx.moveTo(0, j);
            ctx.lineTo(ctx.canvas.width, j);
            ctx.stroke();
        }
        
        ctx.fillStyle = scene.grid;
        ctx.font = 'bold 80px Courier';
        ctx.textAlign = 'center';
        ctx.globalAlpha = 0.1;
        ctx.fillText(scene.name, 500, 350);
        ctx.globalAlpha = 1;
    }

    renderObstacles(ctx) {
        const entities = this.getEntitiesWithComponents(Transform, Obstacle, Renderer);
        
        for (const entity of entities) {
            const transform = entity.getComponent(Transform);
            const obstacle = entity.getComponent(Obstacle);
            
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(transform.x, transform.y, obstacle.width, obstacle.height);
            
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 2;
            ctx.strokeRect(transform.x, transform.y, obstacle.width, obstacle.height);
        }
    }

    renderRandomEvents(ctx) {
        const entities = this.getEntitiesWithComponents(Transform, RandomEvent, Renderer);
        
        for (const entity of entities) {
            const transform = entity.getComponent(Transform);
            const event = entity.getComponent(RandomEvent);
            const renderer = entity.getComponent(Renderer);
            
            if (event.collected) continue;
            
            ctx.save();
            
            if (event.type === 'airdrop') {
                ctx.fillStyle = renderer.color;
                ctx.font = 'bold 40px serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(renderer.icon || '📦', transform.x, transform.y);
                
                const pulse = Math.sin(Date.now() / 200) * 0.3 + 0.7;
                ctx.strokeStyle = renderer.color;
                ctx.lineWidth = 3;
                ctx.globalAlpha = pulse;
                ctx.beginPath();
                ctx.arc(transform.x, transform.y, event.radius, 0, Math.PI * 2);
                ctx.stroke();
            } else {
                ctx.fillStyle = renderer.color.replace(')', ', 0.1)').replace('rgb', 'rgba');
                ctx.beginPath();
                ctx.arc(transform.x, transform.y, event.radius, 0, Math.PI * 2);
                ctx.fill();
                
                ctx.strokeStyle = renderer.color;
                ctx.lineWidth = 2;
                ctx.setLineDash([5, 5]);
                ctx.stroke();
                ctx.setLineDash([]);
                
                ctx.font = 'bold 30px serif';
                ctx.fillStyle = renderer.color;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(renderer.icon || '✨', transform.x, transform.y);
            }
            
            ctx.restore();
        }
    }

    renderGems(ctx) {
        const scene = this.world.getResource('currentScene');
        const entities = this.getEntitiesWithComponents(Transform, Renderer);
        
        for (const entity of entities) {
            if (!entity.hasComponent(Renderer)) continue;
            const renderer = entity.getComponent(Renderer);
            if (renderer.type !== 'gem') continue;
            
            const transform = entity.getComponent(Transform);
            
            ctx.fillStyle = scene?.accent || '#22d3ee';
            ctx.shadowColor = scene?.accent || '#22d3ee';
            ctx.shadowBlur = 10;
            ctx.fillRect(transform.x - 4, transform.y - 4, 8, 8);
            ctx.shadowBlur = 0;
        }
    }

    renderParticles(ctx) {
        const entities = this.getEntitiesWithComponents(Transform, Particle, Renderer);
        
        for (const entity of entities) {
            const transform = entity.getComponent(Transform);
            const particle = entity.getComponent(Particle);
            const renderer = entity.getComponent(Renderer);
            
            const alpha = particle.life / particle.maxLife;
            ctx.fillStyle = renderer.color.replace(')', `,${alpha})`).replace('rgb', 'rgba');
            ctx.fillRect(transform.x - particle.size / 2, transform.y - particle.size / 2, particle.size, particle.size);
        }
    }

    renderBullets(ctx) {
        const entities = this.getEntitiesWithComponents(Transform, Bullet, Renderer);
        
        for (const entity of entities) {
            const transform = entity.getComponent(Transform);
            const bullet = entity.getComponent(Bullet);
            const renderer = entity.getComponent(Renderer);
            
            let color = '#fff';
            if (bullet.isEnemy) {
                color = '#f44';
            } else if (bullet.isCrit) {
                color = '#fb0';
            } else if (bullet.weapon) {
                color = bullet.weapon.color || renderer.color;
            }
            
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(transform.x, transform.y, bullet.radius, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    renderExplosions(ctx) {
        const entities = this.getEntitiesWithComponents(Transform, Explosion, Renderer);
        
        for (const entity of entities) {
            const transform = entity.getComponent(Transform);
            const explosion = entity.getComponent(Explosion);
            
            const alpha = explosion.life / 15;
            ctx.fillStyle = `rgba(255,100,0,${alpha})`;
            ctx.beginPath();
            ctx.arc(transform.x, transform.y, explosion.radius * (1.5 - alpha * 0.5), 0, Math.PI * 2);
            ctx.fill();
            
            const grad = ctx.createRadialGradient(
                transform.x, transform.y, 0,
                transform.x, transform.y, explosion.radius
            );
            grad.addColorStop(0, `rgba(255,200,0,${alpha})`);
            grad.addColorStop(1, 'rgba(255,100,0,0)');
            ctx.fillStyle = grad;
            ctx.fillRect(
                transform.x - explosion.radius, 
                transform.y - explosion.radius, 
                explosion.radius * 2, 
                explosion.radius * 2
            );
        }
    }

    renderEnemies(ctx) {
        const entities = this.getEntitiesWithComponents(Transform, EnemyAI, Renderer, Health);
        
        for (const entity of entities) {
            const transform = entity.getComponent(Transform);
            const enemyAI = entity.getComponent(EnemyAI);
            const renderer = entity.getComponent(Renderer);
            
            let color = renderer.color;
            if (renderer.isHit) {
                color = '#fff';
            }
            if (enemyAI.state === 'chg' && Math.floor(Date.now() / 70) % 2 === 0) {
                color = '#f60';
            }
            
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(transform.x, transform.y, renderer.radius, 0, Math.PI * 2);
            ctx.fill();
            
            if (enemyAI.flying) {
                ctx.fillStyle = 'rgba(0,0,0,0.3)';
                ctx.beginPath();
                ctx.ellipse(
                    transform.x, 
                    transform.y + renderer.radius + 5, 
                    renderer.radius * 0.6, 
                    renderer.radius * 0.3, 
                    0, 0, Math.PI * 2
                );
                ctx.fill();
            }
            
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(transform.x - 8, transform.y - 5, 6, 0, Math.PI * 2);
            ctx.arc(transform.x + 8, transform.y - 5, 6, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(transform.x - 8, transform.y - 5, 2.5, 0, Math.PI * 2);
            ctx.arc(transform.x + 8, transform.y - 5, 2.5, 0, Math.PI * 2);
            ctx.fill();
            
            if (enemyAI.type === 'summoner') {
                ctx.fillStyle = '#fff';
                ctx.font = 'bold 20px serif';
                ctx.textAlign = 'center';
                ctx.fillText('👑', transform.x, transform.y - renderer.radius - 10);
            }
            
            if (enemyAI.type === 'tank') {
                ctx.strokeStyle = '#666';
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.arc(transform.x, transform.y, renderer.radius - 5, 0, Math.PI * 2);
                ctx.stroke();
            }
        }
    }

    renderPlayer(ctx) {
        const entities = this.getEntitiesWithComponents(Transform, Player, Renderer, Health);
        
        for (const entity of entities) {
            const transform = entity.getComponent(Transform);
            const player = entity.getComponent(Player);
            const renderer = entity.getComponent(Renderer);
            
            if (player.inBuffZone) {
                ctx.fillStyle = 'rgba(16,185,129,0.1)';
                ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
            }
            
            const glow = ctx.createRadialGradient(
                transform.x, transform.y, 0,
                transform.x, transform.y, renderer.radius * 2
            );
            glow.addColorStop(0, 'rgba(230,126,34,0.3)');
            glow.addColorStop(1, 'rgba(230,126,34,0)');
            ctx.fillStyle = glow;
            ctx.fillRect(
                transform.x - renderer.radius * 2, 
                transform.y - renderer.radius * 2, 
                renderer.radius * 4, 
                renderer.radius * 4
            );
            
            ctx.fillStyle = '#e67e22';
            ctx.beginPath();
            ctx.ellipse(transform.x, transform.y, renderer.radius, renderer.radius * 1.05, 0, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(transform.x - 8, transform.y - 5, 7, 0, Math.PI * 2);
            ctx.arc(transform.x + 8, transform.y - 5, 7, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(transform.x - 8, transform.y - 5, 3, 0, Math.PI * 2);
            ctx.arc(transform.x + 8, transform.y - 5, 3, 0, Math.PI * 2);
            ctx.fill();
            
            player.weapons.forEach((w, i) => {
                const a = (i / player.weapons.length) * Math.PI * 2 + Date.now() / 1000;
                const wx = transform.x + Math.cos(a) * 60;
                const wy = transform.y + Math.sin(a) * 60;
                
                ctx.fillStyle = w.color.replace(')', ', 0.2)').replace('rgb', 'rgba');
                ctx.beginPath();
                ctx.arc(wx, wy, 22, 0, Math.PI * 2);
                ctx.fill();
                
                ctx.fillStyle = w.color;
                ctx.font = 'bold 26px serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(w.icon, wx, wy);
                
                ctx.strokeStyle = w.color;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(wx, wy, 18, 0, Math.PI * 2);
                ctx.stroke();
                
                ctx.strokeStyle = w.color.replace(')', ', 0.3)').replace('rgb', 'rgba');
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(transform.x, transform.y);
                ctx.lineTo(wx, wy);
                ctx.stroke();
            });
        }
    }
}
