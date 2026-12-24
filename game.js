/* ==========================================
   XYN 2.0 - ELYNDRA
   ARCHIVO: game.js

   BOSQUE DE ELYNDRA
   LA CUEVA OLVIDADA
   RUINAS DE LUNARETH

   INVENTARIO RPG
   COMBATE
   SISTEMA DE PAUSA
========================================== */

"use strict";


/* ==========================================
   1. ELEMENTOS HTML
========================================== */

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const crystalCount = document.getElementById("crystalCount");
const lifeCount = document.getElementById("lifeCount");
const messageBox = document.getElementById("message");

const startScreen = document.getElementById("startScreen");
const endingScreen = document.getElementById("ending");
const letter = document.getElementById("letter");

const startButton = document.getElementById("startButton");
const letterButton = document.getElementById("letterButton");
const restartButton = document.getElementById("restartButton");

const actionButton = document.getElementById("actionButton");
const inventoryButton = document.getElementById("inventoryButton");

const inventoryScreen = document.getElementById("inventoryScreen");
const closeInventoryButton = document.getElementById("closeInventoryButton");

const ironSwordStatus = document.getElementById("ironSwordStatus");

const zoneIndicator = document.getElementById("zoneIndicator");
const gameFrame = document.getElementById("gameFrame");

const inventoryGrid = document.getElementById("inventoryGrid");

const selectedItemIcon = document.getElementById("selectedItemIcon");
const selectedItemName = document.getElementById("selectedItemName");
const selectedItemType = document.getElementById("selectedItemType");
const selectedItemDescription = document.getElementById("selectedItemDescription");
const selectedItemStats = document.getElementById("selectedItemStats");

const lunarethScreen = document.getElementById("lunarethScreen");
const enterLunarethButton = document.getElementById("enterLunarethButton");

/* Elementos nuevos de pausa */

const pauseButton = document.getElementById("pauseButton");
const mobilePauseButton = document.getElementById("mobilePauseButton");
const pauseScreen = document.getElementById("pauseScreen");
const resumeButton = document.getElementById("resumeButton");
const pauseRestartButton = document.getElementById("pauseRestartButton");


/* ==========================================
   2. CONFIGURACION GENERAL
========================================== */

const TILE = 32;
const COLS = 30;
const ROWS = 20;

const ATTACK_COOLDOWN = 0.5;
const ATTACK_DURATION = 0.18;
const ATTACK_RANGE = 55;

const SHADOW_HP = 2;
const SKELETON_HP = 4;
const SENTINEL_HP = 3;

const INVENTORY_SIZE = 40;

let running = false;
let paused = false;
let inventoryOpen = false;

let lastTime = 0;
let animationId = null;

let crystals = 0;
let gameWon = false;

let defeatPending = false;
let guardianCooldown = 0;

let attackCooldown = 0;
let attackAnimation = 0;

let currentZone = "forest";
let selectedSlot = -1;

let messageTimer = null;
let defeatTimer = null;
let endingTimer = null;

/* Temporizadores internos que pueden pausarse */

let defeatCountdown = -1;
let endingCountdown = -1;
let messageCountdown = 0;


/* ==========================================
   3. CONTROLES
========================================== */

const keys = {};

const touch = {
    up: false,
    down: false,
    left: false,
    right: false
};

function clearControls() {

    Object.keys(keys).forEach(key => {
        keys[key] = false;
    });

    Object.keys(touch).forEach(key => {
        touch[key] = false;
    });
}


/* ==========================================
   4. PERSONAJE PRINCIPAL
========================================== */

const player = {
    x: 3 * TILE,
    y: 3 * TILE,

    speed: 145,

    direction: "down",
    moving: false,
    frame: 0,

    lives: 3,
    invulnerable: 0
};


/* ==========================================
   5. GUARDIANES
========================================== */

const cats = [
    {
        x: player.x - 40,
        y: player.y + 25,
        color: "#e8d9ff"
    },
    {
        x: player.x - 65,
        y: player.y + 45,
        color: "#24202f"
    }
];


/* ==========================================
   6. OBJETOS DEL BOSQUE
========================================== */

const npc = {
    x: 14 * TILE,
    y: 7 * TILE
};

const chest = {
    x: 25 * TILE,
    y: 15 * TILE,
    opened: false
};

const lunarethGate = {
    x: 27 * TILE,
    y: 15 * TILE,
    opened: false
};

const secretEntrance = {
    x: 8 * TILE,
    y: 3 * TILE,
    discovered: false
};

let crystalsList = [];
let shadows = [];

let previousCrystalPositions = new Set();
let previousCrystalSignature = "";


/* ==========================================
   7. OBJETOS DE LA CUEVA
========================================== */

const caveExit = {
    x: 3 * TILE,
    y: 3 * TILE
};

const ironSword = {
    x: 24 * TILE,
    y: 15 * TILE,
    collected: false
};

let skeletons = [];


/* ==========================================
   8. OBJETOS DE LUNARETH
========================================== */

const lunarethReturn = {
    x: 3 * TILE,
    y: 15 * TILE
};

const lunarethTower = {
    x: 25 * TILE,
    y: 4 * TILE
};

let sentinels = [];


/* ==========================================
   9. INVENTARIO
========================================== */

const inventory = {
    ironSword: false,
    lunarethKey: false,
    slots: Array(INVENTORY_SIZE).fill(null)
};

const itemDatabase = {

    ironSword: {
        name: "Espada de Hierro",
        icon: "⚔️",
        type: "Arma",

        description:
            "Una antigua espada encontrada en La Cueva Olvidada. Su hoja todavía conserva la fuerza necesaria para proteger a Xyn.",

        stats:
            "Daño: 1 por golpe efectivo.\n" +
            "Sombras: 2 golpes.\n" +
            "Esqueletos: 4 golpes.\n" +
            "Centinelas: 3 golpes."
    },

    lunarethKey: {
        name: "Llave de Lunareth",
        icon: "🗝️",
        type: "Objeto importante",

        description:
            "Una llave de plata con una piedra violeta. Permite abrir el antiguo portón que conduce a Las Ruinas de Lunareth.",

        stats:
            "Uso: abrir el portón del bosque.\n" +
            "Estado: objeto de misión."
    }
};


/* ==========================================
   10. AGREGAR OBJETOS
========================================== */

function addItem(itemId) {

    if (!itemDatabase[itemId]) {
        return false;
    }

    if (inventory.slots.includes(itemId)) {
        return true;
    }

    const emptySlot = inventory.slots.indexOf(null);

    if (emptySlot === -1) {
        showMessage("🎒 El inventario está lleno.");
        return false;
    }

    inventory.slots[emptySlot] = itemId;

    if (itemId === "ironSword") {
        inventory.ironSword = true;
        ironSword.collected = true;
    }

    if (itemId === "lunarethKey") {
        inventory.lunarethKey = true;
    }

    updateInventory();

    return true;
}


/* ==========================================
   11. LIMPIAR INVENTARIO
========================================== */

function clearInventory() {

    inventory.ironSword = false;
    inventory.lunarethKey = false;

    inventory.slots.fill(null);

    selectedSlot = -1;

    ironSword.collected = false;

    updateInventory();
}


/* ==========================================
   12. MAPA DEL BOSQUE
========================================== */

const forestMap = [];

for (let y = 0; y < ROWS; y++) {

    forestMap[y] = [];

    for (let x = 0; x < COLS; x++) {

        let v = 0;

        if (
            x === 0 ||
            y === 0 ||
            x === COLS - 1 ||
            y === ROWS - 1
        ) {
            v = 1;
        }

        if (x > 10 && x < 14 && y > 10 && y < 18) {
            v = 2;
        }

        if (x > 20 && x < 24 && y > 6 && y < 10) {
            v = 2;
        }

        if ((x === 5 || x === 6) && y > 5 && y < 10) {
            v = 1;
        }

        if ((x === 11 || x === 12) && y === 4) {
            v = 1;
        }

        if ((x === 21 || x === 22) && y === 14) {
            v = 1;
        }

        if ((x + y) % 11 === 0 && v === 0) {
            v = 3;
        }

        if (y === 9 && x > 2 && x < 27) {
            v = 4;
        }

        if (x === 14 && y > 3 && y < 17) {
            v = 4;
        }

        if (y === 15 && x > 14 && x < 27) {
            v = 4;
        }

        forestMap[y][x] = v;
    }
}

[
    [3, 3],
    [14, 7],
    [25, 15],
    [27, 15],
    [8, 3]
].forEach(([x, y]) => {
    forestMap[y][x] = 4;
});


