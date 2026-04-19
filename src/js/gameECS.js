import { DigitalAudioManager } from './audio.js';
import { TIERS, SCENES, WEAPONS_DB, EQUIPMENT_DB, RANDOM_EVENTS, UPGRADES_DB, ENEMY_TYPES } from './data.js';
import { 
    World, 
    Transform, 
    Velocity, 
    Renderer, 
    Health, 
    EnemyAI, 
    Player, 
    Bullet, 
    Particle, 
    Obstacle, 
    RandomEvent,
    Explosion,
    QuadTree
} from './ecs/index.js';
import {
    MovementSystem,
    RenderSystem,
    CollisionSystem,
    EnemyAISystem,
    WeaponSystem,
    PlayerInputSystem,
    GemSystem,
    RandomEventSystem,
    LifecycleSystem,
    FeedbackSystem
} from './systems/index.js';

export class GameECS {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.audio = null;
        this.world = null;
        
        this.state = 'start';
        this.wave = 1;
        this.timer = 30;
        this.lastFrame = 0;
        this.spawnTimer = 0;
        this.screenShake = 0;
        this.selectedWepIdx = -1;
        this.eventTimer = 0;
        this.regenTimer = 0;
        
        this.playerEntity = null;
    }

    init() {
        this.audio = new DigitalAudioManager();
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.resizeCanvas();
        
        window.addEventListener('resize', () => this.resizeCanvas());
        window.addEventListener('keydown', e => this.handleKeyDown(e));
        window.addEventListener('keyup', e => this.handleKeyUp(e));
        
        try { this.initMobileControls(); } catch(e) { console.warn('移动端控制初始化失败:', e); }
        
        document.getElementById('start-btn').onclick = () => { 
            this.audio.init(); 
            this.startWave(); 
        };
        document.getElementById('next-wave-btn').onclick = () => this.startWave();
        document.getElementById('mute-btn').onclick = e => {
            this.audio.isMuted = !this.audio.isMuted;
            e.target.innerText = `音频: ${this.audio.isMuted ? '关闭' : '开启'}`;
        };
        
        this.initWorld();
        
        this.loop(0);
    }

    initWorld() {
        this.world = new World();
        
        this.world.setResource('audioManager', this.audio);
        this.world.setResource('screenShake', 0);
        this.world.setResource('showLevelUp', false);
        this.world.setResource('showNotification', null);
        this.world.setResource('currentScene', SCENES[0]);
        this.world.setResource('gameState', this);
        
        this.world.addSystem(new PlayerInputSystem());
        this.world.addSystem(new MovementSystem());
        this.world.addSystem(new EnemyAISystem());
        this.world.addSystem(new WeaponSystem());
        this.world.addSystem(new CollisionSystem());
        this.world.addSystem(new RandomEventSystem());
        this.world.addSystem(new GemSystem());
        this.world.addSystem(new LifecycleSystem());
        this.world.addSystem(new FeedbackSystem());
        this.world.addSystem(new RenderSystem());
        
        const collisionSystem = this.world.getSystem(CollisionSystem);
        if (collisionSystem) {
            collisionSystem.initQuadTree(1000, 700);
        }
    }

    createPlayer() {
        this.playerEntity = this.world.createEntity();
        
        this.playerEntity.addComponent(new Transform(500, 350));
        
        const playerComp = new Player();
        this.playerEntity.addComponent(playerComp);
        
        this.playerEntity.addComponent(new Health(80));
        
        this.playerEntity.addComponent(new Renderer('#e67e22', 25, 'circle'));
        
        if (!playerComp.weapons.length) {
            playerComp.weapons.push(this.createWeapon('pistol', 1));
        }
        
        this.world.setResource('player', playerComp);
        
        return this.playerEntity;
    }

    resizeCanvas() {
        const ratio = Math.min(window.innerWidth / 1000, window.innerHeight / 700);
        this.canvas.width = 1000; 
        this.canvas.height = 700;
        this.canvas.style.width = (1000 * ratio) + 'px';
        this.canvas.style.height = (700 * ratio) + 'px';
    }

    initMobileControls() {
        const joystick = document.getElementById('joystick');
        const stick = document.getElementById('joystick-stick');
        if (!joystick || !stick) return;
        
        let active = false, startX = 0, startY = 0;
        const maxDist = 40;
        
        const onStart = e => {
            e.preventDefault(); 
            active = true; 
            joystick.classList.add('active');
            const r = joystick.getBoundingClientRect();
            startX = r.left + r.width / 2; 
            startY = r.top + r.height / 2;
            if (navigator.vibrate) navigator.vibrate(10);
        };
        
        const onMove = e => {
            if (!active) return; 
            e.preventDefault();
            const t = e.touches ? e.touches[0] : e;
            const dx = t.clientX - startX, dy = t.clientY - startY;
            const dist = Math.min(Math.hypot(dx, dy), maxDist);
            const ang = Math.atan2(dy, dx);
            const sx = Math.cos(ang) * dist, sy = Math.sin(ang) * dist;
            stick.style.transform = `translate(calc(-50% + ${sx}px), calc(-50% + ${sy}px))`;
            
            if (this.playerEntity) {
                const playerComp = this.playerEntity.getComponent(Player);
                playerComp.joystickActive = true;
                playerComp.joystickX = sx / maxDist;
                playerComp.joystickY = sy / maxDist;
            }
        };
        
        const onEnd = () => {
            if (!active) return; 
            active = false; 
            joystick.classList.remove('active');
            stick.style.transform = 'translate(-50%, -50%)';
            
            if (this.playerEntity) {
                const playerComp = this.playerEntity.getComponent(Player);
                playerComp.joystickActive = false; 
                playerComp.joystickX = 0; 
                playerComp.joystickY = 0;
            }
            
            if (navigator.vibrate) navigator.vibrate(5);
        };
        
        joystick.addEventListener('touchstart', onStart, { passive: false });
        document.addEventListener('touchmove', onMove, { passive: false });
        document.addEventListener('touchend', onEnd);
        document.addEventListener('touchcancel', onEnd);
        joystick.addEventListener('mousedown', onStart);
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onEnd);
    }

    handleKeyDown(e) {
        if (this.playerEntity) {
            const playerComp = this.playerEntity.getComponent(Player);
            playerComp.keys[e.code] = true;
        }
    }

    handleKeyUp(e) {
        if (this.playerEntity) {
            const playerComp = this.playerEntity.getComponent(Player);
            playerComp.keys[e.code] = false;
        }
    }

    showNotification(text, color) {
        const n = document.getElementById('event-notification');
        n.innerText = text; 
        n.style.borderColor = color; 
        n.style.color = color;
        n.classList.remove('hidden');
        setTimeout(() => n.classList.add('hidden'), 2500);
    }

    spawnParticles(x, y, color, count = 10) {
        for (let i = 0; i < count; i++) {
            const particle = this.world.createEntity();
            particle.addComponent(new Transform(x, y));
            
            const vx = (Math.random() - 0.5) * 8;
            const vy = (Math.random() - 0.5) * 8;
            particle.addComponent(new Velocity(vx, vy));
            
            particle.addComponent(new Particle({
                color: color,
                size: Math.random() * 4 + 2,
                life: 1
            }));
            
            particle.addComponent(new Renderer(color, 3, 'particle'));
        }
    }

    updateEquipmentUI() {
        if (!this.playerEntity) return;
        
        const playerComp = this.playerEntity.getComponent(Player);
        playerComp.equipment.forEach((eq, idx) => {
            const slot = document.getElementById(`equip-slot-${idx}`);
            if (!slot) return;
            if (eq) { 
                slot.innerText = eq.icon; 
                slot.classList.add('equipped'); 
                slot.title = `${eq.name}: ${eq.desc}`; 
            }
            else { 
                slot.innerText = ''; 
                slot.classList.remove('equipped'); 
                slot.title = `装备槽${idx + 1}`; 
            }
        });
    }

    equipItem(item) {
        if (!this.playerEntity) return false;
        
        const playerComp = this.playerEntity.getComponent(Player);
        const idx = playerComp.equipment.findIndex(e => e === null);
        if (idx === -1) return false;
        
        playerComp.equipment[idx] = item;
        item.effect(playerComp);
        this.updateEquipmentUI();
        this.showNotification(`装备: ${item.name}`, '#00f2ff');
        return true;
    }

    createWeapon(id, tier) {
        const t = WEAPONS_DB.find(x => x.id === id);
        const i = TIERS[tier];
        return { 
            ...t, 
            tier, 
            damage: Math.round(t.baseDmg * i.power), 
            fireRate: Math.round(t.baseFire / (0.7 + tier * 0.3)), 
            range: Math.round(t.baseRange * (1.0 + tier * 0.1)), 
            color: i.color, 
            bulletSpeed: t.speed, 
            lastFire: 0 
        };
    }

    generateObstacles() {
        const entities = this.world.entityManager.getEntitiesWithComponents(Obstacle);
        entities.forEach(e => this.world.removeEntity(e.id));
        
        const count = 3 + Math.floor(this.wave / 3);
        for (let i = 0; i < count; i++) {
            const x = Math.random() * 800 + 100, y = Math.random() * 500 + 100;
            const w = Math.random() * 80 + 60, h = Math.random() * 80 + 60;
            
            if (Math.hypot(x - 500, y - 350) > 150) {
                const obstacle = this.world.createEntity();
                obstacle.addComponent(new Transform(x, y));
                obstacle.addComponent(new Obstacle(w, h));
                obstacle.addComponent(new Renderer('#1e293b', 0, 'rect'));
            }
        }
    }

    spawnRandomEvent() {
        const ev = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
        if (Math.random() < ev.chance) {
            const x = Math.random() * 800 + 100, y = Math.random() * 500 + 100;
            
            const event = this.world.createEntity();
            event.addComponent(new Transform(x, y));
            
            const eventComp = new RandomEvent(ev.id);
            event.addComponent(eventComp);
            
            const renderer = new Renderer(ev.color, eventComp.radius, 'event');
            renderer.icon = ev.icon;
            event.addComponent(renderer);
            
            this.showNotification(`${ev.icon} ${ev.name}`, ev.color);
        }
    }

    spawnEnemy() {
        const enemy = this.world.createEntity();
        
        const s = Math.floor(Math.random() * 4);
        let x, y;
        if (s === 0) { x = Math.random() * 1000; y = -50; }
        else if (s === 1) { x = 1050; y = Math.random() * 700; }
        else if (s === 2) { x = Math.random() * 1000; y = 750; }
        else { x = -50; y = Math.random() * 700; }
        
        enemy.addComponent(new Transform(x, y));
        
        const r = Math.random();
        let typeKey = 'basic';
        if (this.wave >= 3 && r < 0.15) typeKey = 'flyer';
        else if (this.wave >= 5 && r < 0.25) typeKey = 'summoner';
        else if (this.wave >= 7 && r < 0.35) typeKey = 'tank';
        else if (r < 0.1) typeKey = 'ranger';
        else if (r < 0.3) typeKey = 'charger';
        
        const enemyAI = new EnemyAI(typeKey, this.wave);
        enemy.addComponent(enemyAI);
        
        const td = ENEMY_TYPES[typeKey];
        const hp = (15 + this.wave * 8) * td.hp;
        enemy.addComponent(new Health(hp));
        
        enemy.addComponent(new Renderer(td.color, td.radius, 'circle'));
        
        enemyAI.speed = (1.6 + this.wave * 0.06) * td.speed;
        enemyAI.flying = td.flying || false;
        enemyAI.reward = td.reward;
    }

    startWave() {
        this.state = 'playing'; 
        this.timer = 30; 
        this.audio.currentWave = this.wave;
        
        ['start-screen','shop-screen','level-screen'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.add('hidden');
        });
        
        if (this.world) {
            const allEntities = this.world.entityManager.getAllEntities();
            const toRemove = allEntities.filter(e => e.id !== this.playerEntity?.id);
            toRemove.forEach(e => this.world.removeEntity(e.id));
        }
        
        if (!this.playerEntity) {
            this.createPlayer();
        }
        
        const playerComp = this.playerEntity.getComponent(Player);
        if (!playerComp.weapons.length) {
            playerComp.weapons.push(this.createWeapon('pistol', 1));
        }
        
        this.world.setResource('player', playerComp);
        
        try { this.generateObstacles(); } catch(e) { console.warn('生成障碍物失败:', e); }
        
        this.spawnTimer = 0;
        this.eventTimer = 0;
        
        try { this.showNotification(`🌊 波次 ${this.wave} 开始！`, '#00f2ff'); } catch(e) {}
        
        this.updateEquipmentUI();
    }

    endWave() {
        this.state = 'shop';
        document.getElementById('shop-screen').classList.remove('hidden');
        
        const mod = 1 + (this.wave - 1) * 0.08;
        document.getElementById('price-mod').innerText = mod.toFixed(2);
        
        const playerComp = this.playerEntity.getComponent(Player);
        document.getElementById('shop-material').innerText = Math.floor(playerComp.materials);
        
        this.generateShop(mod); 
        this.renderArmory();
        
        this.wave++; 
        document.getElementById('wave-count').innerText = this.wave;
        
        if (Math.random() < 0.3 && playerComp.equipment.some(e => e === null)) {
            const eq = EQUIPMENT_DB[Math.floor(Math.random() * EQUIPMENT_DB.length)];
            if (this.equipItem(eq)) this.audio.levelUp();
        }
    }

    renderArmory() {
        const container = document.getElementById('armory-slots');
        container.innerHTML = ''; 
        this.selectedWepIdx = -1;
        
        const playerComp = this.playerEntity.getComponent(Player);
        
        for (let i = 0; i < 6; i++) {
            const slot = document.createElement('div');
            const wep = playerComp.weapons[i];
            slot.className = `weapon-slot ${wep ? 'active tier-' + wep.tier : ''}`;
            
            if (wep) {
                slot.innerHTML = `<div class="text-3xl">${wep.icon}</div><div class="text-[9px] font-bold mt-1">${TIERS[wep.tier].label}</div><div class="text-[8px] text-red-500 mt-2 hover:underline">回收</div>`;
                slot.onclick = e => {
                    if (e.target.innerText === '回收') {
                        playerComp.materials += Math.floor(wep.cost * TIERS[wep.tier].costMult * 0.5);
                        playerComp.weapons.splice(i, 1); 
                        this.renderArmory();
                        document.getElementById('shop-material').innerText = Math.floor(playerComp.materials);
                        this.audio.collect(); 
                        return;
                    }
                    this.handleArmoryClick(i);
                };
            } else { 
                slot.innerHTML = `<div class="text-white/20 text-[8px]">空余</div>`; 
            }
            container.appendChild(slot);
        }
    }

    handleArmoryClick(idx) {
        const playerComp = this.playerEntity.getComponent(Player);
        
        if (this.selectedWepIdx === -1) { 
            this.selectedWepIdx = idx; 
            this.updateArmorySelection(); 
            return; 
        }
        if (this.selectedWepIdx === idx) { 
            this.selectedWepIdx = -1; 
            this.updateArmorySelection(); 
            return; 
        }
        
        const w1 = playerComp.weapons[this.selectedWepIdx], w2 = playerComp.weapons[idx];
        
        if (w1 && w2 && w1.id === w2.id && w1.tier === w2.tier && w1.tier < 4) {
            const nw = this.createWeapon(w1.id, w1.tier + 1);
            playerComp.weapons.splice(Math.max(idx, this.selectedWepIdx), 1);
            playerComp.weapons.splice(Math.min(idx, this.selectedWepIdx), 1);
            playerComp.weapons.push(nw);
            this.audio.merge(); 
            this.selectedWepIdx = -1; 
            this.renderArmory();
        } else { 
            this.selectedWepIdx = idx; 
            this.updateArmorySelection(); 
        }
    }

    updateArmorySelection() {
        document.querySelectorAll('.weapon-slot').forEach((s, i) => {
            s.classList.toggle('selected', i === this.selectedWepIdx);
        });
    }

    generateShop(scale) {
        const container = document.getElementById('shop-items'); 
        container.innerHTML = '';
        const wts = this.wave <= 4 ? [1,0,0,0] : 
                      this.wave <= 8 ? [0.7,0.25,0.05,0] : 
                      [0.4,0.4,0.15,0.05];
        
        const playerComp = this.playerEntity.getComponent(Player);
        
        for (let i = 0; i < 4; i++) {
            const t = WEAPONS_DB[Math.floor(Math.random() * WEAPONS_DB.length)];
            let r = Math.random(), tier = 1;
            for (let j = 0; j < 4; j++) { 
                if (r < wts[j]) { tier = j + 1; break; } 
                r -= wts[j]; 
            }
            
            const w = this.createWeapon(t.id, tier);
            const cost = Math.floor(w.cost * scale * TIERS[tier].costMult);
            
            const card = document.createElement('div');
            card.className = `card-base p-5 rounded-sm flex flex-col items-center text-center ui-element cursor-pointer tier-${tier}`;
            card.innerHTML = `<div class="text-[8px] uppercase font-bold tracking-widest mb-1 opacity-60">${TIERS[tier].label}</div><div class="text-5xl mb-3">${w.icon}</div><div class="text-sm font-bold italic">${w.name}</div><div class="text-yellow-400 font-black text-lg mt-3">💰 ${cost}</div>`;
            
            card.onclick = () => {
                if (playerComp.materials >= cost && playerComp.weapons.length < 6) {
                    playerComp.materials -= cost;
                    document.getElementById('shop-material').innerText = Math.floor(playerComp.materials);
                    playerComp.weapons.push(w); 
                    card.style.opacity = '0.1'; 
                    card.style.pointerEvents = 'none';
                    this.audio.collect(); 
                    this.renderArmory();
                }
            };
            container.appendChild(card);
        }
    }

    showLevelUp() {
        this.state = 'level-up';
        const scr = document.getElementById('level-screen'); 
        scr.classList.remove('hidden');
        const cnt = document.getElementById('level-options'); 
        cnt.innerHTML = '';
        
        const options = [];
        const playerComp = this.playerEntity.getComponent(Player);
        
        [...UPGRADES_DB].sort(() => 0.5 - Math.random()).slice(0, 2).forEach(t => {
            const tier = Math.random() > 0.8 ? 2 : 1;
            options.push({ 
                type: 'upgrade', 
                data: t, 
                tier, 
                val: Math.round(t.baseVal * TIERS[tier].power) 
            });
        });
        
        if (Math.random() < 0.4 && playerComp.equipment.some(e => e === null)) {
            options.push({ 
                type: 'equipment', 
                data: EQUIPMENT_DB[Math.floor(Math.random() * EQUIPMENT_DB.length)] 
            });
        }
        
        options.forEach(opt => {
            const card = document.createElement('div');
            if (opt.type === 'upgrade') {
                const t = opt.data;
                card.className = `card-base w-56 p-8 rounded-sm flex flex-col items-center text-center cursor-pointer tier-${opt.tier}`;
                card.innerHTML = `<div class="text-5xl mb-4">${t.icon}</div><div class="text-lg font-bold">${t.name}</div><div class="text-cyan-400 font-bold text-xl mt-2">+${opt.val}${t.suffix || ''}</div>`;
                card.onclick = () => { 
                    t.effect(playerComp, opt.val); 
                    scr.classList.add('hidden'); 
                    this.state = 'playing'; 
                };
            } else {
                const eq = opt.data;
                card.className = `card-base w-56 p-8 rounded-sm flex flex-col items-center text-center cursor-pointer tier-2`;
                card.innerHTML = `<div class="text-5xl mb-4">${eq.icon}</div><div class="text-lg font-bold">${eq.name}</div><div class="text-cyan-400 text-sm mt-2">${eq.desc}</div>`;
                card.onclick = () => { 
                    if (this.equipItem(eq)) { 
                        scr.classList.add('hidden'); 
                        this.state = 'playing'; 
                    } 
                };
            }
            cnt.appendChild(card);
        });
    }

    update(dt) {
        if (this.state !== 'playing') return;
        
        this.timer -= dt / 1000;
        document.getElementById('timer').innerText = Math.max(0, Math.ceil(this.timer));
        
        if (this.timer <= 0) { 
            this.endWave(); 
            return; 
        }
        
        if (this.screenShake > 0) this.screenShake *= 0.85;
        
        const playerComp = this.playerEntity?.getComponent(Player);
        if (playerComp) {
            if (playerComp.regenRate > 0) {
                this.regenTimer += dt;
                if (this.regenTimer > 100) {
                    const playerHealth = this.playerEntity.getComponent(Health);
                    playerHealth.heal(playerComp.regenRate);
                    this.regenTimer = 0;
                }
            }
            playerComp.inBuffZone = false;
        }
        
        this.spawnTimer += dt;
        const spawnInterval = Math.max(180, 1600 - this.wave * 80);
        if (this.spawnTimer > spawnInterval) { 
            this.spawnEnemy(); 
            this.spawnTimer = 0; 
        }
        
        this.eventTimer += dt;
        if (this.eventTimer > 8000) { 
            this.spawnRandomEvent(); 
            this.eventTimer = 0; 
        }
        
        const scene = SCENES.find(s => this.wave >= s.waveRange[0] && this.wave <= s.waveRange[1]) || SCENES[SCENES.length - 1];
        this.world.setResource('currentScene', scene);
        
        const freezeFrame = this.world.getResource('freezeFrame');
        let shouldUpdate = true;
        
        if (freezeFrame && freezeFrame.active) {
            freezeFrame.elapsed++;
            if (freezeFrame.elapsed >= freezeFrame.duration) {
                freezeFrame.active = false;
                freezeFrame.elapsed = 0;
            } else {
                shouldUpdate = false;
            }
        }
        
        if (shouldUpdate) {
            this.world.update(dt);
        }
        
        const showLevelUp = this.world.getResource('showLevelUp');
        if (showLevelUp) {
            this.showLevelUp();
            this.world.setResource('showLevelUp', false);
        }
        
        const notification = this.world.getResource('showNotification');
        if (notification) {
            this.showNotification(notification.text, notification.color);
            this.world.setResource('showNotification', null);
        }
        
        const shake = this.world.getResource('screenShake');
        if (shake > this.screenShake) {
            this.screenShake = shake;
            this.world.setResource('screenShake', 0);
        }
        
        const playerHealth = this.playerEntity?.getComponent(Health);
        if (playerHealth && playerHealth.isDead()) {
            this.gameOver();
        }
        
        this.updateUI();
    }

    updateUI() {
        if (!this.playerEntity) return;
        
        const playerComp = this.playerEntity.getComponent(Player);
        const playerHealth = this.playerEntity.getComponent(Health);
        const r = playerHealth.currentHp / playerHealth.maxHp;
        
        document.getElementById('material-count').innerText = Math.floor(playerComp.materials);
        document.getElementById('hp-bar').style.width = (r * 100) + '%';
        document.getElementById('hp-text').innerText = `${Math.ceil(playerHealth.currentHp)} / ${playerHealth.maxHp}`;
        document.getElementById('exp-bar').style.width = (playerComp.exp / playerComp.nextExp * 100) + '%';
        document.getElementById('lvl-count').innerText = playerComp.lvl;
        
        const stats = { 
            dmg: 'dmgMod', 
            as: 'asMod', 
            ls: 'lifeSteal', 
            crit: 'critChance', 
            armor: 'armor', 
            dodge: 'dodge' 
        };
        Object.keys(stats).forEach(s => {
            const v = playerComp[stats[s]];
            const el = document.getElementById('stat-' + s);
            if (el) {
                el.innerText = s === 'armor' ? v : Math.round(v * 100) + '%';
            }
        });
        
        const vig = document.getElementById('low-hp-vignette');
        vig.style.opacity = r < 0.3 ? '1' : '0';
        vig.className = r < 0.3 ? 'critical-hp-active' : '';
    }

    gameOver() {
        this.state = 'over';
        document.getElementById('game-over-screen').classList.remove('hidden');
        document.getElementById('final-stats').innerText = `已生存波次: ${this.wave - 1}`;
    }

    draw() {
        const { ctx, canvas, wave } = this;
        
        ctx.save();
        if (this.screenShake > 0.5) {
            ctx.translate(
                (Math.random() - 0.5) * this.screenShake,
                (Math.random() - 0.5) * this.screenShake
            );
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        this.world.render(ctx);
        
        ctx.restore();
    }

    loop(t) {
        const dt = t - this.lastFrame; 
        this.lastFrame = t;
        this.update(dt || 0); 
        this.draw();
        requestAnimationFrame(ts => this.loop(ts));
    }
}
