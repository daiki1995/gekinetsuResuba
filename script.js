const ENEMIES = [
    { name: '主婦', maxHp: 80, type: '初級', special: '感情論' },
    { name: 'フリーター', maxHp: 90, type: '初級', special: 'ブーメラン発動率高' },
    { name: 'YouTuber', maxHp: 120, type: '中級', special: '挑発多用' },
    { name: '専門家', maxHp: 150, type: '上級', special: '専門用語攻撃' },
    { name: '政治家', maxHp: 200, type: '最上級', special: '論点ずらし' }
];

const TACTICS = [
    { id: 'normal', name: '【一般論】', logic: 1.1, calmDef: 0.9 },
    { id: 'sophist', name: '【詭弁家】', logic: 0.8, nitpick: 1.5 },
    { id: 'defender', name: '【擁護者】', counter: 1.2, calmHeal: 10 },
    { id: 'burning', name: '【炎上覚悟】', allDmg: 1.5, crit: 2, calmCost: 5 }
];

const ITEMS = [
    { id: 'water', name: '冷たい水', type: 'calm', amount: 20, count: 3 },
    { id: 'cat', name: 'ねこ動画', type: 'calm', amount: 40, count: 1 },
    { id: 'log', name: '議論ログ', type: 'calm', amount: 5, count: 5 },
    { id: 'drink', name: '栄養ドリンク', type: 'hp', amount: 15, calmCost: 10, count: 2 }
];

let gameState = {
    currentBattle: 0,
    player: { hp: 100, maxHp: 100, calm: 100, maxCalm: 100, statusEffects: [] },
    enemy: { hp: 100, maxHp: 100, weakened: 0 },
    currentTactic: 'normal',
    items: JSON.parse(JSON.stringify(ITEMS)),
    turnCount: 0,
    rpPoints: 0,
    commandMode: 'main' // 'main' または 'sub'
};

function startGame() {
    document.getElementById('title-screen').style.display = 'none';
    document.getElementById('battle-screen').style.display = 'block';
    initBattle();
}

function initBattle() {
    const enemy = ENEMIES[gameState.currentBattle];
    gameState.enemy = { hp: enemy.maxHp, maxHp: enemy.maxHp, weakened: 0 };
    gameState.turnCount = 0;
    gameState.commandMode = 'main';

    document.getElementById('enemy-name').textContent = `第${gameState.currentBattle + 1}戦：${enemy.name}（${enemy.type}）`;
    document.getElementById('enemy-name-label').textContent = enemy.name;
    
    // 敵の画像を設定
    const enemyImage = document.getElementById('enemy-image');
    enemyImage.src = `${gameState.currentBattle + 1}.png`;
    enemyImage.alt = enemy.name;
    
    addLog(`${enemy.name}が現れた！「${enemy.special}」の構えを見せている！`);
    
    renderCommands();
    updateUI();
}

function renderTactics() {
    const container = document.getElementById('commands');
    container.innerHTML = '';
    TACTICS.forEach(tactic => {
        const btn = document.createElement('button');
        btn.className = 'command-btn';
        if (tactic.id === gameState.currentTactic) btn.classList.add('active');
        btn.textContent = tactic.name;
        btn.onclick = () => {
            gameState.currentTactic = tactic.id;
            gameState.commandMode = 'main';
            renderCommands();
        };
        container.appendChild(btn);
    });
}

function renderAttackCommands() {
    const container = document.getElementById('commands');
    container.innerHTML = '';
    const commands = [
        { name: '正論を述べる', action: () => playerAttack('logic') },
        { name: '揚げ足をとる', action: () => playerAttack('nitpick') },
        { name: '反論', action: () => playerAttack('counter') }
    ];
    commands.forEach(cmd => {
        const btn = document.createElement('button');
        btn.className = 'command-btn';
        btn.textContent = cmd.name;
        btn.onclick = cmd.action;
        container.appendChild(btn);
    });
}

