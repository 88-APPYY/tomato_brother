import { RANDOM_EVENTS, ENEMY_TYPES } from './data.js';

export class Particle {
    constructor(x, y, color, size = 3) {
        this.x = x; this.y = y; this.color = color; this.size = size;
        this.vx = (Math.random() - 0.5) * 8;
        this.vy = (Math.random() - 0.5) * 8;
        this.life = 1; this.maxLife = 1;
        this.gravity = 0.2;
    }
    update() {
        this.x += this.vx; this.y += this.vy;
        this.vy += this.gravity;
        this.vx *= 0.98; this.vy *= 0.98;
        this.life -= 0.02;
    }
    draw(ctx) {
        const alpha = this.life / this.maxLife;
        ctx.fillStyle = this.color.replace(')', `,${alpha})`).replace('rgb', 'rgba');
        ctx.fillRect(this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);
    }
}

export class Obstacle {
    constructor(x, y, w, h) {
        this.x = x; this.y = y; this.w = w; this.h = h;
    }
    draw(ctx) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(this.x, this.y, this.w, this.h);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.strokeRect(this.x, this.y, this.w, this.h);
    }
    collidesWith(x, y, r) {
        const cx = Math.max(this.x, Math.min(x, this.x + this.w));
        const cy = Math.max(this.y, Math.min(y, this.y + this.h));
        return Math.hypot(x - cx, y - cy) < r;
    }
}

export class RandomEvent {
    constructor(type, x, y, gameRef) {
        this.type = type; this.x = x; this.y = y; this.game = gameRef;
        this.radius = type === 'airdrop' ? 40 : 100;
        this.life = type === 'airdrop' ? 999 : 300;
        this.collected = false;
        const ev = RANDOM_EVENTS.find(e => e.id === type);
        this.icon = ev.icon; this.color = ev.color;
    }
    update(player) {
        if (this.type === 'airdrop' && !this.collected) {
            if (Math.hypot(this.x - player.x, this.y - player.y) < this.radius + player.radius) {
                this.collected = true;
                player.materials += 50;
                this.game.showNotification('📦 空投补给 +50💰', '#fbbf24');
                this.game.audio.collect();
                return false;
            }
        } else if (this.type === 'buff_zone') {
            if (Math.hypot(this.x - player.x, this.y - player.y) < this.radius) player.inBuffZone = true;
            this.life--;
        } else if (this.type === 'trap') {
            if (Math.hypot(this.x - player.x, this.y - player.y) < this.radius && Date.now() - (this.lastDmg || 0) > 1000) {
                this.game.hurtPlayer(5);
                this.lastDmg = Date.now();
            }
            this.life--;
        }
        return this.life > 0 || (this.type === 'airdrop' && !this.collected);
    }
    draw(ctx) {
        if (this.collected) return;
        ctx.save();
        if (this.type === 'airdrop') {
            ctx.fillStyle = this.color;
            ctx.font = 'bold 40px serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(this.icon, this.x, this.y);
            ctx.strokeStyle = this.color; ctx.lineWidth = 3;
            ctx.globalAlpha = Math.sin(Date.now() / 200) * 0.3 + 0.7;
            ctx.beginPath(); ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2); ctx.stroke();
        } else {
            ctx.fillStyle = this.color.replace(')', ', 0.1)').replace('rgb', 'rgba');
            ctx.beginPath(); ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = this.color; ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]); ctx.stroke(); ctx.setLineDash([]);
            ctx.font = 'bold 30px serif'; ctx.fillStyle = this.color;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(this.icon, this.x, this.y);
        }
        ctx.restore();
    }
}

export class Bullet {
    constructor(x, y, tx, ty, w, isEnemy = false, gameRef) {
        this.x = x; this.y = y; this.weapon = w; this.isEnemy = isEnemy; this.game = gameRef;
        this.damage = isEnemy ? w.damage : (w.damage * gameRef.player.dmgMod);
        this.isCrit = !isEnemy && Math.random() < gameRef.player.critChance;
        if (this.isCrit) this.damage *= 2;
        const angle = Math.atan2(ty - y, tx - x);
        this.vx = Math.cos(angle) * w.bulletSpeed;
        this.vy = Math.sin(angle) * w.bulletSpeed;
        this.radius = isEnemy ? 6 : (w.type === 'aoe' ? 12 : 5);
        this.life = w.range / w.bulletSpeed;
        this.hitList = new Set();
    }
    update() { this.x += this.vx; this.y += this.vy; this.life--; }
    draw(ctx) {
        ctx.fillStyle = this.isEnemy ? '#f44' : (this.isCrit ? '#fb0' : this.weapon.color);
        ctx.beginPath(); ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2); ctx.fill();
    }
}