/* ==========================================
   13. MAPA DE LA CUEVA
========================================== */

const caveMap = [];

for (let y = 0; y < ROWS; y++) {

    caveMap[y] = [];

    for (let x = 0; x < COLS; x++) {

        let v = 0;

        if (
            x === 0 ||
            y === 0 ||
            x === COLS - 1 ||
            y === ROWS - 1
        ) {
            v = 1;
        }

        if (x >= 7 && x <= 9 && y >= 5 && y <= 13) {
            v = 1;
        }

        if (x >= 14 && x <= 16 && y >= 2 && y <= 10) {
            v = 1;
        }

        if (x >= 20 && x <= 22 && y >= 8 && y <= 17) {
            v = 1;
        }

        if (y === 8 && x >= 6 && x <= 10) {
            v = 0;
        }

        if (y === 6 && x >= 13 && x <= 17) {
            v = 0;
        }

        if (y === 13 && x >= 19 && x <= 23) {
            v = 0;
        }

        if (v === 0 && (x * 3 + y * 5) % 19 === 0) {
            v = 2;
        }

        if (v === 0 && (x + y * 2) % 23 === 0) {
            v = 3;
        }

        caveMap[y][x] = v;
    }
}

caveMap[3][3] = 0;
caveMap[15][24] = 0;


/* ==========================================
   14. MAPA DE LUNARETH
========================================== */

const lunarethMap = [];

for (let y = 0; y < ROWS; y++) {

    lunarethMap[y] = [];

    for (let x = 0; x < COLS; x++) {

        let v = 0;

        if (
            x === 0 ||
            y === 0 ||
            x === COLS - 1 ||
            y === ROWS - 1
        ) {
            v = 1;
        }

        /* Edificios derrumbados */

        if (
            x >= 8 && x <= 11 &&
            y >= 4 && y <= 8
        ) {
            v = 2;
        }

        if (
            x >= 17 && x <= 20 &&
            y >= 11 && y <= 15
        ) {
            v = 2;
        }

        /* Nuevas ruinas */

        if (
            x >= 5 && x <= 7 &&
            y >= 11 && y <= 13
        ) {
            v = 2;
        }

        if (
            x >= 22 && x <= 24 &&
            y >= 7 && y <= 9
        ) {
            v = 2;
        }

        /* Flores mágicas */

        if (v === 0 && (x * 5 + y * 3) % 17 === 0) {
            v = 3;
        }

        lunarethMap[y][x] = v;
    }
}

/* Despejar puntos importantes */

[
    [3, 15],
    [4, 15],
    [25, 4],
    [25, 5],
    [24, 5]
].forEach(([x, y]) => {
    lunarethMap[y][x] = 0;
});


/* ==========================================
   15. MAPA ACTUAL
========================================== */

function getCurrentMap() {

    if (currentZone === "forest") {
        return forestMap;
    }

    if (currentZone === "cave") {
        return caveMap;
    }

    return lunarethMap;
}


/* ==========================================
   16. CRISTALES ALEATORIOS
========================================== */

function randomizeCrystals() {

    const candidates = [];

    const reserved = [
        [3, 3],
        [14, 7],
        [25, 15],
        [27, 15],
        [8, 15],
        [22, 4],
        [26, 11],
        [8, 3]
    ];

    for (let y = 2; y < ROWS - 2; y++) {

        for (let x = 2; x < COLS - 2; x++) {

            if (
                forestMap[y][x] === 1 ||
                forestMap[y][x] === 2
            ) {
                continue;
            }

            const reservedArea = reserved.some(([rx, ry]) => {
                return Math.hypot(x - rx, y - ry) < 3.2;
            });

            if (reservedArea) {
                continue;
            }

            candidates.push([x, y]);
        }
    }

    for (let i = candidates.length - 1; i > 0; i--) {

        const j = Math.floor(Math.random() * (i + 1));

        [
            candidates[i],
            candidates[j]
        ] = [
            candidates[j],
            candidates[i]
        ];
    }

    const fresh = candidates.filter(([x, y]) => {
        return !previousCrystalPositions.has(`${x},${y}`);
    });

    const pool = fresh.length >= 3
        ? fresh
        : candidates;

    let chosen = pool.slice(0, 3);

    const signature = positions => {
        return positions
            .map(([x, y]) => `${x},${y}`)
            .sort()
            .join("|");
    };

    if (
        signature(chosen) === previousCrystalSignature &&
        pool.length >= 6
    ) {
        chosen = pool.slice(3, 6);
    }

    previousCrystalPositions = new Set(
        chosen.map(([x, y]) => `${x},${y}`)
    );

    previousCrystalSignature = signature(chosen);

    crystalsList = chosen.map(([x, y]) => ({
        x: x * TILE,
        y: y * TILE,
        collected: false
    }));
}


/* ==========================================
   17. CREAR SOMBRAS
========================================== */

function spawnShadows() {

    shadows = [
        [8, 15],
        [22, 4],
        [26, 11]
    ].map(([x, y]) => ({
        x: x * TILE,
        y: y * TILE,

        hp: SHADOW_HP,
        maxHp: SHADOW_HP,

        active: true,
        respawn: 0,
        hitFlash: 0
    }));
}


/* ==========================================
   18. CREAR ESQUELETOS
========================================== */

function spawnSkeletons() {

    skeletons = [
        [11, 15],
        [25, 5]
    ].map(([x, y], index) => ({
        x: x * TILE,
        y: y * TILE,

        hp: SKELETON_HP,
        maxHp: SKELETON_HP,

        active: true,
        hitFlash: 0,

        shieldTimer: 0,
        shieldCooldown: index === 0 ? 1.2 : 1.8,

        attackCooldown: index === 0 ? 1.5 : 2,
        attackWindup: 0,
        attackFlash: 0,

        facing: "down"
    }));
}


/* ==========================================
   19. CREAR CENTINELAS
========================================== */

function spawnSentinels() {

    sentinels = [
        [10, 14],
        [16, 6],
        [24, 12]
    ].map(([x, y], index) => ({
        x: x * TILE,
        y: y * TILE,

        hp: SENTINEL_HP,
        maxHp: SENTINEL_HP,

        active: true,
        hitFlash: 0,

        speed: 38,
        detection: 190,

        attackCooldown: 1.5 + index * 0.3,
        attackWindup: 0,
        attackFlash: 0,

        facing: "down"
    }));
}


/* ==========================================
   20. DIBUJAR TERRENO DEL BOSQUE
========================================== */

function drawForestTile(x, y, type) {

    const px = x * TILE;
    const py = y * TILE;

    if (type === 0 || type === 3) {

        ctx.fillStyle = "#394c49";
        ctx.fillRect(px, py, TILE, TILE);

        ctx.fillStyle = "#45604f";
        ctx.fillRect(px + 3, py + 5, 4, 3);
        ctx.fillRect(px + 21, py + 20, 3, 3);
    }

    if (type === 3) {

        ctx.fillStyle = "#c78aff";
        ctx.fillRect(px + 9, py + 8, 4, 4);
        ctx.fillRect(px + 17, py + 13, 4, 4);

        ctx.fillStyle = "#f6c4ff";
        ctx.fillRect(px + 11, py + 10, 2, 2);
    }

    if (type === 4) {

        ctx.fillStyle = "#76618a";
        ctx.fillRect(px, py, TILE, TILE);

        ctx.fillStyle = "#9477a7";
        ctx.fillRect(px + 4, py + 5, 5, 3);
        ctx.fillRect(px + 21, py + 20, 4, 3);
    }

    if (type === 2) {

        ctx.fillStyle = "#382e79";
        ctx.fillRect(px, py, TILE, TILE);

        ctx.fillStyle = "#7665d6";
        ctx.fillRect(px + 5, py + 8, 12, 2);
        ctx.fillRect(px + 18, py + 22, 9, 2);
    }

    if (type === 1) {

        ctx.fillStyle = "#394c49";
        ctx.fillRect(px, py, TILE, TILE);

        ctx.fillStyle = "#302046";
        ctx.fillRect(px + 12, py + 17, 9, 15);

        ctx.fillStyle = "#25483f";
        ctx.fillRect(px + 3, py + 2, 26, 23);

        ctx.fillStyle = "#386353";
        ctx.fillRect(px + 7, py + 5, 18, 14);

        ctx.fillStyle = "#6e4c91";
        ctx.fillRect(px + 10, py + 8, 4, 4);
    }
}


/* ==========================================
   21. DIBUJAR TERRENO DE LA CUEVA
========================================== */

