import { System, Transform, Velocity, Renderer, EnemyAI, Bullet, Particle, Gem, Obstacle, RandomEvent, Explosion, Health, Player, PoolManager } from '../ecs/index.js';
import { ENEMY_TYPES } from '../data.js';

export class PerformanceSystem extends System {
    constructor() {
        super();
        this.poolManager = new PoolManager();
        this.entityTypeCounts = new Map();
        this.frameCount = 0;
        this.lastLogTime = 0;
    }

    initPools() {
        this.poolManager.registerPool(
            'enemy',
            () => ({
                transform: new Transform(0, 0),
                velocity: new Velocity(0, 0),
                enemyAI: null,
                health: null,
                renderer: null,
                active: false,
                entityId: null
            }),
            (obj, x, y, type, wave) => {
                obj.transform.x = x;
                obj.transform.y = y;
                obj.active = true;
                
                const td = ENEMY_TYPES[type];
                const hp = (15 + wave * 8) * td.hp;
                
                obj.enemyAI = new EnemyAI(type, wave);
                obj.enemyAI.speed = (1.6 + wave * 0.06) * td.speed;
                obj.enemyAI.flying = td.flying || false;
                obj.enemyAI.reward = td.reward;
                
                obj.health = new Health(hp);
                obj.renderer = new Renderer(td.color, td.radius, 'circle');
            }
        );
        
        this.poolManager.registerPool(
            'bullet',
            () => ({
                transform: new Transform(0, 0),
                velocity: new Velocity(0, 0),
                bullet: null,
                renderer: null,
                active: false,
                entityId: null
            }),
            (obj, x, y, vx, vy, config) => {
                obj.transform.x = x;
                obj.transform.y = y;
                obj.velocity.vx = vx;
                obj.velocity.vy = vy;
                obj.active = true;
                
                obj.bullet = new Bullet(config);
                obj.renderer = new Renderer(config.color || '#fff', config.radius || 5, 'circle');
            }
        );
        
        this.poolManager.registerPool(
            'particle',
            () => ({
                transform: new Transform(0, 0),
                velocity: new Velocity(0, 0),
                particle: null,
                renderer: null,
                active: false,
                entityId: null
            }),
            (obj, x, y, vx, vy, config) => {
                obj.transform.x = x;
                obj.transform.y = y;
                obj.velocity.vx = vx;
                obj.velocity.vy = vy;
                obj.active = true;
                
                obj.particle = new Particle(config);
                obj.renderer = new Renderer(config.color || '#fff', config.size || 3, 'particle');
            }
        );
        
        this.poolManager.registerPool(
            'gem',
            () => ({
                transform: new Transform(0, 0),
                renderer: null,
                active: false,
                entityId: null
            }),
            (obj, x, y) => {
                obj.transform.x = x;
                obj.transform.y = y;
                obj.active = true;
                obj.renderer = new Renderer('#22d3ee', 4, 'gem');
            }
        );
    }

    update(dt) {
        this.frameCount++;
        
        if (Date.now() - this.lastLogTime > 5000) {
            this.logPerformanceStats();
            this.lastLogTime = Date.now();
        }
    }

    acquireEnemy(x, y, type, wave) {
        const pool = this.poolManager.getPool('enemy');
        if (!pool) return null;
        
        const obj = pool.acquire(x, y, type, wave);
        
        const entity = this.world.createEntity();
        entity.addComponent(obj.transform);
        entity.addComponent(obj.velocity);
        entity.addComponent(obj.enemyAI);
        entity.addComponent(obj.health);
        entity.addComponent(obj.renderer);
        
        obj.entityId = entity.id;
        
        this.incrementCount('enemy');
        return entity;
    }

    releaseEnemy(entity) {
        const pool = this.poolManager.getPool('enemy');
        if (!pool) {
            this.world.removeEntity(entity.id);
            return;
        }
        
        const enemies = this.getEntitiesWithComponents(Transform, EnemyAI);
        for (const e of enemies) {
            if (e.id === entity.id) {
                this.decrementCount('enemy');
                this.world.removeEntity(entity.id);
                break;
            }
        }
    }

