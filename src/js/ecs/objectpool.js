export class ObjectPool {
    constructor(createFn, resetFn, initialSize = 10) {
        this.createFn = createFn;
        this.resetFn = resetFn;
        this.pool = [];
        this.activeCount = 0;

        for (let i = 0; i < initialSize; i++) {
            this.pool.push(this.createFn());
        }
    }

    acquire(...args) {
        let obj;
        if (this.pool.length > 0) {
            obj = this.pool.pop();
        } else {
            obj = this.createFn();
        }
        
        if (this.resetFn) {
            this.resetFn(obj, ...args);
        }
        this.activeCount++;
        return obj;
    }

    release(obj) {
        if (!obj) return;
        this.pool.push(obj);
        this.activeCount--;
    }

    releaseAll(objects) {
        objects.forEach(obj => this.release(obj));
    }

    clear() {
        this.pool = [];
        this.activeCount = 0;
    }

    getStats() {
        return {
            total: this.pool.length + this.activeCount,
            active: this.activeCount,
            available: this.pool.length
        };
    }
}

export class PoolManager {
    constructor() {
        this.pools = new Map();
    }

    registerPool(name, createFn, resetFn, initialSize = 10) {
        const pool = new ObjectPool(createFn, resetFn, initialSize);
        this.pools.set(name, pool);
        return pool;
    }

    getPool(name) {
        return this.pools.get(name);
    }

    acquire(name, ...args) {
        const pool = this.pools.get(name);
        if (!pool) return null;
        return pool.acquire(...args);
    }

    release(name, obj) {
        const pool = this.pools.get(name);
        if (pool) {
            pool.release(obj);
        }
    }

    clearAll() {
        this.pools.forEach(pool => pool.clear());
    }

    getStats() {
        const stats = {};
        this.pools.forEach((pool, name) => {
            stats[name] = pool.getStats();
        });
        return stats;
    }
}