function drawCaveTile(x, y, type) {

    const px = x * TILE;
    const py = y * TILE;

    ctx.fillStyle = "#242334";
    ctx.fillRect(px, py, TILE, TILE);

    ctx.fillStyle = "#302e43";
    ctx.fillRect(px + 4, py + 6, 7, 3);
    ctx.fillRect(px + 20, py + 22, 5, 3);

    if (type === 1) {

        ctx.fillStyle = "#11101d";
        ctx.fillRect(px, py, TILE, TILE);

        ctx.fillStyle = "#49445f";
        ctx.fillRect(px + 2, py + 3, 28, 25);

        ctx.fillStyle = "#302b43";
        ctx.fillRect(px + 5, py + 8, 21, 15);

        ctx.fillStyle = "#665a7c";
        ctx.fillRect(px + 4, py + 4, 11, 3);
    }

    if (type === 2) {

        ctx.fillStyle = "#815ac6";
        ctx.fillRect(px + 12, py + 8, 9, 17);

        ctx.fillStyle = "#d7b7ff";
        ctx.fillRect(px + 15, py + 10, 3, 10);

        ctx.fillStyle = "#a879ff55";
        ctx.fillRect(px + 7, py + 4, 19, 25);
    }

    if (type === 3) {

        ctx.fillStyle = "#665c75";
        ctx.fillRect(px + 9, py + 8, 14, 18);

        ctx.fillStyle = "#9683aa";
        ctx.fillRect(px + 12, py + 11, 8, 3);
    }
}


/* ==========================================
   22. TERRENO DE LUNARETH
========================================== */

function drawLunarethTile(x, y, type) {

    const px = x * TILE;
    const py = y * TILE;

    ctx.fillStyle = "#45475f";
    ctx.fillRect(px, py, TILE, TILE);

    ctx.fillStyle = "#666986";
    ctx.fillRect(px + 4, py + 7, 12, 3);
    ctx.fillRect(px + 20, py + 22, 8, 3);

    if (type === 1 || type === 2) {

        ctx.fillStyle = type === 1
            ? "#292c46"
            : "#575573";

        ctx.fillRect(px, py, TILE, TILE);

        ctx.fillStyle = "#8985a7";
        ctx.fillRect(px + 3, py + 4, 25, 4);
        ctx.fillRect(px + 7, py + 15, 18, 3);

        if (type === 2) {

            ctx.fillStyle = "#302d49";
            ctx.fillRect(px + 4, py + 21, 24, 6);

            ctx.fillStyle = "#aaa1bc";
            ctx.fillRect(px + 7, py + 9, 8, 3);
        }
    }

    if (type === 3) {

        ctx.fillStyle = "#a879ff";
        ctx.fillRect(px + 13, py + 12, 5, 5);

        ctx.fillStyle = "#e5c4ff";
        ctx.fillRect(px + 15, py + 10, 2, 4);
    }
}


/* ==========================================
   23. EDIFICIOS DESTRUIDOS
========================================== */

function drawRuinedBuilding(x, y, width, height) {

    ctx.fillStyle = "#25253d";
    ctx.fillRect(x + 4, y + 7, width, height);

    ctx.fillStyle = "#696581";
    ctx.fillRect(x, y, width, height - 5);

    ctx.fillStyle = "#9990ac";
    ctx.fillRect(x + 4, y + 4, width - 8, 6);

    /* Techo derrumbado */

    ctx.fillStyle = "#38334e";

    ctx.fillRect(x + 8, y - 8, width - 16, 12);
    ctx.fillRect(x + 20, y - 14, width - 40, 8);

    /* Grietas */

    ctx.fillStyle = "#302a43";
    ctx.fillRect(x + 15, y + 14, 3, 20);
    ctx.fillRect(x + 18, y + 31, 12, 3);

    /* Ventanas */

    ctx.fillStyle = "#151326";
    ctx.fillRect(x + 12, y + 18, 15, 20);
    ctx.fillRect(x + width - 28, y + 18, 15, 20);

    /* Puerta */

    ctx.fillRect(
        x + width / 2 - 12,
        y + height - 30,
        24,
        30
    );
}


/* ==========================================
   24. COLUMNAS ANTIGUAS
========================================== */

function drawAncientColumn(x, y) {

    ctx.fillStyle = "#39364f";
    ctx.fillRect(x + 7, y + 8, 20, 39);

    ctx.fillStyle = "#a39bb6";
    ctx.fillRect(x + 4, y + 4, 26, 8);

    ctx.fillStyle = "#79718f";
    ctx.fillRect(x + 9, y + 12, 16, 28);

    ctx.fillStyle = "#a39bb6";
    ctx.fillRect(x + 2, y + 40, 30, 8);

    ctx.fillStyle = "#4e4765";
    ctx.fillRect(x + 15, y + 17, 3, 19);
}


/* ==========================================
   25. ESTATUAS DE LUNARETH
========================================== */

function drawAncientStatue(x, y) {

    /* Pedestal */

    ctx.fillStyle = "#49445f";
    ctx.fillRect(x, y + 36, 42, 14);

    ctx.fillStyle = "#9990ae";
    ctx.fillRect(x + 4, y + 38, 34, 4);

    /* Figura */

    ctx.fillStyle = "#817b9d";
    ctx.fillRect(x + 12, y + 12, 18, 27);

    /* Cabeza */

    ctx.fillStyle = "#a59db9";
    ctx.fillRect(x + 14, y, 14, 15);

    /* Ojos mágicos */

    ctx.fillStyle = "#c49aff";
    ctx.fillRect(x + 16, y + 7, 3, 3);
    ctx.fillRect(x + 24, y + 7, 3, 3);
}


/* ==========================================
   26. PERSONAJES
========================================== */

function drawCharacter(x, y, color, cat = false) {

    const px = Math.round(x);
    const py = Math.round(y);

    if (cat) {

        ctx.fillStyle = "#171025";
        ctx.fillRect(px + 7, py + 20, 19, 7);

        ctx.fillStyle = color;
        ctx.fillRect(px + 5, py + 10, 21, 14);
        ctx.fillRect(px + 6, py + 5, 7, 9);
        ctx.fillRect(px + 19, py + 5, 7, 9);

        ctx.fillStyle = "#f4c7ff";
        ctx.fillRect(px + 11, py + 13, 3, 3);
        ctx.fillRect(px + 20, py + 13, 3, 3);

        ctx.fillStyle = "#171025";
        ctx.fillRect(px + 14, py + 18, 4, 2);

    } else {

        ctx.fillStyle = "#21162b";
        ctx.fillRect(px + 6, py + 26, 22, 5);

        ctx.fillStyle = "#21162e";
        ctx.fillRect(px + 7, py + 3, 19, 11);
        ctx.fillRect(px + 5, py + 8, 23, 8);

        ctx.fillStyle = "#f2c5bc";
        ctx.fillRect(px + 9, py + 10, 15, 13);

        ctx.fillStyle = "#372449";
        ctx.fillRect(px + 6, py + 8, 5, 15);
        ctx.fillRect(px + 22, py + 8, 5, 14);

        ctx.fillStyle = "#35203d";
        ctx.fillRect(px + 12, py + 15, 2, 3);
        ctx.fillRect(px + 20, py + 15, 2, 3);

        ctx.fillStyle = "#a978ed";
        ctx.fillRect(px + 7, py + 23, 21, 12);

        ctx.fillStyle = "#e3bdff";
        ctx.fillRect(px + 13, py + 24, 9, 4);

        ctx.fillStyle = "#342044";
        ctx.fillRect(px + 9, py + 34, 6, 5);
        ctx.fillRect(px + 21, py + 34, 6, 5);
    }
}


/* ==========================================
   27. ESPADA EQUIPADA
========================================== */

function getDirectionVector(direction) {

    if (direction === "up") return { x: 0, y: -1 };
    if (direction === "down") return { x: 0, y: 1 };
    if (direction === "left") return { x: -1, y: 0 };

    return { x: 1, y: 0 };
}

function drawEquippedSword() {

    if (!inventory.ironSword) {
        return;
    }

    const direction = getDirectionVector(player.direction);

    const cx = player.x + 17;
    const cy = player.y + 21;

    const attacking = attackAnimation > 0;
    const length = attacking ? 36 : 21;

    const startX = cx + direction.x * 9;
    const startY = cy + direction.y * 9;

    const endX = startX + direction.x * length;
    const endY = startY + direction.y * length;

    ctx.strokeStyle = "#8c6a43";
    ctx.lineWidth = 6;

    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(
        startX + direction.x * 9,
        startY + direction.y * 9
    );
    ctx.stroke();

    ctx.strokeStyle = attacking
        ? "#fff4ff"
        : "#c9d3e0";

    ctx.lineWidth = attacking ? 7 : 5;

    ctx.beginPath();
    ctx.moveTo(
        startX + direction.x * 9,
        startY + direction.y * 9
    );
    ctx.lineTo(endX, endY);
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(endX - 2, endY - 2, 4, 4);
}