    spawnEnemyFromPool(wave) {
        const s = Math.floor(Math.random() * 4);
        let x, y;
        if (s === 0) { x = Math.random() * 1000; y = -50; }
        else if (s === 1) { x = 1050; y = Math.random() * 700; }
        else if (s === 2) { x = Math.random() * 1000; y = 750; }
        else { x = -50; y = Math.random() * 700; }
        
        const r = Math.random();
        let typeKey = 'basic';
        if (wave >= 3 && r < 0.15) typeKey = 'flyer';
        else if (wave >= 5 && r < 0.25) typeKey = 'summoner';
        else if (wave >= 7 && r < 0.35) typeKey = 'tank';
        else if (r < 0.1) typeKey = 'ranger';
        else if (r < 0.3) typeKey = 'charger';
        
        return this.acquireEnemy(x, y, typeKey, wave);
    }

    spawnBulletFromPool(x, y, targetX, targetY, config) {
        const pool = this.poolManager.getPool('bullet');
        if (!pool) {
            const entity = this.world.createEntity();
            entity.addComponent(new Transform(x, y));
            
            const angle = Math.atan2(targetY - y, targetX - x);
            entity.addComponent(new Velocity(
                Math.cos(angle) * config.bulletSpeed || 10,
                Math.sin(angle) * config.bulletSpeed || 10
            ));
            
            entity.addComponent(new Bullet(config));
            entity.addComponent(new Renderer(config.color || '#fff', config.radius || 5, 'circle'));
            
            this.incrementCount('bullet');
            return entity;
        }
        
        const angle = Math.atan2(targetY - y, targetX - x);
        const vx = Math.cos(angle) * (config.bulletSpeed || 10);
        const vy = Math.sin(angle) * (config.bulletSpeed || 10);
        
        const obj = pool.acquire(x, y, vx, vy, config);
        
        const entity = this.world.createEntity();
        entity.addComponent(obj.transform);
        entity.addComponent(obj.velocity);
        entity.addComponent(obj.bullet);
        entity.addComponent(obj.renderer);
        
        obj.entityId = entity.id;
        
        this.incrementCount('bullet');
        return entity;
    }

    spawnParticleFromPool(x, y, vx, vy, config) {
        const pool = this.poolManager.getPool('particle');
        if (!pool) {
            const entity = this.world.createEntity();
            entity.addComponent(new Transform(x, y));
            entity.addComponent(new Velocity(vx, vy));
            entity.addComponent(new Particle(config));
            entity.addComponent(new Renderer(config.color || '#fff', config.size || 3, 'particle'));
            
            this.incrementCount('particle');
            return entity;
        }
        
        const obj = pool.acquire(x, y, vx, vy, config);
        
        const entity = this.world.createEntity();
        entity.addComponent(obj.transform);
        entity.addComponent(obj.velocity);
        entity.addComponent(obj.particle);
        entity.addComponent(obj.renderer);
        
        obj.entityId = entity.id;
        
        this.incrementCount('particle');
        return entity;
    }

    spawnGemFromPool(x, y) {
        const pool = this.poolManager.getPool('gem');
        if (!pool) {
            const entity = this.world.createEntity();
            entity.addComponent(new Transform(x, y));
            entity.addComponent(new Renderer('#22d3ee', 4, 'gem'));
            
            this.incrementCount('gem');
            return entity;
        }
        
        const obj = pool.acquire(x, y);
        
        const entity = this.world.createEntity();
        entity.addComponent(obj.transform);
        entity.addComponent(obj.renderer);
        
        obj.entityId = entity.id;
        
        this.incrementCount('gem');
        return entity;
    }

    incrementCount(type) {
        const current = this.entityTypeCounts.get(type) || 0;
        this.entityTypeCounts.set(type, current + 1);
    }

    decrementCount(type) {
        const current = this.entityTypeCounts.get(type) || 0;
        this.entityTypeCounts.set(type, Math.max(0, current - 1));
    }

    getCount(type) {
        return this.entityTypeCounts.get(type) || 0;
    }

    logPerformanceStats() {
        const stats = this.poolManager.getStats();
        console.log('=== Performance Stats ===');
        console.log('Active Entities:', this.entityTypeCounts);
        console.log('Pool Stats:', stats);
        console.log('Frame Count:', this.frameCount);
        console.log('========================');
    }

    clearAllPools() {
        this.poolManager.clearAll();
        this.entityTypeCounts.clear();
    }
}
