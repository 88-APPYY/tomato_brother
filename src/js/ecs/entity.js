export class Entity {
    constructor(id) {
        this.id = id;
        this.components = new Map();
    }

    addComponent(component) {
        this.components.set(component.constructor.name, component);
        return this;
    }

    getComponent(componentType) {
        return this.components.get(componentType.name);
    }

    hasComponent(componentType) {
        return this.components.has(componentType.name);
    }

    removeComponent(componentType) {
        this.components.delete(componentType.name);
        return this;
    }
}

export class EntityManager {
    constructor() {
        this.entities = new Map();
        this.nextId = 0;
    }

    createEntity() {
        const id = this.nextId++;
        const entity = new Entity(id);
        this.entities.set(id, entity);
        return entity;
    }

    getEntity(id) {
        return this.entities.get(id);
    }

    removeEntity(id) {
        this.entities.delete(id);
    }

    getAllEntities() {
        return Array.from(this.entities.values());
    }

    getEntitiesWithComponents(...componentTypes) {
        return this.getAllEntities().filter(entity => {
            return componentTypes.every(type => entity.hasComponent(type));
        });
    }

    clear() {
        this.entities.clear();
        this.nextId = 0;
    }
}