/* ==========================================
   28. BARRAS DE VIDA
========================================== */

function drawHealthBar(enemy) {

    if (!inventory.ironSword) {
        return;
    }

    const x = Math.round(enemy.x);
    const y = Math.round(enemy.y) - 12;

    const width = 32;
    const height = 5;

    const ratio = Math.max(
        0,
        enemy.hp / enemy.maxHp
    );

    ctx.fillStyle = "#100b20";
    ctx.fillRect(x - 1, y - 1, width + 2, height + 2);

    ctx.fillStyle = "#522d46";
    ctx.fillRect(x, y, width, height);

    if (ratio > 0.5) {
        ctx.fillStyle = "#65dc91";
    } else if (ratio > 0.25) {
        ctx.fillStyle = "#ffd166";
    } else {
        ctx.fillStyle = "#ff647c";
    }

    ctx.fillRect(x, y, width * ratio, height);
}


/* ==========================================
   29. SOMBRAS
========================================== */

function drawShadow(s) {

    const x = Math.round(s.x);
    const y = Math.round(s.y);

    ctx.fillStyle = s.hitFlash > 0
        ? "#d9a5ff"
        : "#080611";

    ctx.fillRect(x + 7, y + 7, 20, 28);
    ctx.fillRect(x + 3, y + 14, 28, 17);

    ctx.fillStyle = "#241536";
    ctx.fillRect(x + 9, y + 10, 16, 19);

    ctx.fillStyle = "#d8b4ff";
    ctx.fillRect(x + 11, y + 16, 4, 3);
    ctx.fillRect(x + 21, y + 16, 4, 3);

    ctx.fillStyle = "#090611";
    ctx.fillRect(x + 5, y + 31, 8, 8);
    ctx.fillRect(x + 22, y + 31, 8, 8);

    drawHealthBar(s);
}


/* ==========================================
   30. ESQUELETOS
========================================== */

function drawSkeleton(s) {

    const x = Math.round(s.x);
    const y = Math.round(s.y);

    const boneColor = s.hitFlash > 0
        ? "#ff9bcf"
        : "#e0d7c7";

    ctx.fillStyle = "#11101d";
    ctx.fillRect(x + 5, y + 31, 25, 5);

    ctx.fillStyle = boneColor;
    ctx.fillRect(x + 10, y + 25, 5, 12);
    ctx.fillRect(x + 21, y + 25, 5, 12);
    ctx.fillRect(x + 9, y + 13, 18, 15);

    ctx.fillStyle = "#5d5364";
    ctx.fillRect(x + 12, y + 17, 12, 2);
    ctx.fillRect(x + 12, y + 22, 12, 2);

    ctx.fillStyle = boneColor;
    ctx.fillRect(x + 8, y + 2, 20, 15);
    ctx.fillRect(x + 12, y + 15, 12, 5);

    ctx.fillStyle = "#261b35";
    ctx.fillRect(x + 12, y + 8, 4, 5);
    ctx.fillRect(x + 21, y + 8, 4, 5);

    ctx.fillStyle = "#9ca8b8";
    ctx.fillRect(x + 29, y + 6, 4, 21);

    ctx.fillStyle = "#c9d3df";
    ctx.fillRect(x + 30, y + 3, 2, 17);

    ctx.fillStyle = "#8c6a43";
    ctx.fillRect(x + 25, y + 24, 12, 4);

    ctx.fillStyle = s.shieldTimer > 0
        ? "#d5b7ff"
        : "#65527f";

    ctx.fillRect(x + 1, y + 15, 10, 17);

    ctx.fillStyle = "#c3a0e8";
    ctx.fillRect(x + 4, y + 18, 4, 10);

    if (s.shieldTimer > 0) {
        ctx.strokeStyle = "#d7b7ff";
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 2, y + 12, 15, 23);
    }

    if (s.attackWindup > 0) {
        ctx.fillStyle = "#ffca75";
        ctx.fillRect(x + 14, y - 8, 5, 6);
    }

    if (s.attackFlash > 0) {
        ctx.fillStyle = "#fff0b8";
        ctx.fillRect(x + 27, y + 2, 8, 4);
    }

    drawHealthBar(s);
}


/* ==========================================
   31. CENTINELAS OLVIDADOS
========================================== */

function drawSentinel(s) {

    const x = Math.round(s.x);
    const y = Math.round(s.y);

    const armorColor = s.hitFlash > 0
        ? "#ffb5d9"
        : "#55546e";

    /* Sombra */

    ctx.fillStyle = "#171528";
    ctx.fillRect(x + 5, y + 31, 26, 5);

    /* Piernas */

    ctx.fillStyle = "#343349";
    ctx.fillRect(x + 9, y + 25, 7, 12);
    ctx.fillRect(x + 21, y + 25, 7, 12);

    /* Armadura */

    ctx.fillStyle = armorColor;
    ctx.fillRect(x + 6, y + 12, 25, 19);

    ctx.fillStyle = "#8683a1";
    ctx.fillRect(x + 11, y + 16, 15, 4);

    /* Casco */

    ctx.fillStyle = armorColor;
    ctx.fillRect(x + 8, y + 2, 22, 16);

    ctx.fillStyle = "#27243c";
    ctx.fillRect(x + 10, y + 9, 18, 6);

    /* Ojos */

    ctx.fillStyle = "#d3a6ff";
    ctx.fillRect(x + 13, y + 11, 4, 3);
    ctx.fillRect(x + 22, y + 11, 4, 3);

    /* Escudo */

    ctx.fillStyle = "#454364";
    ctx.fillRect(x + 1, y + 16, 11, 18);

    ctx.fillStyle = "#a879ff";
    ctx.fillRect(x + 4, y + 20, 5, 9);

    /* Espada */

    ctx.fillStyle = "#c5cbd8";
    ctx.fillRect(x + 30, y + 5, 4, 23);

    ctx.fillStyle = "#e1e5ef";
    ctx.fillRect(x + 31, y + 2, 2, 19);

    ctx.fillStyle = "#a58a61";
    ctx.fillRect(x + 27, y + 25, 10, 4);

    /* Aviso de ataque */

    if (s.attackWindup > 0) {
        ctx.fillStyle = "#ffcc76";
        ctx.fillRect(x + 14, y - 8, 6, 6);
    }

    if (s.attackFlash > 0) {
        ctx.fillStyle = "#fff0b8";
        ctx.fillRect(x + 28, y + 1, 9, 5);
    }

    drawHealthBar(s);
}


/* ==========================================
   32. CRISTALES Y COFRE
========================================== */

function drawCrystal(x, y) {

    ctx.fillStyle = "#a66bff";

    ctx.fillRect(x + 10, y + 2, 12, 5);
    ctx.fillRect(x + 6, y + 7, 20, 15);
    ctx.fillRect(x + 10, y + 22, 12, 5);

    ctx.fillStyle = "#e8c5ff";
    ctx.fillRect(x + 12, y + 7, 5, 13);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x + 13, y + 9, 3, 4);
}

function drawChest(x, y, opened) {

    ctx.fillStyle = "#3b2059";
    ctx.fillRect(x + 4, y + 14, 25, 15);

    ctx.fillStyle = "#bd7c40";
    ctx.fillRect(x + 4, y + 10, 25, 10);
    ctx.fillRect(x + 6, y + 5, 21, 8);

    ctx.fillStyle = "#f5cb68";
    ctx.fillRect(x + 14, y + 13, 5, 7);

    if (opened) {
        ctx.fillStyle = "#ffdf8d";
        ctx.fillRect(x + 9, y + 2, 17, 3);
    }
}


/* ==========================================
   33. ENTRADA SECRETA
========================================== */

function drawSecretEntrance() {

    const x = secretEntrance.x;
    const y = secretEntrance.y;

    ctx.fillStyle = "#1b1725";
    ctx.fillRect(x + 5, y + 3, 23, 29);

    ctx.fillStyle = "#315344";

    for (let i = 0; i < 5; i++) {
        ctx.fillRect(x + 5 + i * 5, y, 3, 32);
    }

    ctx.fillStyle = "#51745c";
    ctx.fillRect(x + 8, y + 7, 7, 4);
    ctx.fillRect(x + 20, y + 20, 7, 4);

    if (secretEntrance.discovered) {
        ctx.fillStyle = "#c5a1ff";
        ctx.fillRect(x + 12, y + 12, 8, 10);
    }
}


