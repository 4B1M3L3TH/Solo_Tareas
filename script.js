// --- DATA STRUCTURE ---
let db = {
    level: 1,
    xp: 0,
    maxXp: 100,
    gold: 0,
    stats: { str: 10, agi: 10, sen: 10, vit: 10 },
    habits: [], // { id, name, streak, lastDone }
    bosses: [], // { id, name, rewardXp, rewardGold }
    shopItems: [] // { id, name, cost }
};

// --- INIT ---
window.onload = () => {
    loadData();
    updateRank();
    renderAll();
};

// --- CORE FUNCTIONS ---
function switchTab(tabId, navElement) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));

    document.getElementById(`tab-${tabId}`).classList.add('active');
    navElement.classList.add('active');
}

function addXP(amount) {
    db.xp += amount;
    let leveled = false;
    while (db.xp >= db.maxXp) {
        db.xp -= db.maxXp;
        db.level++;
        db.maxXp = Math.floor(db.maxXp * 1.5);
        // Level up rewards
        db.stats.str += 2; db.stats.agi += 2; db.stats.sen += 2; db.stats.vit += 2;
        db.gold += 100; // Gold bonus
        leveled = true;
    }
    saveData();
    renderStats();
    updateRank();
    if (leveled) showModal("¡SUBIDA DE NIVEL!", `Has alcanzado el nivel ${db.level}.<br>Estadísticas +2<br>Oro +100`);
}

function updateRank() {
    const totalStats = db.stats.str + db.stats.agi + db.stats.sen + db.stats.vit;
    let rank = 'E';
    if (totalStats > 80) rank = 'D';
    if (totalStats > 150) rank = 'C';
    if (totalStats > 300) rank = 'B';
    if (totalStats > 500) rank = 'A';
    if (totalStats > 1000) rank = 'S';

    const el = document.getElementById('rank-badge');
    el.innerText = rank;
    el.className = `rank-badge ${rank}`;
}

// --- HABITS (QUESTS) ---
function addHabit() {
    const name = document.getElementById('new-habit').value;
    if (!name) return;
    db.habits.push({ id: Date.now(), name, streak: 0, lastDone: '' });
    document.getElementById('new-habit').value = '';
    saveData(); renderHabits();
}

function completeHabit(id) {
    const h = db.habits.find(x => x.id === id);
    const today = new Date().toDateString();
    if (h.lastDone === today) return;

    h.streak++;
    h.lastDone = today;

    // Rewards
    const xpGain = 10 + (h.streak * 2);
    const goldGain = 5 + h.streak;

    db.gold += goldGain;
    addXP(xpGain);

    saveData(); renderAll();
    showModal("MISIÓN COMPLETADA", `${h.name}<br>+${xpGain} EXP<br>+${goldGain} ORO`);
}

function deleteHabit(id) {
    if (confirm("¿Borrar misión?")) {
        db.habits = db.habits.filter(x => x.id !== id);
        saveData(); renderHabits();
    }
}

// --- BOSSES (DUNGEONS) ---
function addBoss() {
    const name = document.getElementById('boss-name').value;
    if (!name) return;
    // Random rewards based on level
    const rewardXp = 100 * db.level;
    const rewardGold = 50 * db.level;

    db.bosses.push({ id: Date.now(), name, rewardXp, rewardGold });
    document.getElementById('boss-name').value = '';
    saveData(); renderBosses();
}

function defeatBoss(id) {
    const b = db.bosses.find(x => x.id === id);
    if (confirm(`¿Has completado: ${b.name}?`)) {
        addXP(b.rewardXp);
        db.gold += b.rewardGold;
        db.bosses = db.bosses.filter(x => x.id !== id); // Remove after clear
        saveData(); renderAll();
        showModal("¡JEFE DERROTADO!", `Has limpiado la mazmorra.<br>+${b.rewardXp} EXP<br>+${b.rewardGold} ORO`);
    }
}

// --- SHOP ---
function addShopItem() {
    const name = document.getElementById('shop-name').value;
    const cost = parseInt(document.getElementById('shop-cost').value);
    if (!name || !cost) return;

    db.shopItems.push({ id: Date.now(), name, cost });
    document.getElementById('shop-name').value = '';
    document.getElementById('shop-cost').value = '';
    saveData(); renderShop();
}

