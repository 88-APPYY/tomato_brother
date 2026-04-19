import { GameECS } from './gameECS.js';

const game = new GameECS();

window.onload = () => {
    try {
        game.init();
    } catch(e) {
        console.error('游戏初始化失败:', e);
        alert('游戏初始化失败: ' + e.message);
    }
};
