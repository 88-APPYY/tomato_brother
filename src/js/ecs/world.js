import { EntityManager } from './entity.js';
import { SystemManager } from './system.js';

export class World {
    constructor() {
        this.entityManager = new EntityManager();
        this.systemManager = new SystemManager();
        this.systemManager.setWorld(this);
        this.resources = new Map();
    }

    createEntity() {
        return this.entityManager.createEntity();
    }

    getEntity(id) {
        return this.entityManager.getEntity(id);
    }

    removeEntity(id) {
        this.entityManager.removeEntity(id);
    }

    addSystem(system) {
        this.systemManager.addSystem(system);
        return this;
    }

    getSystem(systemClass) {
        return this.systemManager.getSystem(systemClass);
    }

    setResource(name, value) {
        this.resources.set(name, value);
        return this;
    }

    getResource(name) {
        return this.resources.get(name);
    }

    update(dt) {
        this.systemManager.update(dt);
    }

    render(ctx) {
        this.systemManager.render(ctx);
    }

    clear() {
        this.entityManager.clear();
        this.systemManager.clear();
        this.resources.clear();
    }
}
