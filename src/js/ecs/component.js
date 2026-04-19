export class Component {
    constructor() {
        this.entityId = null;
    }
}

export class Transform extends Component {
    constructor(x = 0, y = 0) {
        super();
        this.x = x;
        this.y = y;
    }
}

export class Velocity extends Component {
    constructor(vx = 0, vy = 0) {
        super();
        this.vx = vx;
        this.vy = vy;
    }
}

export class Renderer extends Component {
    constructor(color = '#fff', radius = 10, type = 'circle') {
        super();
        this.color = color;
        this.radius = radius;
        this.type = type;
        this.alpha = 1;
        this.isHit = false;
        this.hitTimer = 0;
    }
}

export class Health extends Component {
    constructor(maxHp = 100) {
        super();
        this.maxHp = maxHp;
        this.currentHp = maxHp;
    }

    takeDamage(amount) {
        this.currentHp = Math.max(0, this.currentHp - amount);
        return this.currentHp <= 0;
    }

    heal(amount) {
        this.currentHp = Math.min(this.maxHp, this.currentHp + amount);
    }

    isDead() {
        return this.currentHp <= 0;
    }
}

export class EnemyAI extends Component {
    constructor(type = 'basic', wave = 1) {
        super();
        this.type = type;
        this.wave = wave;
        this.state = 'follow';
        this.stateTimer = 0;
        this.lastShot = 0;
        this.summonCooldown = 0;
        this.flying = false;
        this.reward = 1;
        this.dvx = 0;
        this.dvy = 0;
    }
}

export class Player extends Component {
    constructor() {
        super();
        this.speed = 4.5;
        this.radius = 25;
        this.materials = 0;
        this.exp = 0;
        this.nextExp = 25;
        this.lvl = 1;
        this.dmgMod = 1;
        this.asMod = 1;
        this.critChance = 0.05;
        this.lifeSteal = 0;
        this.armor = 0;
        this.dodge = 0;
        this.pickupRange = 160;
        this.weapons = [];
        this.equipment = [null, null];
        this.regenRate = 0;
        this.inBuffZone = false;
        this.joystickActive = false;
        this.joystickX = 0;
        this.joystickY = 0;
        this.keys = {};
    }
}

export class Weapon extends Component {
    constructor(config = {}) {
        super();
        this.id = config.id || 'pistol';
        this.name = config.name || '核心手枪';
        this.icon = config.icon || '🎯';
        this.baseDmg = config.baseDmg || 25;
        this.baseFire = config.baseFire || 400;
        this.baseRange = config.baseRange || 650;
        this.cost = config.cost || 10;
        this.speed = config.speed || 15;
        this.type = config.type || 'bullet';
        this.tier = config.tier || 1;
        this.damage = config.damage || this.baseDmg;
        this.fireRate = config.fireRate || this.baseFire;
        this.range = config.range || this.baseRange;
        this.color = config.color || '#94a3b8';
        this.bulletSpeed = this.speed;
        this.lastFire = 0;
        this.pellets = config.pellets || 0;
        this.radius = config.radius || 0;
    }
}

export class Bullet extends Component {
    constructor(config = {}) {
        super();
        this.damage = config.damage || 10;
        this.isEnemy = config.isEnemy || false;
        this.isCrit = config.isCrit || false;
        this.radius = config.radius || 5;
        this.life = config.life || 100;
        this.weapon = config.weapon || null;
        this.hitList = new Set();
    }
}

export class Particle extends Component {
    constructor(config = {}) {
        super();
        this.color = config.color || '#fff';
        this.size = config.size || 3;
        this.life = config.life || 1;
        this.maxLife = this.life;
        this.gravity = config.gravity || 0.2;
    }
}

export class Gem extends Component {
    constructor() {
        super();
    }
}

export class Obstacle extends Component {
    constructor(width = 60, height = 60) {
        super();
        this.width = width;
        this.height = height;
    }
}

export class RandomEvent extends Component {
    constructor(type = 'airdrop') {
        super();
        this.type = type;
        this.radius = type === 'airdrop' ? 40 : 100;
        this.life = type === 'airdrop' ? 999999 : 300;
        this.collected = false;
        this.lastDmg = 0;
    }
}

export class Explosion extends Component {
    constructor(config = {}) {
        super();
        this.radius = config.radius || 150;
        this.damage = config.damage || 85;
        this.life = config.life || 15;
        this.hasDealtDamage = false;
    }
}

export class Knockback extends Component {
    constructor(config = {}) {
        super();
        this.vx = config.vx || 0;
        this.vy = config.vy || 0;
        this.friction = config.friction || 0.85;
        this.minSpeed = config.minSpeed || 0.1;
    }

    isActive() {
        return Math.abs(this.vx) > this.minSpeed || Math.abs(this.vy) > this.minSpeed;
    }
}

export class HitEffect extends Component {
    constructor(config = {}) {
        super();
        this.flashDuration = config.flashDuration || 5;
        this.flashCounter = 0;
        this.isFlashing = false;
        this.originalColor = config.originalColor || null;
        this.flashColor = config.flashColor || '#fff';
        this.scale = 1;
        this.scaleTarget = 1;
        this.scaleSpeed = config.scaleSpeed || 0.15;
    }
}

export class FreezeFrame extends Component {
    constructor(config = {}) {
        super();
        this.duration = config.duration || 5;
        this.elapsed = 0;
        this.isActive = false;
    }
}
