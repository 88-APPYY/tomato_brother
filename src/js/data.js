export const TIERS = {
    1: { label: '普通', color: '#94a3b8', costMult: 1.0, power: 1.0 },
    2: { label: '精炼', color: '#3b82f6', costMult: 1.6, power: 1.6 },
    3: { label: '精英', color: '#a855f7', costMult: 3.0, power: 2.6 },
    4: { label: '传说', color: '#ef4444', costMult: 6.0, power: 4.8 }
};

export const SCENES = [
    { waveRange: [1,  5],  grid: '#1e293b', accent: '#22d3ee', name: '数码实验室' },
    { waveRange: [6,  10], grid: '#2e1065', accent: '#a855f7', name: '霓虹夜城'   },
    { waveRange: [11, 15], grid: '#450a0a', accent: '#ef4444', name: '核心机房'   },
    { waveRange: [16, 99], grid: '#171717', accent: '#fbbf24', name: '虚空领域'   }
];

export const WEAPONS_DB = [
    { id: 'smg',     name: '疾风冲锋枪', icon: '🔫', baseDmg: 6,  baseFire: 130,  baseRange: 550, cost: 15, speed: 13, type: 'bullet' },
    { id: 'pistol',  name: '核心手枪',   icon: '🎯', baseDmg: 25, baseFire: 400,  baseRange: 650, cost: 10, speed: 15, type: 'bullet' },
    { id: 'shotgun', name: '扩散霰弹枪', icon: '🔥', baseDmg: 12, baseFire: 1000, baseRange: 450, cost: 30, speed: 11, pellets: 7, type: 'bullet' },
    { id: 'rocket',  name: '新星火箭',   icon: '🚀', baseDmg: 85, baseFire: 1800, baseRange: 750, cost: 60, speed: 8,  type: 'aoe', radius: 150 },
    { id: 'laser',   name: '束能激光',   icon: '⚡', baseDmg: 25, baseFire: 600,  baseRange: 850, cost: 50, speed: 30, type: 'pierce' }
];

export const EQUIPMENT_DB = [
    { id: 'shield',  name: '能量护盾', icon: '🛡️', desc: '每5秒恢复10%生命', effect: p => { p.regenRate = 0.02; } },
    { id: 'magnet',  name: '磁力场',   icon: '🧲', desc: '拾取范围+100%',     effect: p => { p.pickupRange *= 2; } },
    { id: 'boots',   name: '加速靴',   icon: '👟', desc: '移动速度+40%',      effect: p => { p.speed *= 1.4; } },
    { id: 'battery', name: '能量电池', icon: '🔋', desc: '攻速+30%',          effect: p => { p.asMod += 0.3; } },
    { id: 'scope',   name: '瞄准镜',   icon: '🔭', desc: '暴击率+15%',        effect: p => { p.critChance += 0.15; } },
    { id: 'armor',   name: '战术护甲', icon: '🦺', desc: '防御+15',           effect: p => { p.armor += 15; } }
];

export const ENEMY_TYPES = {
    basic:    { hp: 1,   speed: 1,   radius: 22, color: '#f44', reward: 1 },
    charger:  { hp: 2.2, speed: 0.6, radius: 36, color: '#fb0', reward: 2 },
    ranger:   { hp: 1,   speed: 1,   radius: 22, color: '#a5f', reward: 2 },
    flyer:    { hp: 0.7, speed: 1.8, radius: 18, color: '#0ff', reward: 2, flying: true },
    tank:     { hp: 5,   speed: 0.4, radius: 45, color: '#f80', reward: 5 },
    summoner: { hp: 1.5, speed: 0.8, radius: 28, color: '#c0f', reward: 3, summon: true }
};

export const RANDOM_EVENTS = [
    { id: 'airdrop',   name: '空投补给', icon: '📦', color: '#fbbf24', chance: 0.15 },
    { id: 'buff_zone', name: '增益区域', icon: '✨', color: '#10b981', chance: 0.2  },
    { id: 'trap',      name: '陷阱区域', icon: '⚠️', color: '#ef4444', chance: 0.1  }
];

export const UPGRADES_DB = [
    { id: 'hp',    name: '生物甲片', icon: '❤️', baseVal: 20, effect: (p, v) => { p.maxHp += v; p.hp += v; } },
    { id: 'dmg',   name: '肾上腺素', icon: '💪', baseVal: 25, suffix: '%', effect: (p, v) => { p.dmgMod += v/100; } },
    { id: 'as',    name: '神经突触', icon: '⚡', baseVal: 25, suffix: '%', effect: (p, v) => { p.asMod += v/100; } },
    { id: 'crit',  name: '视觉AI',   icon: '🎯', baseVal: 12, suffix: '%', effect: (p, v) => { p.critChance += v/100; } },
    { id: 'ls',    name: '吸血组件', icon: '🧛', baseVal: 6,  suffix: '%', effect: (p, v) => { p.lifeSteal += v/100; } },
    { id: 'armor', name: '纳米护盾', icon: '🛡️', baseVal: 6,  effect: (p, v) => { p.armor += v; } }
];
