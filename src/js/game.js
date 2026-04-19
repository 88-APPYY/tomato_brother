import { DigitalAudioManager } from './audio.js';
import { TIERS, SCENES, WEAPONS_DB, EQUIPMENT_DB, RANDOM_EVENTS, UPGRADES_DB } from './data.js';
import { Particle, Obstacle, RandomEvent, Bullet, Enemy } from './entities.js';

export const game = {
    canvas: null, ctx: null, audio: null,
    player: {
        x: 500, y: 350, radius: 25, speed: 4.5, hp: 80, maxHp: 80,
        materials: 0, exp: 0, nextExp: 25, lvl: 1,
        dmgMod: 1, asMod: 1, critChance: 0.05, lifeSteal: 0,
        armor: 0, dodge: 0, pickupRange: 160,
        weapons: [], keys: {}, equipment: [null, null],
        regenRate: 0, inBuffZone: false,
        joystickActive: false, joystickX: 0, joystickY: 0
    },
    enemies: [], bullets: [], enemyBullets: [], gems: [],
    explosions: [], particles: [], obstacles: [], events: [],
    wave: 1, timer: 30, state: 'start', lastFrame: 0,
    spawnTimer: 0, shake: 0, selectedWepIdx: -1,
    eventTimer: 0, regenTimer: 0,

    init() {
        this.audio = new DigitalAudioManager();
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        window.addEventListener('keydown', e => this.player.keys[e.code] = true);
        window.addEventListener('keyup',   e => this.player.keys[e.code] = false);
        try { this.initMobileControls(); } catch(e) { console.warn('移动端控制初始化失败:', e); }
        document.getElementById('start-btn').onclick = () => { this.audio.init(); this.startWave(); };
        document.getElementById('next-wave-btn').onclick = () => this.startWave();
        document.getElementById('mute-btn').onclick = e => {
            this.audio.isMuted = !this.audio.isMuted;
            e.target.innerText = `音频: ${this.audio.isMuted ? '关闭' : '开启'}`;
        };
        if (!this.player.weapons.length) this.player.weapons.push(this.createWeapon('pistol', 1));
        this.updateEquipmentUI();
        this.loop(0);
    },

    resizeCanvas() {
        const ratio = Math.min(window.innerWidth / 1000, window.innerHeight / 700);
        this.canvas.width = 1000; this.canvas.height = 700;
        this.canvas.style.width  = (1000 * ratio) + 'px';
        this.canvas.style.height = (700  * ratio) + 'px';
    },

    initMobileControls() {
        const joystick = document.getElementById('joystick');
        const stick    = document.getElementById('joystick-stick');
        if (!joystick || !stick) return;
        let active = false, startX = 0, startY = 0;
        const maxDist = 40;
        const onStart = e => {
            e.preventDefault(); active = true; joystick.classList.add('active');
            const r = joystick.getBoundingClientRect();
            startX = r.left + r.width / 2; startY = r.top + r.height / 2;
            if (navigator.vibrate) navigator.vibrate(10);
        };
        const onMove = e => {
            if (!active) return; e.preventDefault();
            const t = e.touches ? e.touches[0] : e;
            const dx = t.clientX - startX, dy = t.clientY - startY;
            const dist = Math.min(Math.hypot(dx, dy), maxDist);
            const ang  = Math.atan2(dy, dx);
            const sx = Math.cos(ang) * dist, sy = Math.sin(ang) * dist;
            stick.style.transform = `translate(calc(-50% + ${sx}px), calc(-50% + ${sy}px))`;
            this.player.joystickActive = true;
            this.player.joystickX = sx / maxDist;
            this.player.joystickY = sy / maxDist;
        };
        const onEnd = () => {
            if (!active) return; active = false; joystick.classList.remove('active');
            stick.style.transform = 'translate(-50%, -50%)';
            this.player.joystickActive = false; this.player.joystickX = 0; this.player.joystickY = 0;
            if (navigator.vibrate) navigator.vibrate(5);
        };
        joystick.addEventListener('touchstart', onStart, { passive: false });
        document.addEventListener('touchmove',  onMove,  { passive: false });
        document.addEventListener('touchend',   onEnd);
        document.addEventListener('touchcancel',onEnd);
        joystick.addEventListener('mousedown', onStart);
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup',   onEnd);
    },

    showNotification(text, color) {
        const n = document.getElementById('event-notification');
        n.innerText = text; n.style.borderColor = color; n.style.color = color;
        n.classList.remove('hidden');
        setTimeout(() => n.classList.add('hidden'), 2500);
    },

    spawnParticles(x, y, color, count = 10) {
        for (let i = 0; i < count; i++) this.particles.push(new Particle(x, y, color, Math.random() * 4 + 2));
    },

    updateEquipmentUI() {
        this.player.equipment.forEach((eq, idx) => {
            const slot = document.getElementById(`equip-slot-${idx}`);
            if (!slot) return;
            if (eq) { slot.innerText = eq.icon; slot.classList.add('equipped'); slot.title = `${eq.name}: ${eq.desc}`; }
            else    { slot.innerText = ''; slot.classList.remove('equipped'); slot.title = `装备槽${idx + 1}`; }
        });
    },

    equipItem(item) {
        const idx = this.player.equipment.findIndex(e => e === null);
        if (idx === -1) return false;
        this.player.equipment[idx] = item;
        item.effect(this.player);
        this.updateEquipmentUI();
        this.showNotification(`装备: ${item.name}`, '#00f2ff');
        return true;
    },

    createWeapon(id, tier) {
        const t = WEAPONS_DB.find(x => x.id === id);
        const i = TIERS[tier];
        return { ...t, tier, damage: Math.round(t.baseDmg * i.power), fireRate: Math.round(t.baseFire / (0.7 + tier * 0.3)), range: Math.round(t.baseRange * (1.0 + tier * 0.1)), color: i.color, bulletSpeed: t.speed, lastFire: 0 };
    },

    generateObstacles() {
        this.obstacles = [];
        const count = 3 + Math.floor(this.wave / 3);
        for (let i = 0; i < count; i++) {
            const x = Math.random() * 800 + 100, y = Math.random() * 500 + 100;
            const w = Math.random() * 80 + 60,   h = Math.random() * 80 + 60;
            if (Math.hypot(x - 500, y - 350) > 150) this.obstacles.push(new Obstacle(x, y, w, h));
        }
    },

    spawnRandomEvent() {
        const ev = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
        if (Math.random() < ev.chance) {
            const x = Math.random() * 800 + 100, y = Math.random() * 500 + 100;
            this.events.push(new RandomEvent(ev.id, x, y, this));
            this.showNotification(`${ev.icon} ${ev.name}`, ev.color);
        }
    },

    startWave() {
        this.state = 'playing'; this.timer = 30; this.audio.currentWave = this.wave;
        ['start-screen','shop-screen','level-screen'].forEach(id => document.getElementById(id)?.classList.add('hidden'));
        this.enemies = []; this.bullets = []; this.enemyBullets = []; this.explosions = [];
        this.events = []; this.spawnTimer = 0; this.eventTimer = 0;
        if (!this.player.weapons.length) this.player.weapons.push(this.createWeapon('pistol', 1));
        try { this.generateObstacles(); } catch(e) { this.obstacles = []; }
        try { this.showNotification(`🌊 波次 ${this.wave} 开始！`, '#00f2ff'); } catch(e) {}
    },

    endWave() {
        this.state = 'shop';
        document.getElementById('shop-screen').classList.remove('hidden');
        const mod = 1 + (this.wave - 1) * 0.08;
        document.getElementById('price-mod').innerText = mod.toFixed(2);
        document.getElementById('shop-material').innerText = Math.floor(this.player.materials);
        this.generateShop(mod); this.renderArmory();
        this.wave++; document.getElementById('wave-count').innerText = this.wave;
        if (Math.random() < 0.3 && this.player.equipment.some(e => e === null)) {
            const eq = EQUIPMENT_DB[Math.floor(Math.random() * EQUIPMENT_DB.length)];
            if (this.equipItem(eq)) this.audio.levelUp();
        }
    },

    renderArmory() {
        const container = document.getElementById('armory-slots');
        container.innerHTML = ''; this.selectedWepIdx = -1;
        for (let i = 0; i < 6; i++) {
            const slot = document.createElement('div');
            const wep = this.player.weapons[i];
            slot.className = `weapon-slot ${wep ? 'active tier-' + wep.tier : ''}`;
            if (wep) {
                slot.innerHTML = `<div class="text-3xl">${wep.icon}</div><div class="text-[9px] font-bold mt-1">${TIERS[wep.tier].label}</div><div class="text-[8px] text-red-500 mt-2 hover:underline">回收</div>`;
                slot.onclick = e => {
                    if (e.target.innerText === '回收') {
                        this.player.materials += Math.floor(wep.cost * TIERS[wep.tier].costMult * 0.5);
                        this.player.weapons.splice(i, 1); this.renderArmory();
                        document.getElementById('shop-material').innerText = Math.floor(this.player.materials);
                        this.audio.collect(); return;
                    }
                    this.handleArmoryClick(i);
                };
            } else { slot.innerHTML = `<div class="text-white/20 text-[8px]">空余</div>`; }
            container.appendChild(slot);
        }
    },

    handleArmoryClick(idx) {
        if (this.selectedWepIdx === -1) { this.selectedWepIdx = idx; this.updateArmorySelection(); return; }
        if (this.selectedWepIdx === idx) { this.selectedWepIdx = -1; this.updateArmorySelection(); return; }
        const w1 = this.player.weapons[this.selectedWepIdx], w2 = this.player.weapons[idx];
        if (w1 && w2 && w1.id === w2.id && w1.tier === w2.tier && w1.tier < 4) {
            const nw = this.createWeapon(w1.id, w1.tier + 1);
            this.player.weapons.splice(Math.max(idx, this.selectedWepIdx), 1);
            this.player.weapons.splice(Math.min(idx, this.selectedWepIdx), 1);
            this.player.weapons.push(nw);
            this.audio.merge(); this.selectedWepIdx = -1; this.renderArmory();
        } else { this.selectedWepIdx = idx; this.updateArmorySelection(); }
    },

    updateArmorySelection() {
        document.querySelectorAll('.weapon-slot').forEach((s, i) => s.classList.toggle('selected', i === this.selectedWepIdx));
    },

    generateShop(scale) {
        const container = document.getElementById('shop-items'); container.innerHTML = '';
        const wts = this.wave <= 4 ? [1,0,0,0] : this.wave <= 8 ? [0.7,0.25,0.05,0] : [0.4,0.4,0.15,0.05];
        for (let i = 0; i < 4; i++) {
            const t = WEAPONS_DB[Math.floor(Math.random() * WEAPONS_DB.length)];
            let r = Math.random(), tier = 1;
            for (let j = 0; j < 4; j++) { if (r < wts[j]) { tier = j + 1; break; } r -= wts[j]; }
            const w = this.createWeapon(t.id, tier);
            const cost = Math.floor(w.cost * scale * TIERS[tier].costMult);
            const card = document.createElement('div');
            card.className = `card-base p-5 rounded-sm flex flex-col items-center text-center ui-element cursor-pointer tier-${tier}`;
            card.innerHTML = `<div class="text-[8px] uppercase font-bold tracking-widest mb-1 opacity-60">${TIERS[tier].label}</div><div class="text-5xl mb-3">${w.icon}</div><div class="text-sm font-bold italic">${w.name}</div><div class="text-yellow-400 font-black text-lg mt-3">💰 ${cost}</div>`;
            card.onclick = () => {
                if (this.player.materials >= cost && this.player.weapons.length < 6) {
                    this.player.materials -= cost;
                    document.getElementById('shop-material').innerText = Math.floor(this.player.materials);
                    this.player.weapons.push(w); card.style.opacity = '0.1'; card.style.pointerEvents = 'none';
                    this.audio.collect(); this.renderArmory();
                }
            };
            container.appendChild(card);
        }
    },

    showLevelUp() {
        this.state = 'level-up';
        const scr = document.getElementById('level-screen'); scr.classList.remove('hidden');
        const cnt = document.getElementById('level-options'); cnt.innerHTML = '';
        const options = [];
        [...UPGRADES_DB].sort(() => 0.5 - Math.random()).slice(0, 2).forEach(t => {
            const tier = Math.random() > 0.8 ? 2 : 1;
            options.push({ type: 'upgrade', data: t, tier, val: Math.round(t.baseVal * TIERS[tier].power) });
        });
        if (Math.random() < 0.4 && this.player.equipment.some(e => e === null)) {
            options.push({ type: 'equipment', data: EQUIPMENT_DB[Math.floor(Math.random() * EQUIPMENT_DB.length)] });
        }
        options.forEach(opt => {
            const card = document.createElement('div');
            if (opt.type === 'upgrade') {
                const t = opt.data;
                card.className = `card-base w-56 p-8 rounded-sm flex flex-col items-center text-center cursor-pointer tier-${opt.tier}`;
                card.innerHTML = `<div class="text-5xl mb-4">${t.icon}</div><div class="text-lg font-bold">${t.name}</div><div class="text-cyan-400 font-bold text-xl mt-2">+${opt.val}${t.suffix || ''}</div>`;
                card.onclick = () => { t.effect(this.player, opt.val); scr.classList.add('hidden'); this.state = 'playing'; };
            } else {
                const eq = opt.data;
                card.className = `card-base w-56 p-8 rounded-sm flex flex-col items-center text-center cursor-pointer tier-2`;
                card.innerHTML = `<div class="text-5xl mb-4">${eq.icon}</div><div class="text-lg font-bold">${eq.name}</div><div class="text-cyan-400 text-sm mt-2">${eq.desc}</div>`;
                card.onclick = () => { if (this.equipItem(eq)) { scr.classList.add('hidden'); this.state = 'playing'; } };
            }
            cnt.appendChild(card);
        });
    },

    update(dt) {
        if (this.state !== 'playing') return;
        this.timer -= dt / 1000;
        document.getElementById('timer').innerText = Math.max(0, Math.ceil(this.timer));
        if (this.timer <= 0) { this.endWave(); return; }
        if (this.shake > 0) this.shake *= 0.85;

        let mx = 0, my = 0;
        if (this.player.joystickActive) { mx = this.player.joystickX; my = this.player.joystickY; }
        else {
            if (this.player.keys['KeyW'] || this.player.keys['ArrowUp'])    my -= 1;
            if (this.player.keys['KeyS'] || this.player.keys['ArrowDown'])  my += 1;
            if (this.player.keys['KeyA'] || this.player.keys['ArrowLeft'])  mx -= 1;
            if (this.player.keys['KeyD'] || this.player.keys['ArrowRight']) mx += 1;
        }
        if (mx !== 0 || my !== 0) {
            const mag = Math.sqrt(mx * mx + my * my);
            const nx = this.player.x + (mx / mag) * this.player.speed;
            const ny = this.player.y + (my / mag) * this.player.speed;
            if (!this.obstacles.some(o => o.collidesWith(nx, ny, this.player.radius))) {
                this.player.x = nx; this.player.y = ny;
            }
        }
        this.player.x = Math.max(25, Math.min(975, this.player.x));
        this.player.y = Math.max(25, Math.min(675, this.player.y));

        if (this.player.regenRate > 0) {
            this.regenTimer += dt;
            if (this.regenTimer > 100) { this.player.hp = Math.min(this.player.maxHp, this.player.hp + this.player.regenRate); this.regenTimer = 0; }
        }
        this.player.inBuffZone = false;

        this.spawnTimer += dt;
        if (this.spawnTimer > Math.max(180, 1600 - this.wave * 80)) { this.enemies.push(new Enemy(this.wave, this)); this.spawnTimer = 0; }

        this.eventTimer += dt;
        if (this.eventTimer > 8000) { this.spawnRandomEvent(); this.eventTimer = 0; }

        const now = Date.now();
        const asBonus = this.player.inBuffZone ? 1.5 : 1;
        this.player.weapons.forEach(w => {
            if (now - w.lastFire > w.fireRate / (this.player.asMod * asBonus)) {
                let closest = null, minDist = w.range;
                this.enemies.forEach(e => { const d = Math.hypot(e.x - this.player.x, e.y - this.player.y); if (d < minDist) { minDist = d; closest = e; } });
                if (closest) {
                    if (w.pellets) {
                        for (let i = 0; i < w.pellets; i++) {
                            const spread = (Math.random() - 0.5) * 0.4;
                            const ang = Math.atan2(closest.y - this.player.y, closest.x - this.player.x) + spread;
                            this.bullets.push(new Bullet(this.player.x, this.player.y, this.player.x + Math.cos(ang) * w.range, this.player.y + Math.sin(ang) * w.range, w, false, this));
                        }
                    } else {
                        this.bullets.push(new Bullet(this.player.x, this.player.y, closest.x, closest.y, w, false, this));
                    }
                    w.lastFire = now; this.audio.shoot();
                }
            }
        });

        this.bullets = this.bullets.filter(b => {
            b.update(); let hit = false;
            for (const e of this.enemies) {
                if (Math.hypot(b.x - e.x, b.y - e.y) < e.radius + b.radius) {
                    if (b.weapon.type === 'aoe') { this.explosions.push({ x: b.x, y: b.y, radius: b.weapon.radius, damage: b.damage, life: 15 }); this.spawnParticles(b.x, b.y, 'rgb(255,100,0)', 20); this.shake = 10; hit = true; }
                    else if (b.weapon.type === 'pierce') { if (!b.hitList.has(e)) { this.applyDmg(e, b.damage); b.hitList.add(e); this.spawnParticles(e.x, e.y, b.weapon.color, 5); } }
                    else { this.applyDmg(e, b.damage); this.spawnParticles(e.x, e.y, b.weapon.color, 5); hit = true; }
                    if (hit) break;
                }
            }
            return !hit && b.life > 0;
        });

        this.explosions = this.explosions.filter(exp => {
            if (exp.life === 15) this.enemies.forEach(e => { if (Math.hypot(exp.x - e.x, exp.y - e.y) < exp.radius + e.radius) this.applyDmg(e, exp.damage); });
            return --exp.life > 0;
        });

        this.enemyBullets = this.enemyBullets.filter(b => {
            b.update();
            if (Math.hypot(b.x - this.player.x, b.y - this.player.y) < this.player.radius + b.radius) { this.hurtPlayer(b.damage); return false; }
            return b.life > 0;
        });

        this.enemies = this.enemies.filter(e => {
            e.update(this.player);
            if (Math.hypot(e.x - this.player.x, e.y - this.player.y) < e.radius + this.player.radius) this.hurtPlayer(0.8);
            if (e.hp <= 0) {
                for (let i = 0; i < e.reward; i++) this.gems.push({ x: e.x + (Math.random() - 0.5) * 20, y: e.y + (Math.random() - 0.5) * 20 });
                this.spawnParticles(e.x, e.y, e.color, 15); return false;
            }
            return true;
        });

        this.gems = this.gems.filter(g => {
            const d = Math.hypot(g.x - this.player.x, g.y - this.player.y);
            if (d < this.player.pickupRange) { const a = Math.atan2(this.player.y - g.y, this.player.x - g.x); g.x += Math.cos(a) * 20; g.y += Math.sin(a) * 20; }
            if (d < this.player.radius) {
                this.player.materials++; this.player.exp++;
                if (this.player.exp >= this.player.nextExp) {
                    this.player.exp -= this.player.nextExp; this.player.nextExp = Math.floor(this.player.nextExp * 1.3);
                    this.player.lvl++; this.showLevelUp(); this.audio.levelUp();
                }
                this.audio.collect(); return false;
            }
            return true;
        });

        this.particles = this.particles.filter(p => { p.update(); return p.life > 0; });
        this.events = this.events.filter(ev => ev.update(this.player));
        if (this.player.hp <= 0) this.gameOver();
        this.updateUI();
    },

    applyDmg(e, dmg) {
        e.hp -= dmg; e.isHit = 5;
        if (this.player.lifeSteal > 0) this.player.hp = Math.min(this.player.maxHp, this.player.hp + dmg * this.player.lifeSteal);
    },

    hurtPlayer(dmg) {
        if (Math.random() < this.player.dodge) return;
        this.player.hp -= Math.max(1, dmg - this.player.armor * 0.3);
        this.shake = 12; this.audio.hit();
    },

    updateUI() {
        const p = this.player, r = p.hp / p.maxHp;
        document.getElementById('material-count').innerText = Math.floor(p.materials);
        document.getElementById('hp-bar').style.width = (r * 100) + '%';
        document.getElementById('hp-text').innerText = `${Math.ceil(p.hp)} / ${p.maxHp}`;
        document.getElementById('exp-bar').style.width = (p.exp / p.nextExp * 100) + '%';
        document.getElementById('lvl-count').innerText = p.lvl;
        const stats = { dmg: 'dmgMod', as: 'asMod', ls: 'lifeSteal', crit: 'critChance', armor: 'armor', dodge: 'dodge' };
        Object.keys(stats).forEach(s => { const v = p[stats[s]]; document.getElementById('stat-' + s).innerText = s === 'armor' ? v : Math.round(v * 100) + '%'; });
        const vig = document.getElementById('low-hp-vignette');
        vig.style.opacity = r < 0.3 ? '1' : '0';
        vig.className = r < 0.3 ? 'critical-hp-active' : '';
    },

    gameOver() {
        this.state = 'over';
        document.getElementById('game-over-screen').classList.remove('hidden');
        document.getElementById('final-stats').innerText = `已生存波次: ${this.wave - 1}`;
    },

    draw() {
        const { ctx, canvas, wave } = this;
        ctx.save();
        if (this.shake > 0.5) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const scene = SCENES.find(s => wave >= s.waveRange[0] && wave <= s.waveRange[1]) || SCENES[SCENES.length - 1];
        ctx.strokeStyle = scene.grid; ctx.lineWidth = 1;
        for (let i = 0; i < canvas.width;  i += 50) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, canvas.height); ctx.stroke(); }
        for (let j = 0; j < canvas.height; j += 50) { ctx.beginPath(); ctx.moveTo(0, j); ctx.lineTo(canvas.width, j); ctx.stroke(); }
        ctx.fillStyle = scene.grid; ctx.font = 'bold 80px Courier'; ctx.textAlign = 'center'; ctx.globalAlpha = 0.1;
        ctx.fillText(scene.name, 500, 350); ctx.globalAlpha = 1;

        this.obstacles.forEach(o => o.draw(ctx));
        this.events.forEach(ev => ev.draw(ctx));
        if (this.player.inBuffZone) { ctx.fillStyle = 'rgba(16,185,129,0.1)'; ctx.fillRect(0, 0, canvas.width, canvas.height); }

        this.gems.forEach(g => { ctx.fillStyle = scene.accent; ctx.shadowColor = scene.accent; ctx.shadowBlur = 10; ctx.fillRect(g.x - 4, g.y - 4, 8, 8); ctx.shadowBlur = 0; });
        this.particles.forEach(p => p.draw(ctx));
        this.bullets.forEach(b => b.draw(ctx));
        this.explosions.forEach(exp => {
            const alpha = exp.life / 15;
            ctx.fillStyle = `rgba(255,100,0,${alpha})`;
            ctx.beginPath(); ctx.arc(exp.x, exp.y, exp.radius * (1.5 - alpha * 0.5), 0, Math.PI * 2); ctx.fill();
            const grad = ctx.createRadialGradient(exp.x, exp.y, 0, exp.x, exp.y, exp.radius);
            grad.addColorStop(0, `rgba(255,200,0,${alpha})`); grad.addColorStop(1, 'rgba(255,100,0,0)');
            ctx.fillStyle = grad; ctx.fillRect(exp.x - exp.radius, exp.y - exp.radius, exp.radius * 2, exp.radius * 2);
        });
        this.enemyBullets.forEach(b => b.draw(ctx));
        this.enemies.forEach(e => e.draw(ctx));

        const p = this.player;
        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * 2);
        glow.addColorStop(0, 'rgba(230,126,34,0.3)'); glow.addColorStop(1, 'rgba(230,126,34,0)');
        ctx.fillStyle = glow; ctx.fillRect(p.x - p.radius * 2, p.y - p.radius * 2, p.radius * 4, p.radius * 4);
        ctx.fillStyle = '#e67e22'; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.radius, p.radius * 1.05, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x - 8, p.y - 5, 7, 0, Math.PI * 2); ctx.arc(p.x + 8, p.y - 5, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(p.x - 8, p.y - 5, 3, 0, Math.PI * 2); ctx.arc(p.x + 8, p.y - 5, 3, 0, Math.PI * 2); ctx.fill();

        p.weapons.forEach((w, i) => {
            const a = (i / p.weapons.length) * Math.PI * 2 + Date.now() / 1000;
            const wx = p.x + Math.cos(a) * 60, wy = p.y + Math.sin(a) * 60;
            ctx.fillStyle = w.color.replace(')', ', 0.2)').replace('rgb', 'rgba');
            ctx.beginPath(); ctx.arc(wx, wy, 22, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = w.color; ctx.font = 'bold 26px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(w.icon, wx, wy);
            ctx.strokeStyle = w.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(wx, wy, 18, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = w.color.replace(')', ', 0.3)').replace('rgb', 'rgba'); ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(wx, wy); ctx.stroke();
        });
        ctx.restore();
    },

    loop(t) {
        const dt = t - this.lastFrame; this.lastFrame = t;
        this.update(dt || 0); this.draw();
        requestAnimationFrame(ts => this.loop(ts));
    }
};