function renderItemCommands() {
    const container = document.getElementById('commands');
    container.innerHTML = '';
    gameState.items.forEach(item => {
        const btn = document.createElement('button');
        btn.className = 'command-btn';
        btn.textContent = `${item.name} (${item.count})`;
        btn.disabled = item.count <= 0;
        btn.onclick = () => useItem(item);
        container.appendChild(btn);
    });
}

function renderCommands() {
    const container = document.getElementById('commands');
    container.innerHTML = '';
    
    if (gameState.commandMode === 'main') {
        // メインコマンド（3つ）
        const mainCommands = [
            { name: '論法の変更', action: () => { gameState.commandMode = 'tactic'; renderCommands(); } },
            { name: '攻撃コマンド選択', action: () => { gameState.commandMode = 'attack'; renderCommands(); } },
            { name: 'アイテム', action: () => { gameState.commandMode = 'item'; renderCommands(); } }
        ];
        mainCommands.forEach(cmd => {
            const btn = document.createElement('button');
            btn.className = 'command-btn main-command';
            btn.textContent = cmd.name;
            btn.onclick = cmd.action;
            container.appendChild(btn);
        });
    } else if (gameState.commandMode === 'tactic') {
        renderTactics();
        addBackButton(container);
    } else if (gameState.commandMode === 'attack') {
        renderAttackCommands();
        addBackButton(container);
    } else if (gameState.commandMode === 'item') {
        renderItemCommands();
        addBackButton(container);
    }
}

function addBackButton(container) {
    const backBtn = document.createElement('button');
    backBtn.className = 'command-btn back-btn';
    backBtn.textContent = '← 戻る';
    backBtn.onclick = () => {
        gameState.commandMode = 'main';
        renderCommands();
    };
    container.appendChild(backBtn);
}

function playerAttack(type) {
    const tactic = TACTICS.find(t => t.id === gameState.currentTactic);
    
    if (Math.random() > gameState.player.calm / 100) {
        addLog('❌ 不発！冷静さが足りず、コマンドが空回りした！', 'log-calm');
        gameState.player.calm = Math.max(0, gameState.player.calm - 10);
        gameState.commandMode = 'main';
        renderCommands();
        enemyTurn();
        return;
    }

    if (tactic.calmCost) {
        gameState.player.calm = Math.max(0, gameState.player.calm - tactic.calmCost);
    }

    let damage = 0;
    if (type === 'logic') {
        damage = Math.floor((20 + Math.random() * 15) * (tactic.logic || 1) * (tactic.allDmg || 1));
        if (Math.random() < 0.1 * (tactic.crit || 1)) {
            damage *= 2;
            addLog(`💥 クリティカル！正論で${damage}のダメージ！`, 'log-damage');
        } else {
            addLog(`✊ 正論を述べた！${damage}のダメージ！`, 'log-damage');
        }
        gameState.enemy.hp = Math.max(0, gameState.enemy.hp - damage);
        showDamagePopup(damage);
    } else if (type === 'nitpick') {
        const nitpickPower = Math.floor((15 + Math.random() * 10) * (tactic.nitpick || 1));
        gameState.enemy.weakened = Math.min(gameState.enemy.weakened + nitpickPower, 50);
        addLog(`🔍 揚げ足をとった！相手が動揺している！（弱体化: ${gameState.enemy.weakened}%）`, 'log-calm');
    } else if (type === 'counter') {
        damage = Math.floor((15 + Math.random() * 10) * (tactic.counter || 1) * (tactic.allDmg || 1));
        addLog(`🛡️ 反論！${damage}のカウンターダメージ！`, 'log-damage');
        gameState.enemy.hp = Math.max(0, gameState.enemy.hp - damage);
        if (tactic.calmHeal) {
            gameState.player.calm = Math.min(100, gameState.player.calm + tactic.calmHeal);
            addLog(`冷静さが${tactic.calmHeal}回復した！`, 'log-heal');
        }
        showDamagePopup(damage);
    }

    gameState.turnCount++;
    gameState.commandMode = 'main';
    renderCommands();
    updateUI();

    if (gameState.enemy.hp <= 0) {
        victory();
        return;
    }

    setTimeout(enemyTurn, 1000);
}

