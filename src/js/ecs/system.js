export class System {
    constructor() {
        this.world = null;
        this.enabled = true;
    }

    setWorld(world) {
        this.world = world;
    }

    getEntitiesWithComponents(...componentTypes) {
        if (!this.world) return [];
        return this.world.entityManager.getEntitiesWithComponents(...componentTypes);
    }

    update(dt) {
        // 子类重写此方法
    }

    render(ctx) {
        // 子类重写此方法
    }
}

export class SystemManager {
    constructor() {
        this.systems = [];
        this.world = null;
    }

    setWorld(world) {
        this.world = world;
        this.systems.forEach(system => system.setWorld(world));
    }

    addSystem(system) {
        this.systems.push(system);
        if (this.world) {
            system.setWorld(this.world);
        }
        return this;
    }

    removeSystem(systemClass) {
        const index = this.systems.findIndex(s => s instanceof systemClass);
        if (index !== -1) {
            this.systems.splice(index, 1);
        }
        return this;
    }

    getSystem(systemClass) {
        return this.systems.find(s => s instanceof systemClass);
    }

    update(dt) {
        this.systems.forEach(system => {
            if (system.enabled) {
                system.update(dt);
            }
        });
    }

    render(ctx) {
        this.systems.forEach(system => {
            if (system.enabled) {
                system.render(ctx);
            }
        });
    }

    clear() {
        this.systems = [];
    }
}