/* ==========================================
   34. ESPADA EN LA CUEVA
========================================== */

function drawIronSword() {

    if (ironSword.collected) {
        return;
    }

    const x = ironSword.x;
    const y = ironSword.y;

    ctx.fillStyle = "#d5d9e5";
    ctx.fillRect(x + 15, y + 3, 4, 19);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x + 16, y + 4, 2, 12);

    ctx.fillStyle = "#8c6a43";
    ctx.fillRect(x + 9, y + 20, 16, 4);
    ctx.fillRect(x + 15, y + 24, 4, 7);

    ctx.fillStyle = "#f5cb68";
    ctx.fillRect(x + 14, y + 19, 6, 4);
}


/* ==========================================
   35. PORTON DE LUNARETH
========================================== */

function drawLunarethGate() {

    const x = lunarethGate.x;
    const y = lunarethGate.y;

    ctx.fillStyle = "#48405f";
    ctx.fillRect(x - 5, y - 8, 42, 45);

    ctx.fillStyle = "#8273a2";
    ctx.fillRect(x - 5, y - 8, 7, 45);
    ctx.fillRect(x + 30, y - 8, 7, 45);

    ctx.fillStyle = lunarethGate.opened
        ? "#171328"
        : "#282136";

    ctx.fillRect(x + 3, y + 1, 26, 34);

    if (!lunarethGate.opened) {

        ctx.fillStyle = "#a879ff";

        for (let i = 0; i < 4; i++) {
            ctx.fillRect(x + 8 + i * 5, y + 4, 2, 27);
        }

        ctx.fillStyle = "#e8c98c";
        ctx.fillRect(x + 15, y + 17, 5, 7);
    }
}


/* ==========================================
   36. TORRE DE LUNARETH
========================================== */

function drawLunarethTower() {

    const x = lunarethTower.x;
    const y = lunarethTower.y;

    ctx.fillStyle = "#29253f";
    ctx.fillRect(x - 12, y - 15, 58, 65);

    ctx.fillStyle = "#777296";
    ctx.fillRect(x - 9, y - 12, 52, 12);

    ctx.fillStyle = "#514b70";
    ctx.fillRect(x - 5, y + 1, 44, 43);

    ctx.fillStyle = "#171326";
    ctx.fillRect(x + 8, y + 15, 20, 30);

    ctx.fillStyle = "#c49aff";
    ctx.fillRect(x + 14, y + 22, 8, 10);
}


/* ==========================================
   37. DIBUJAR MUNDO
========================================== */

function drawWorld() {

    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    const map = getCurrentMap();

    for (let y = 0; y < ROWS; y++) {

        for (let x = 0; x < COLS; x++) {

            if (currentZone === "forest") {
                drawForestTile(x, y, map[y][x]);

            } else if (currentZone === "cave") {
                drawCaveTile(x, y, map[y][x]);

            } else {
                drawLunarethTile(x, y, map[y][x]);
            }
        }
    }

    /* BOSQUE */

    if (currentZone === "forest") {

        crystalsList.forEach(c => {
            if (!c.collected) {
                drawCrystal(c.x, c.y);
            }
        });

        drawChest(
            chest.x,
            chest.y,
            chest.opened
        );

        drawLunarethGate();

        drawCharacter(
            npc.x,
            npc.y,
            "#e4c6ff",
            true
        );

        ctx.fillStyle = "#ffffff";
        ctx.font = "12px Nunito";
        ctx.textAlign = "center";

        ctx.fillText(
            "✦",
            npc.x + 16,
            npc.y - 5
        );

        drawSecretEntrance();

        shadows.forEach(s => {
            if (s.active) {
                drawShadow(s);
            }
        });

        cats.forEach(c => {
            drawCharacter(
                c.x,
                c.y,
                c.color,
                true
            );
        });
    }

    /* CUEVA */

    if (currentZone === "cave") {

        ctx.fillStyle = "#15101d";
        ctx.fillRect(
            caveExit.x + 4,
            caveExit.y,
            24,
            32
        );

        ctx.fillStyle = "#a879ff";
        ctx.fillRect(
            caveExit.x + 10,
            caveExit.y + 8,
            12,
            17
        );

        drawIronSword();

        skeletons.forEach(s => {
            if (s.active) {
                drawSkeleton(s);
            }
        });
    }

    /* LUNARETH */

    if (currentZone === "lunareth") {

        /* Edificios */

        drawRuinedBuilding(
            8 * TILE,
            4 * TILE,
            4 * TILE,
            5 * TILE
        );

        drawRuinedBuilding(
            17 * TILE,
            11 * TILE,
            4 * TILE,
            5 * TILE
        );

        drawRuinedBuilding(
            5 * TILE,
            11 * TILE,
            3 * TILE,
            3 * TILE
        );

        /* Columnas */

        drawAncientColumn(
            13 * TILE,
            5 * TILE
        );

        drawAncientColumn(
            23 * TILE,
            13 * TILE
        );

        /* Estatuas */

        drawAncientStatue(
            14 * TILE,
            12 * TILE
        );

        drawAncientStatue(
            22 * TILE,
            3 * TILE
        );

        /* Torre */

        drawLunarethTower();

        /* Regreso al bosque */

        ctx.fillStyle = "#a879ff";

        ctx.fillRect(
            lunarethReturn.x + 8,
            lunarethReturn.y + 5,
            16,
            24
        );

        /* Centinelas */

        sentinels.forEach(s => {
            if (s.active) {
                drawSentinel(s);
            }
        });
    }

    /* XYN */

    drawCharacter(
        player.x,
        player.y,
        "#a879ff",
        false
    );

    drawEquippedSword();

    /* NOMBRE DE LA ZONA */

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 14px Nunito";
    ctx.textAlign = "center";

    const zoneNames = {
        forest: "✦ BOSQUE DE ELYNDRA ✦",
        cave: "✦ LA CUEVA OLVIDADA ✦",
        lunareth: "✦ RUINAS DE LUNARETH ✦"
    };

    ctx.fillText(
        zoneNames[currentZone],
        480,
        625
    );

    /* INVULNERABILIDAD */

    if (
        player.invulnerable > 0 &&
        Math.floor(performance.now() / 100) % 2 === 0
    ) {
        ctx.fillStyle = "#ff9bdb55";
        ctx.fillRect(0, 0, 960, 640);
    }
}


/* ==========================================
   38. COLISIONES
========================================== */

function isBlocked(x, y) {

    const map = getCurrentMap();

    const points = [
        [x + 10, y + 28],
        [x + 24, y + 28],
        [x + 10, y + 36],
        [x + 24, y + 36]
    ];

    for (const point of points) {

        const tx = Math.floor(point[0] / TILE);
        const ty = Math.floor(point[1] / TILE);

        if (
            tx < 0 ||
            ty < 0 ||
            tx >= COLS ||
            ty >= ROWS
        ) {
            return true;
        }

        const tile = map[ty][tx];

        if (currentZone === "forest") {

            if (tile === 1 || tile === 2) {
                return true;
            }

        } else if (currentZone === "cave") {

            if (tile === 1) {
                return true;
            }

        } else {

            if (tile === 1 || tile === 2) {
                return true;
            }
        }
    }

    return false;
}


/* ==========================================
   39. MOVIMIENTO
========================================== */

function movePlayer(dt) {

    let dx = 0;
    let dy = 0;

    if (keys.ArrowUp || keys.w || touch.up) dy = -1;
    if (keys.ArrowDown || keys.s || touch.down) dy = 1;
    if (keys.ArrowLeft || keys.a || touch.left) dx = -1;
    if (keys.ArrowRight || keys.d || touch.right) dx = 1;

    if (dx && dy) {
        dx *= 0.707;
        dy *= 0.707;
    }

    player.moving = Boolean(dx || dy);

    if (player.moving) {

        player.direction =
            Math.abs(dx) > Math.abs(dy)
                ? (dx > 0 ? "right" : "left")
                : (dy > 0 ? "down" : "up");

        const nx =
            player.x + dx * player.speed * dt;

        const ny =
            player.y + dy * player.speed * dt;

        if (!isBlocked(nx, player.y)) {
            player.x = nx;
        }

        if (!isBlocked(player.x, ny)) {
            player.y = ny;
        }

        player.frame += dt * 10;
    }

    if (currentZone === "forest") {

        cats.forEach((cat, i) => {

            const tx =
                player.x - (i === 0 ? 35 : 60);

            const ty =
                player.y + (i === 0 ? 35 : 45);

            cat.x +=
                (tx - cat.x) * Math.min(1, dt * 3);

            cat.y +=
                (ty - cat.y) * Math.min(1, dt * 3);
        });
    }
}