function buyItem(id) {
    const item = db.shopItems.find(x => x.id === id);
    if (db.gold >= item.cost) {
        if (confirm(`¿Comprar "${item.name}" por ${item.cost} Oro?`)) {
            db.gold -= item.cost;
            saveData(); renderAll();
            showModal("COMPRA REALIZADA", `Disfruta tu recompensa:<br><b>${item.name}</b>`);
        }
    } else {
        showModal("FONDOS INSUFICIENTES", "Necesitas más oro, cazador.");
    }
}

function deleteShopItem(id) {
    db.shopItems = db.shopItems.filter(x => x.id !== id);
    saveData(); renderShop();
}

// --- RENDERERS ---
function renderAll() {
    renderStats(); renderHabits(); renderBosses(); renderShop();
}

function renderStats() {
    document.getElementById('level-val').innerText = db.level;
    document.getElementById('str-val').innerText = db.stats.str;
    document.getElementById('agi-val').innerText = db.stats.agi;
    document.getElementById('sen-val').innerText = db.stats.sen;
    document.getElementById('vit-val').innerText = db.stats.vit;
    document.getElementById('gold-val').innerText = db.gold;

    document.getElementById('xp-current').innerText = db.xp;
    document.getElementById('xp-max').innerText = db.maxXp;
    const pct = (db.xp / db.maxXp) * 100;
    document.getElementById('xp-bar').style.width = `${pct}%`;
}

function renderHabits() {
    const list = document.getElementById('daily-list');
    list.innerHTML = '';
    const today = new Date().toDateString();

    db.habits.forEach(h => {
        const isDone = h.lastDone === today;
        const div = document.createElement('div');
        div.className = `quest-card ${isDone ? 'completed' : ''}`;
        div.innerHTML = `
                    <div class="quest-details">
                        <h4>${h.name}</h4>
                        <div class="quest-streak">Racha: ${h.streak} 🔥</div>
                    </div>
                    <div>
                        ${!isDone ? `<button onclick="completeHabit(${h.id})">CUMPLIR</button>` : '<span>✓</span>'}
                        <button class="btn-danger" style="padding:5px 10px; margin-left:10px;" onclick="deleteHabit(${h.id})">x</button>
                    </div>
                `;
        list.appendChild(div);
    });
}

function renderBosses() {
    const list = document.getElementById('dungeon-list');
    list.innerHTML = '';
    db.bosses.forEach(b => {
        const div = document.createElement('div');
        div.className = 'dungeon-card';
        div.innerHTML = `
                    <div class="dungeon-title">${b.name}</div>
                    <div class="dungeon-rewards">Recompensa: ${b.rewardXp} EXP | ${b.rewardGold} ORO</div>
                    <button class="btn-danger" style="width:100%" onclick="defeatBoss(${b.id})">COMPLETAR MAZMORRA</button>
                `;
        list.appendChild(div);
    });
}

function renderShop() {
    const list = document.getElementById('shop-list');
    list.innerHTML = '';
    db.shopItems.forEach(item => {
        const div = document.createElement('div');
        div.className = 'shop-item';
        div.innerHTML = `
                    <div>
                        <div style="font-weight:bold; font-size:0.9rem;">${item.name}</div>
                        <div class="shop-price">${item.cost} G</div>
                    </div>
                    <div>
                        <button class="btn-buy" onclick="buyItem(${item.id})">COMPRAR</button>
                        <div style="font-size:0.7rem; color:#555; margin-top:5px; cursor:pointer;" onclick="deleteShopItem(${item.id})">Eliminar</div>
                    </div>
                `;
        list.appendChild(div);
    });
}

function showModal(title, msg) {
    document.getElementById('modal-title').innerHTML = title;
    document.getElementById('modal-msg').innerHTML = msg;
    document.getElementById('sys-modal').style.display = 'flex';
}

function closeModal(e) {
    if (e.target.id === 'sys-modal') e.target.style.display = 'none';
}

// --- PERSISTENCE ---
function saveData() { localStorage.setItem('soloSysV3', JSON.stringify(db)); }
function loadData() {
    const s = localStorage.getItem('soloSysV3');
    if (s) {
        const loaded = JSON.parse(s);
        // Merge data safely to avoid breaking old saves
        db = { ...db, ...loaded, stats: { ...db.stats, ...loaded.stats } };
        // Ensure arrays exist
        if (!db.bosses) db.bosses = [];
        if (!db.shopItems) db.shopItems = [];
        if (db.gold === undefined) db.gold = 0;
    }
}