function enemyTurn() {
    const actions = ['logic', 'nitpick', 'taunt'];
    const action = actions[Math.floor(Math.random() * actions.length)];
    const enemy = ENEMIES[gameState.currentBattle];

    if (action === 'logic') {
        let damage = Math.floor(15 + Math.random() * 15);
        // 弱体化の効果を適用
        if (gameState.enemy.weakened > 0) {
            const reduction = Math.floor(damage * (gameState.enemy.weakened / 100));
            damage -= reduction;
            addLog(`😠 ${enemy.name}の正論攻撃！${damage}のダメージ！（弱体化により${reduction}軽減）`, 'log-damage');
            // 弱体化を少し減らす
            gameState.enemy.weakened = Math.max(0, gameState.enemy.weakened - 10);
        } else {
            addLog(`😠 ${enemy.name}の正論攻撃！${damage}のダメージ！`, 'log-damage');
        }
        gameState.player.hp = Math.max(0, gameState.player.hp - damage);
    } else if (action === 'nitpick') {
        const calmDamage = Math.floor(10 + Math.random() * 15);
        gameState.player.calm = Math.max(0, gameState.player.calm - calmDamage);
        addLog(`😏 ${enemy.name}が揚げ足をとってきた！冷静さが${calmDamage}減少！`, 'log-calm');
    } else if (action === 'taunt') {
        gameState.player.calm = Math.max(0, gameState.player.calm - 20);
        if (Math.random() < 0.3) {
            if (!gameState.player.statusEffects.includes('炎上')) {
                gameState.player.statusEffects.push('炎上');
                addLog(`🔥 挑発された！炎上状態になった！`, 'log-damage');
            }
        }
    }

    if (gameState.player.statusEffects.includes('炎上')) {
        const burnDamage = Math.floor(gameState.player.maxHp * 0.05);
        gameState.player.hp = Math.max(0, gameState.player.hp - burnDamage);
        addLog(`🔥 炎上ダメージで${burnDamage}の精神力が削られた！`, 'log-damage');
    }

    updateUI();

    if (gameState.player.hp <= 0) {
        defeat();
    }
}

function useItem(item) {
    if (item.count <= 0) return;

    item.count--;
    
    if (item.type === 'calm') {
        const heal = item.amount;
        gameState.player.calm = Math.min(100, gameState.player.calm + heal);
        addLog(`${item.name}を使用！冷静さが${heal}回復した！`, 'log-heal');
    } else if (item.type === 'hp') {
        const heal = item.amount;
        gameState.player.hp = Math.min(100, gameState.player.hp + heal);
        if (item.calmCost) {
            gameState.player.calm = Math.max(0, gameState.player.calm - item.calmCost);
        }
        addLog(`${item.name}を使用！精神力が${heal}回復！`, 'log-heal');
    }

    gameState.commandMode = 'main';
    renderCommands();
    updateUI();
    setTimeout(enemyTurn, 500);
}

function updateUI() {
    const playerHpPct = (gameState.player.hp / gameState.player.maxHp) * 100;
    const playerCalmPct = (gameState.player.calm / gameState.player.maxCalm) * 100;
    const enemyHpPct = (gameState.enemy.hp / gameState.enemy.maxHp) * 100;

    document.getElementById('player-hp-bar').style.width = playerHpPct + '%';
    document.getElementById('player-hp-bar').textContent = Math.floor(playerHpPct) + '%';
    document.getElementById('player-hp-text').textContent = `${gameState.player.hp}/${gameState.player.maxHp}`;

    const calmBar = document.getElementById('player-calm-bar');
    calmBar.style.width = playerCalmPct + '%';
    calmBar.textContent = Math.floor(playerCalmPct) + '%';
    calmBar.className = 'status-fill calm-fill';
    if (playerCalmPct < 30) calmBar.classList.add('critical');
    else if (playerCalmPct < 60) calmBar.classList.add('low');
    document.getElementById('player-calm-text').textContent = `${gameState.player.calm}/${gameState.player.maxCalm}`;

    document.getElementById('enemy-hp-bar').style.width = enemyHpPct + '%';
    document.getElementById('enemy-hp-bar').textContent = Math.floor(enemyHpPct) + '%';
    document.getElementById('enemy-hp-text').textContent = `${gameState.enemy.hp}/${gameState.enemy.maxHp}`;

    const statusContainer = document.getElementById('player-status-effects');
    statusContainer.innerHTML = '';
    gameState.player.statusEffects.forEach(effect => {
        const span = document.createElement('span');
        span.className = 'status-effect';
        span.textContent = effect;
        statusContainer.appendChild(span);
    });
}