/* ==========================================
   40. UTILIDADES
========================================== */

function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

function showMessage(text) {

    messageBox.textContent = text;
    messageBox.style.display = "block";

    messageCountdown = 3;

    clearTimeout(messageTimer);
    messageTimer = null;
}

function updateHUD() {

    crystalCount.textContent =
        crystals + " / 3";

    lifeCount.textContent =
        "❤️".repeat(Math.max(0, player.lives)) +
        "🖤".repeat(Math.max(0, 3 - player.lives));

    const names = {
        forest: "🌲 BOSQUE DE ELYNDRA",
        cave: "🕯️ CUEVA OLVIDADA",
        lunareth: "🏰 RUINAS DE LUNARETH"
    };

    zoneIndicator.textContent = names[currentZone];

    gameFrame.classList.toggle(
        "caveMode",
        currentZone === "cave"
    );

    gameFrame.classList.toggle(
        "lunarethMode",
        currentZone === "lunareth"
    );
}


/* ==========================================
   41. RECOGER FRAGMENTOS
========================================== */

function checkCrystals() {

    if (currentZone !== "forest") {
        return;
    }

    crystalsList.forEach(c => {

        if (
            !c.collected &&
            distance(
                { x: player.x + 16, y: player.y + 20 },
                { x: c.x + 16, y: c.y + 14 }
            ) < 29
        ) {
            c.collected = true;
            crystals++;

            updateHUD();

            showMessage(
                "✨ ¡Has encontrado un fragmento de luz!"
            );
        }
    });
}


/* ==========================================
   42. SISTEMA DE VIDAS
========================================== */

function damagePlayer() {

    if (
        !running ||
        paused ||
        player.invulnerable > 0
    ) {
        return;
    }

    player.lives--;
    player.invulnerable = 1.5;

    updateHUD();

    const messages = {
        forest: "🌑 ¡Una sombra te ha alcanzado!",
        cave: "💀 ¡Un esqueleto te ha atacado!",
        lunareth: "🛡️ ¡Un centinela te ha atacado!"
    };

    showMessage(messages[currentZone]);

    if (
        player.lives <= 0 &&
        !defeatPending
    ) {
        defeatPending = true;
        running = false;

        showMessage(
            "💜 Los guardianes te llevan a un lugar seguro..."
        );

        defeatCountdown = 0.9;
    }
}


/* ==========================================
   43. SOMBRAS DEL BOSQUE
========================================== */

function updateShadows(dt) {

    if (!running || currentZone !== "forest") {
        return;
    }

    guardianCooldown = Math.max(
        0,
        guardianCooldown - dt
    );

    for (const s of shadows) {

        if (!running) break;

        s.hitFlash = Math.max(
            0,
            s.hitFlash - dt
        );

        if (!s.active) {

            s.respawn -= dt;

            if (s.respawn <= 0) {

                s.active = true;
                s.hp = SHADOW_HP;
                s.hitFlash = 0;

                const spots = [
                    [3, 16],
                    [26, 3],
                    [27, 12],
                    [8, 14],
                    [18, 4],
                    [24, 16]
                ];

                const p = spots[
                    Math.floor(Math.random() * spots.length)
                ];

                s.x = p[0] * TILE;
                s.y = p[1] * TILE;
            }

            continue;
        }

        const dx = player.x - s.x;
        const dy = player.y - s.y;
        const d = Math.hypot(dx, dy) || 1;

        if (d > 26) {

            const step = 48 * dt;

            const nx = s.x + dx / d * step;
            const ny = s.y + dy / d * step;

            if (!isBlocked(nx, s.y)) s.x = nx;
            if (!isBlocked(s.x, ny)) s.y = ny;
        }

        const touching = distance(
            { x: s.x + 16, y: s.y + 20 },
            { x: player.x + 16, y: player.y + 20 }
        ) < 27;

        if (!touching) continue;

        if (guardianCooldown <= 0) {

            s.active = false;
            s.respawn = 7;

            guardianCooldown = 2.2;

            showMessage(
                "🐈 ¡Tus guardianes han detenido una sombra!"
            );

        } else if (player.invulnerable <= 0) {

            damagePlayer();
        }
    }
}


/* ==========================================
   44. ESQUELETOS DE LA CUEVA
========================================== */

function updateSkeletons(dt) {

    if (!running || currentZone !== "cave") {
        return;
    }

    for (const s of skeletons) {

        if (!running) break;
        if (!s.active) continue;

        s.hitFlash = Math.max(0, s.hitFlash - dt);
        s.shieldTimer = Math.max(0, s.shieldTimer - dt);
        s.shieldCooldown = Math.max(0, s.shieldCooldown - dt);
        s.attackCooldown = Math.max(0, s.attackCooldown - dt);
        s.attackFlash = Math.max(0, s.attackFlash - dt);

        const dx = player.x - s.x;
        const dy = player.y - s.y;
        const d = Math.hypot(dx, dy) || 1;

        s.facing =
            Math.abs(dx) > Math.abs(dy)
                ? (dx > 0 ? "right" : "left")
                : (dy > 0 ? "down" : "up");

        if (
            d < 75 &&
            s.shieldCooldown <= 0 &&
            s.shieldTimer <= 0 &&
            s.attackWindup <= 0
        ) {
            s.shieldTimer = 0.75;
            s.shieldCooldown = 2.5;
        }

        if (
            d < 180 &&
            d > 45 &&
            s.shieldTimer <= 0 &&
            s.attackWindup <= 0
        ) {

            const step = 35 * dt;

            const nx = s.x + dx / d * step;
            const ny = s.y + dy / d * step;

            if (!isBlocked(nx, s.y)) s.x = nx;
            if (!isBlocked(s.x, ny)) s.y = ny;
        }

        if (
            d < 48 &&
            s.attackCooldown <= 0 &&
            s.attackWindup <= 0 &&
            s.shieldTimer <= 0
        ) {
            s.attackWindup = 0.4;
            s.attackCooldown = 2;
        }

        if (s.attackWindup > 0) {

            s.attackWindup -= dt;

            if (s.attackWindup <= 0) {

                s.attackWindup = 0;
                s.attackFlash = 0.2;

                const attackDistance = distance(
                    { x: s.x + 16, y: s.y + 20 },
                    { x: player.x + 16, y: player.y + 20 }
                );

                if (attackDistance < 50) {
                    damagePlayer();
                }
            }
        }
    }
}


/* ==========================================
   45. CENTINELAS DE LUNARETH
========================================== */

function updateSentinels(dt) {

    if (!running || currentZone !== "lunareth") {
        return;
    }

    for (const s of sentinels) {

        if (!running) break;
        if (!s.active) continue;

        s.hitFlash = Math.max(0, s.hitFlash - dt);
        s.attackCooldown = Math.max(0, s.attackCooldown - dt);
        s.attackFlash = Math.max(0, s.attackFlash - dt);

        const dx = player.x - s.x;
        const dy = player.y - s.y;
        const d = Math.hypot(dx, dy) || 1;

        s.facing =
            Math.abs(dx) > Math.abs(dy)
                ? (dx > 0 ? "right" : "left")
                : (dy > 0 ? "down" : "up");

        /* Perseguir */

        if (
            d < s.detection &&
            d > 43 &&
            s.attackWindup <= 0
        ) {

            const step = s.speed * dt;

            const nx = s.x + dx / d * step;
            const ny = s.y + dy / d * step;

            if (!isBlocked(nx, s.y)) s.x = nx;
            if (!isBlocked(s.x, ny)) s.y = ny;
        }

        /* Preparar ataque */

        if (
            d < 48 &&
            s.attackCooldown <= 0 &&
            s.attackWindup <= 0
        ) {

            s.attackWindup = 0.45;
            s.attackCooldown = 2;
        }

        /* Ejecutar ataque */

        if (s.attackWindup > 0) {

            s.attackWindup -= dt;

            if (s.attackWindup <= 0) {

                s.attackWindup = 0;
                s.attackFlash = 0.2;

                const attackDistance = distance(
                    { x: s.x + 16, y: s.y + 20 },
                    { x: player.x + 16, y: player.y + 20 }
                );

                if (attackDistance < 50) {
                    damagePlayer();
                }
            }
        }
    }
}


