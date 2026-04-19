export class QuadTree {
    constructor(bounds, maxObjects = 10, maxLevels = 4) {
        this.bounds = bounds;
        this.maxObjects = maxObjects;
        this.maxLevels = maxLevels;
        this.level = 0;
        this.objects = [];
        this.nodes = [];
    }

    clear() {
        this.objects = [];
        for (let i = 0; i < this.nodes.length; i++) {
            if (this.nodes[i]) {
                this.nodes[i].clear();
                this.nodes[i] = null;
            }
        }
        this.nodes = [];
    }

    split() {
        const subWidth = this.bounds.width / 2;
        const subHeight = this.bounds.height / 2;
        const x = this.bounds.x;
        const y = this.bounds.y;

        this.nodes[0] = new QuadTree(
            { x: x + subWidth, y: y, width: subWidth, height: subHeight },
            this.maxObjects,
            this.maxLevels
        );
        this.nodes[1] = new QuadTree(
            { x: x, y: y, width: subWidth, height: subHeight },
            this.maxObjects,
            this.maxLevels
        );
        this.nodes[2] = new QuadTree(
            { x: x, y: y + subHeight, width: subWidth, height: subHeight },
            this.maxObjects,
            this.maxLevels
        );
        this.nodes[3] = new QuadTree(
            { x: x + subWidth, y: y + subHeight, width: subWidth, height: subHeight },
            this.maxObjects,
            this.maxLevels
        );

        for (let i = 0; i < 4; i++) {
            this.nodes[i].level = this.level + 1;
        }
    }

    getIndex(obj) {
        const verticalMidpoint = this.bounds.x + (this.bounds.width / 2);
        const horizontalMidpoint = this.bounds.y + (this.bounds.height / 2);

        let x, y, width, height;
        if (obj.rect !== undefined) {
            x = obj.rect.x;
            y = obj.rect.y;
            width = obj.rect.width;
            height = obj.rect.height;
        } else {
            x = obj.x;
            y = obj.y;
            width = obj.width;
            height = obj.height;
        }

        const canFitLeft = x + width <= verticalMidpoint;
        const canFitRight = x >= verticalMidpoint;
        const canFitTop = y + height <= horizontalMidpoint;
        const canFitBottom = y >= horizontalMidpoint;

        if (canFitLeft && canFitTop) return 1;
        if (canFitLeft && canFitBottom) return 2;
        if (canFitRight && canFitTop) return 0;
        if (canFitRight && canFitBottom) return 3;

        return -1;
    }

    insert(rect) {
        if (this.nodes.length) {
            const index = this.getIndex(rect);
            if (index !== -1) {
                this.nodes[index].insert(rect);
                return;
            }
        }

        this.objects.push(rect);

        if (this.objects.length > this.maxObjects && this.level < this.maxLevels) {
            if (!this.nodes.length) {
                this.split();
            }

            let i = 0;
            while (i < this.objects.length) {
                const index = this.getIndex(this.objects[i]);
                if (index !== -1) {
                    this.nodes[index].insert(this.objects.splice(i, 1)[0]);
                } else {
                    i++;
                }
            }
        }
    }

    retrieve(rect) {
        const index = this.getIndex(rect);
        let returnObjects = [...this.objects];

        if (this.nodes.length) {
            if (index !== -1) {
                returnObjects = returnObjects.concat(this.nodes[index].retrieve(rect));
            } else {
                for (let i = 0; i < this.nodes.length; i++) {
                    returnObjects = returnObjects.concat(this.nodes[i].retrieve(rect));
                }
            }
        }

        return returnObjects;
    }
}

export class CircleCollider {
    constructor(x, y, radius, entity = null) {
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.entity = entity;
        this.width = radius * 2;
        this.height = radius * 2;
    }

    getRect() {
        return {
            x: this.x - this.radius,
            y: this.y - this.radius,
            width: this.width,
            height: this.height
        };
    }

    intersects(other) {
        const dx = this.x - other.x;
        const dy = this.y - other.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance < this.radius + other.radius;
    }
}