function addLog(message, className = '') {
    const log = document.getElementById('battle-log');
    const entry = document.createElement('div');
    entry.className = 'log-entry ' + className;
    entry.textContent = message;
    log.appendChild(entry);
    log.scrollTop = log.scrollHeight;
}

function showDamagePopup(damage) {
    const popup = document.createElement('div');
    popup.className = 'damage-popup';
    popup.textContent = `-${damage}`;
    popup.style.left = Math.random() * 50 + 40 + '%';
    popup.style.top = '40%';
    document.body.appendChild(popup);
    setTimeout(() => popup.remove(), 1000);
}

function victory() {
    gameState.rpPoints += Math.floor(gameState.player.hp + gameState.player.calm / 2);
    showResult(true);
}

function defeat() {
    showResult(false);
}

function showResult(isVictory) {
    document.getElementById('battle-screen').style.display = 'none';
    document.getElementById('result-screen').style.display = 'block';

    const resultTitle = document.getElementById('result-title');
    const resultStats = document.getElementById('result-stats');
    const nextBtn = document.getElementById('next-btn');
    const restartBtn = document.getElementById('restart-btn');

    if (isVictory) {
        resultTitle.textContent = '🎉 論破成功！';
        resultTitle.className = 'result-title victory';
        resultStats.innerHTML = `
            <div class="stat-row"><strong>戦闘数：</strong> 第${gameState.currentBattle + 1}戦</div>
            <div class="stat-row"><strong>残り精神力：</strong> ${gameState.player.hp}</div>
            <div class="stat-row"><strong>残り冷静さ：</strong> ${gameState.player.calm}</div>
            <div class="stat-row"><strong>ターン数：</strong> ${gameState.turnCount}</div>
            <div class="stat-row"><strong>累計RPポイント：</strong> ${gameState.rpPoints}</div>
        `;

        if (gameState.currentBattle < ENEMIES.length - 1) {
            nextBtn.classList.remove('hidden');
            restartBtn.classList.add('hidden');
        } else {
            nextBtn.classList.add('hidden');
            restartBtn.classList.remove('hidden');
            resultTitle.textContent = '🏆 完全勝利！全ての論敵を論破した！';
        }
    } else {
        resultTitle.textContent = '😭 論破された...';
        resultTitle.className = 'result-title defeat';
        resultStats.innerHTML = `
            <div class="stat-row"><strong>敗北：</strong> 第${gameState.currentBattle + 1}戦</div>
            <div class="stat-row"><strong>ターン数：</strong> ${gameState.turnCount}</div>
            <div class="stat-row"><strong>累計RPポイント：</strong> ${gameState.rpPoints}</div>
        `;
        nextBtn.classList.add('hidden');
        restartBtn.classList.remove('hidden');
    }
}

function nextBattle() {
    gameState.currentBattle++;
    gameState.player.hp = Math.min(100, gameState.player.hp + 20);
    gameState.player.calm = 100;
    gameState.player.statusEffects = [];
    
    document.getElementById('result-screen').style.display = 'none';
    document.getElementById('battle-screen').style.display = 'block';
    document.getElementById('battle-log').innerHTML = '';
    
    initBattle();
}

function toggleHelp() {
    const helpScreen = document.getElementById('help-screen');
    if (helpScreen.style.display === 'block') {
        helpScreen.style.display = 'none';
    } else {
        helpScreen.style.display = 'block';
    }
}