/* ==========================================
   46. CAMBIOS DE ZONA
========================================== */

function enterCave() {

    currentZone = "cave";

    player.x = 4 * TILE;
    player.y = 3 * TILE;
    player.direction = "right";

    clearControls();

    updateHUD();
    drawWorld();

    showMessage(
        "🕯️ Has entrado en La Cueva Olvidada..."
    );
}

function leaveCave() {

    currentZone = "forest";

    player.x = secretEntrance.x;
    player.y = secretEntrance.y + 2 * TILE;
    player.direction = "down";

    clearControls();

    updateHUD();
    drawWorld();

    showMessage(
        "🌲 Has regresado al Bosque de Elyndra."
    );
}

function openLunarethTransition() {

    if (!inventory.lunarethKey) {

        showMessage(
            "🔒 Necesitas la Llave de Lunareth."
        );

        return;
    }

    lunarethGate.opened = true;

    running = false;
    stopLoop();

    lunarethScreen.classList.remove("hidden");
}

function enterLunareth() {

    lunarethScreen.classList.add("hidden");

    currentZone = "lunareth";

    player.x = 4 * TILE;
    player.y = 15 * TILE;
    player.direction = "right";

    clearControls();

    updateHUD();
    drawWorld();

    beginLoop();

    showMessage(
        "🏰 Has llegado a Las Ruinas de Lunareth."
    );
}

function leaveLunareth() {

    currentZone = "forest";

    player.x = 26 * TILE;
    player.y = 15 * TILE;
    player.direction = "left";

    clearControls();

    updateHUD();
    drawWorld();

    showMessage(
        "🌲 Has regresado al Bosque de Elyndra."
    );
}


/* ==========================================
   47. INVENTARIO VISUAL
========================================== */

function updateInventory() {

    ironSwordStatus.textContent =
        inventory.ironSword
            ? "Conseguida y equipada"
            : "No encontrada";

    const slots = inventoryGrid.querySelectorAll(
        ".inventorySlot"
    );

    slots.forEach((slot, index) => {

        const itemId = inventory.slots[index];
        const item = itemId ? itemDatabase[itemId] : null;

        slot.textContent = item ? item.icon : "";

        slot.classList.toggle(
            "hasItem",
            Boolean(item)
        );

        const selected = index === selectedSlot;

        slot.classList.toggle(
            "selected",
            selected
        );

        slot.setAttribute(
            "aria-pressed",
            String(selected)
        );

        slot.setAttribute(
            "aria-label",
            item
                ? `Casilla ${index + 1}: ${item.name}`
                : `Casilla ${index + 1}: vacía`
        );
    });

    updateSelectedItem();
}

function selectInventorySlot(index) {

    if (
        index < 0 ||
        index >= INVENTORY_SIZE
    ) {
        return;
    }

    selectedSlot = index;
    updateInventory();
}

function updateSelectedItem() {

    const itemId = selectedSlot >= 0
        ? inventory.slots[selectedSlot]
        : null;

    const item = itemId ? itemDatabase[itemId] : null;

    if (!item) {

        selectedItemIcon.textContent = "✨";

        selectedItemName.textContent =
            "Ningún objeto seleccionado";

        selectedItemType.textContent =
            "Tipo: Ninguno";

        selectedItemDescription.textContent =
            "Selecciona un objeto para conocer su historia y propiedades.";

        selectedItemStats.textContent =
            "Sin propiedades.";

        return;
    }

    selectedItemIcon.textContent = item.icon;
    selectedItemName.textContent = item.name;

    selectedItemType.textContent =
        "Tipo: " + item.type;

    selectedItemDescription.textContent =
        item.description;

    selectedItemStats.textContent =
        item.stats;
}

function openInventory() {

    if (!running || paused || inventoryOpen) {
        return;
    }

    inventoryOpen = true;

    clearControls();
    updateInventory();

    inventoryScreen.classList.remove("hidden");
}

function closeInventory() {

    inventoryOpen = false;

    inventoryScreen.classList.add("hidden");

    clearControls();
}

function toggleInventory() {

    if (paused) return;

    if (inventoryOpen) {
        closeInventory();
    } else {
        openInventory();
    }
}


/* ==========================================
   48. COMBATE
========================================== */

function attack() {

    if (!running || paused || inventoryOpen) return;
    if (!inventory.ironSword) return;
    if (attackCooldown > 0) return;

    attackCooldown = ATTACK_COOLDOWN;
    attackAnimation = ATTACK_DURATION;

    const direction = getDirectionVector(
        player.direction
    );

    const px = player.x + 16;
    const py = player.y + 20;

    let hit = false;
    let blocked = false;

    let enemies = [];

    if (currentZone === "forest") {
        enemies = shadows;
    } else if (currentZone === "cave") {
        enemies = skeletons;
    } else {
        enemies = sentinels;
    }

    enemies.forEach(enemy => {

        if (!enemy.active) return;

        const ex = enemy.x + 16;
        const ey = enemy.y + 20;

        const vx = ex - px;
        const vy = ey - py;

        const d = Math.hypot(vx, vy);

        const forward =
            vx * direction.x +
            vy * direction.y;

        if (
            d >= ATTACK_RANGE ||
            forward <= 0 ||
            forward / Math.max(d, 1) <= 0.45
        ) {
            return;
        }

        if (
            currentZone === "cave" &&
            enemy.shieldTimer > 0
        ) {
            blocked = true;
            enemy.hitFlash = 0.12;
            return;
        }

        enemy.hp--;
        enemy.hitFlash = 0.25;

        hit = true;

        if (enemy.hp <= 0) {

            enemy.active = false;

            if (currentZone === "forest") {
                enemy.respawn = 7;
            }
        }
    });

    if (blocked && !hit) {

        showMessage(
            "🛡️ ¡El esqueleto bloqueó tu ataque!"
        );

    } else if (hit) {

        showMessage(
            "⚔️ ¡Ataque acertado!"
        );
    }
}


/* ==========================================
   49. ACCION UNIVERSAL
========================================== */

function performAction() {

    if (!running || paused || inventoryOpen) {
        return;
    }

    if (currentZone === "forest") {

        if (distance(player, secretEntrance) < 65) {

            if (!secretEntrance.discovered) {

                secretEntrance.discovered = true;

                showMessage(
                    "🌿 ¡Has descubierto una entrada detrás de las lianas! Interactúa otra vez para entrar."
                );

            } else {
                enterCave();
            }

            return;
        }

        if (distance(player, npc) < 65) {

            showMessage(
                crystals < 3
                    ? "🌙 Guardián: Aventurera, el reino necesita tres fragmentos de luz. Encuéntralos y devolveremos las estrellas al cielo."
                    : "🌙 Guardián: ¡Lo has conseguido! El último tesoro te espera al este del bosque."
            );

            return;
        }

        if (distance(player, chest) < 65) {

            if (crystals < 3) {

                showMessage(
                    "🔒 El cofre está sellado. Necesitas encontrar los tres fragmentos de luz."
                );

            } else if (!chest.opened) {

                if (addItem("lunarethKey")) {

                    chest.opened = true;

                    showMessage(
                        "🗝️ ¡Has encontrado la Llave de Lunareth! Busca el portón al este."
                    );
                }

            } else {

                showMessage(
                    "🎁 El cofre ya está abierto."
                );
            }

            return;
        }

        if (distance(player, lunarethGate) < 65) {

            openLunarethTransition();
            return;
        }
    }

    if (currentZone === "cave") {

        if (distance(player, caveExit) < 65) {

            leaveCave();
            return;
        }

        if (
            !ironSword.collected &&
            distance(player, ironSword) < 65
        ) {

            if (addItem("ironSword")) {

                showMessage(
                    "⚔️ ¡Has conseguido la Espada de Hierro!"
                );
            }

            return;
        }
    }

    if (currentZone === "lunareth") {

        if (distance(player, lunarethReturn) < 65) {

            leaveLunareth();
            return;
        }

        if (distance(player, lunarethTower) < 75) {

            finishAdventure();
            return;
        }
    }

    if (inventory.ironSword) {
        attack();
    } else {
        showMessage(
            "Explora Elyndra. Quizás encuentres algo especial..."
        );
    }
}

function interact() {
    performAction();
}


/* ==========================================
   50. FINAL DE LA AVENTURA
========================================== */

function finishAdventure() {

    gameWon = true;
    running = false;

    stopLoop();

    endingCountdown = 0.4;

    endingScreen.classList.remove("hidden");
}