export class Enemy {
    constructor(wave, gameRef) {
        this.game = gameRef;
        const s = Math.floor(Math.random() * 4);
        if (s === 0)      { this.x = Math.random() * 1000; this.y = -50; }
        else if (s === 1) { this.x = 1050; this.y = Math.random() * 700; }
        else if (s === 2) { this.x = Math.random() * 1000; this.y = 750; }
        else              { this.x = -50;  this.y = Math.random() * 700; }

        const r = Math.random();
        let typeKey = 'basic';
        if (wave >= 3 && r < 0.15)       typeKey = 'flyer';
        else if (wave >= 5 && r < 0.25)  typeKey = 'summoner';
        else if (wave >= 7 && r < 0.35)  typeKey = 'tank';
        else if (r < 0.1)                typeKey = 'ranger';
        else if (r < 0.3)                typeKey = 'charger';

        this.type = typeKey;
        const td = ENEMY_TYPES[typeKey];
        this.hp = (15 + wave * 8) * td.hp;
        this.maxHp = this.hp;
        this.speed = (1.6 + wave * 0.06) * td.speed;
        this.radius = td.radius;
        this.color = td.color;
        this.reward = td.reward;
        this.isHit = 0; this.state = 'follow'; this.stT = 0; this.ls = 0;
        this.summonCooldown = 0;
        this.flying = td.flying || false;
    }

    update(p) {
        if (this.isHit > 0) this.isHit--;
        const d = Math.hypot(p.y - this.y, p.x - this.x);
        const a = Math.atan2(p.y - this.y, p.x - this.x);

        switch (this.type) {
            case 'basic':
            case 'tank':
                this.x += Math.cos(a) * this.speed;
                this.y += Math.sin(a) * this.speed;
                break;
            case 'charger':
                if (this.state === 'follow') {
                    this.x += Math.cos(a) * this.speed; this.y += Math.sin(a) * this.speed;
                    if (d < 280) { this.state = 'chg'; this.stT = 45; }
                } else if (this.state === 'chg') {
                    if (--this.stT <= 0) { this.state = 'dash'; this.stT = 20; this.dvx = Math.cos(a) * this.speed * 8; this.dvy = Math.sin(a) * this.speed * 8; }
                } else {
                    this.x += this.dvx; this.y += this.dvy;
                    if (--this.stT <= 0) this.state = 'follow';
                }
                break;
            case 'ranger':
                if (d > 350)      { this.x += Math.cos(a) * this.speed; this.y += Math.sin(a) * this.speed; }
                else if (d < 300) { this.x -= Math.cos(a) * this.speed; this.y -= Math.sin(a) * this.speed; }
                if (Date.now() - this.ls > 2500) {
                    this.game.enemyBullets.push(new Bullet(this.x, this.y, p.x, p.y, { damage: 10, bulletSpeed: 6, range: 650, color: '#f44' }, true, this.game));
                    this.ls = Date.now();
                }
                break;
            case 'flyer':
                this.x += Math.cos(a) * this.speed;
                this.y += Math.sin(a) * this.speed + Math.sin(Date.now() / 300 + this.x) * 3;
                break;
            case 'summoner':
                if (d > 400)      { this.x += Math.cos(a) * this.speed; this.y += Math.sin(a) * this.speed; }
                else if (d < 350) { this.x -= Math.cos(a) * this.speed; this.y -= Math.sin(a) * this.speed; }
                if (Date.now() - this.summonCooldown > 5000) {
                    const minion = new Enemy(1, this.game);
                    minion.x = this.x; minion.y = this.y;
                    minion.type = 'basic'; minion.hp = this.maxHp * 0.3; minion.maxHp = minion.hp; minion.radius = 15;
                    this.game.enemies.push(minion);
                    this.summonCooldown = Date.now();
                    this.game.spawnParticles(this.x, this.y, '#c0f', 15);
                }
                break;
        }

        if (!this.flying) {
            this.game.obstacles.forEach(obs => {
                if (obs.collidesWith(this.x, this.y, this.radius)) {
                    this.x -= Math.cos(a) * this.speed * 2;
                    this.y -= Math.sin(a) * this.speed * 2;
                }
            });
        }
    }

    draw(ctx) {
        let c = this.isHit > 0 ? '#fff' : this.color;
        if (this.state === 'chg' && Math.floor(Date.now() / 70) % 2 === 0) c = '#f60';
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2); ctx.fill();
        if (this.flying) {
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath(); ctx.ellipse(this.x, this.y + this.radius + 5, this.radius * 0.6, this.radius * 0.3, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(this.x - 8, this.y - 5, 6, 0, Math.PI * 2); ctx.arc(this.x + 8, this.y - 5, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.arc(this.x - 8, this.y - 5, 2.5, 0, Math.PI * 2); ctx.arc(this.x + 8, this.y - 5, 2.5, 0, Math.PI * 2); ctx.fill();
        if (this.type === 'summoner') {
            ctx.fillStyle = '#fff'; ctx.font = 'bold 20px serif'; ctx.textAlign = 'center';
            ctx.fillText('👑', this.x, this.y - this.radius - 10);
        }
        if (this.type === 'tank') {
            ctx.strokeStyle = '#666'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.arc(this.x, this.y, this.radius - 5, 0, Math.PI * 2); ctx.stroke();
        }
    }
}