/* ==========================================
   51. SISTEMA DE PAUSA
========================================== */

function pauseGame() {

    if (
        !running ||
        paused ||
        inventoryOpen ||
        gameWon
    ) {
        return;
    }

    paused = true;

    clearControls();

    pauseScreen.classList.remove("hidden");

    if (pauseButton) {
        pauseButton.textContent = "▶";
    }
}

function resumeGame() {

    if (!paused) {
        return;
    }

    paused = false;

    clearControls();

    pauseScreen.classList.add("hidden");

    if (pauseButton) {
        pauseButton.textContent = "⏸";
    }

    lastTime = performance.now();
}

function togglePause() {

    if (paused) {
        resumeGame();
    } else {
        pauseGame();
    }
}

function restartFromPause() {

    paused = false;

    pauseScreen.classList.add("hidden");

    restartGame();
}


/* ==========================================
   52. BUCLE PRINCIPAL
========================================== */

function loop(now) {

    animationId = null;

    if (!running) return;

    const dt = Math.min(
        Math.max(0, (now - lastTime) / 1000),
        0.04
    );

    lastTime = now;

    if (!paused && !inventoryOpen) {

        movePlayer(dt);
        checkCrystals();

        player.invulnerable = Math.max(
            0,
            player.invulnerable - dt
        );

        if (currentZone === "forest") {
            updateShadows(dt);
        } else if (currentZone === "cave") {
            updateSkeletons(dt);
        } else {
            updateSentinels(dt);
        }

        attackCooldown = Math.max(
            0,
            attackCooldown - dt
        );

        attackAnimation = Math.max(
            0,
            attackAnimation - dt
        );

        if (messageCountdown > 0) {

            messageCountdown -= dt;

            if (messageCountdown <= 0) {
                messageBox.style.display = "none";
            }
        }
    }

    drawWorld();

    if (running) {
        animationId = requestAnimationFrame(loop);
    }
}

function stopLoop() {

    if (animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }
}

function beginLoop() {

    stopLoop();

    running = true;
    lastTime = performance.now();

    animationId = requestAnimationFrame(loop);
}


/* ==========================================
   53. COMENZAR AVENTURA
========================================== */

function startGame() {

    if (running || gameWon) {
        return;
    }

    startScreen.classList.add("hidden");

    defeatPending = false;
    paused = false;

    beginLoop();

    showMessage(
        "🌸 Encuentra los tres fragmentos de luz. Tus guardianes te acompañan."
    );
}


/* ==========================================
   54. CARTA FINAL
========================================== */

function showLetter() {
    letter.style.display = "block";
}


/* ==========================================
   55. REINICIO COMPLETO
========================================== */

function resetWorld() {

    running = false;
    paused = false;

    stopLoop();

    clearTimeout(messageTimer);
    clearTimeout(defeatTimer);
    clearTimeout(endingTimer);

    messageTimer = null;
    defeatTimer = null;
    endingTimer = null;

    defeatCountdown = -1;
    endingCountdown = -1;
    messageCountdown = 0;

    currentZone = "forest";

    player.x = 3 * TILE;
    player.y = 3 * TILE;

    player.speed = 145;
    player.direction = "down";
    player.moving = false;
    player.frame = 0;

    player.lives = 3;
    player.invulnerable = 0;

    crystals = 0;
    gameWon = false;

    chest.opened = false;
    lunarethGate.opened = false;

    guardianCooldown = 0;
    defeatPending = false;

    secretEntrance.discovered = false;

    attackCooldown = 0;
    attackAnimation = 0;

    inventoryOpen = false;

    clearInventory();

    randomizeCrystals();

    spawnShadows();
    spawnSkeletons();
    spawnSentinels();

    cats[0].x = player.x - 40;
    cats[0].y = player.y + 25;

    cats[1].x = player.x - 65;
    cats[1].y = player.y + 45;

    endingScreen.classList.add("hidden");
    inventoryScreen.classList.add("hidden");
    lunarethScreen.classList.add("hidden");
    pauseScreen.classList.add("hidden");

    letter.style.display = "none";
    messageBox.style.display = "none";

    if (pauseButton) {
        pauseButton.textContent = "⏸";
    }

    clearControls();

    updateHUD();
    updateInventory();
    drawWorld();
}

function resetAfterDefeat() {

    resetWorld();

    beginLoop();

    showMessage(
        "💜 Has recuperado tus fuerzas. ¡Comienza una nueva aventura!"
    );
}

function restartGame() {

    resetWorld();

    startScreen.classList.add("hidden");

    beginLoop();
}


/* ==========================================
   56. CONTROLES DE TECLADO
========================================== */

window.addEventListener("keydown", e => {

    const k = e.key.length === 1
        ? e.key.toLowerCase()
        : e.key;

    if (
        [
            "ArrowUp",
            "ArrowDown",
            "ArrowLeft",
            "ArrowRight",
            " "
        ].includes(e.key)
    ) {
        e.preventDefault();
    }

    /* Pausa */

    if (k === "p" && !e.repeat) {
        togglePause();
        return;
    }

    if (paused) {
        return;
    }

    /* Inventario */

    if (k === "i" && !e.repeat) {
        toggleInventory();
        return;
    }

    if (inventoryOpen) {

        if (k === "Escape") {
            closeInventory();
        }

        return;
    }

    keys[k] = true;

    if (
        (k === "e" || k === " ") &&
        !e.repeat
    ) {
        performAction();
    }
});

window.addEventListener("keyup", e => {

    const k = e.key.length === 1
        ? e.key.toLowerCase()
        : e.key;

    keys[k] = false;
});


/* ==========================================
   57. CLIC IZQUIERDO UNIVERSAL
========================================== */

canvas.addEventListener("click", e => {

    if (e.button !== 0) {
        return;
    }

    performAction();
});


/* ==========================================
   58. CONTROLES TACTILES
========================================== */

function bindHold(el, down, up) {

    const activePointers = new Set();

    el.addEventListener("pointerdown", e => {

        e.preventDefault();

        activePointers.add(e.pointerId);

        down();

        try {
            el.setPointerCapture(e.pointerId);
        } catch (error) {
            // Continuar sin captura.
        }
    });

    const release = e => {

        e.preventDefault();

        activePointers.delete(e.pointerId);

        if (activePointers.size === 0) {
            up();
        }
    };

    [
        "pointerup",
        "pointercancel",
        "lostpointercapture"
    ].forEach(eventName => {

        el.addEventListener(
            eventName,
            release
        );
    });
}

document.querySelectorAll("[data-dir]").forEach(btn => {

    const dir = btn.dataset.dir;

    bindHold(
        btn,
        () => {
            touch[dir] = true;
        },
        () => {
            touch[dir] = false;
        }
    );
});


/* ==========================================
   59. BOTONES PRINCIPALES
========================================== */

actionButton.addEventListener(
    "click",
    performAction
);

inventoryButton.addEventListener(
    "click",
    toggleInventory
);

closeInventoryButton.addEventListener(
    "click",
    closeInventory
);

startButton.addEventListener(
    "click",
    startGame
);

letterButton.addEventListener(
    "click",
    showLetter
);

restartButton.addEventListener(
    "click",
    restartGame
);

enterLunarethButton.addEventListener(
    "click",
    enterLunareth
);


/* ==========================================
   60. BOTONES DE PAUSA
========================================== */

pauseButton.addEventListener(
    "click",
    togglePause
);

mobilePauseButton.addEventListener(
    "click",
    togglePause
);

resumeButton.addEventListener(
    "click",
    resumeGame
);

pauseRestartButton.addEventListener(
    "click",
    restartFromPause
);


/* ==========================================
   61. CASILLAS DEL INVENTARIO
========================================== */

inventoryGrid.querySelectorAll(".inventorySlot").forEach(slot => {

    slot.addEventListener("click", () => {

        const index = Number(slot.dataset.slot);

        selectInventorySlot(index);
    });
});


/* ==========================================
   62. LIMPIAR CONTROLES
========================================== */

document.addEventListener("visibilitychange", () => {

    if (document.hidden) {
        clearControls();
    }
});

window.addEventListener(
    "blur",
    clearControls
);


/* ==========================================
   63. INICIALIZACION
========================================== */

randomizeCrystals();

spawnShadows();
spawnSkeletons();
spawnSentinels();

updateHUD();
updateInventory();
drawWorld();


/* ==========================================
   FIN DE GAME.JS
   XYN 2.0 - ELYNDRA
========================================== */