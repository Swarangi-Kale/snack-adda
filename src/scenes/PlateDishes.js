// What each dish puts on a plate, and how it is drawn there.
// A plate is generic: the first item placed on it decides which dish it holds
// (see Plate.dish), and every other item must belong to the same dish.

// Mains are the cooked items; sides are the extras added at the plate.
export const DISHES = {
    "PAV BHAJI": { mains: ["PAV", "PREPARED BHAJI"], sides: ["LEMON", "CHOPPED ONION"] },
    "ALOO PARATHA": { mains: ["PARATHA"], sides: ["CURD", "PICKLE"] },
    "BOMBAY SANDWICH": { mains: ["BOMBAY SANDWICH"], sides: [] },
    "KANDA BHAJIYA": { mains: ["KANDA BHAJIYA"], sides: ["GREEN CHUTNEY"] }
};

// Click area of each item on a plate, relative to the plate centre (before scaling)
export const ITEM_ZONE = {
    "PAV": { dx: 46, dy: 1, w: 56, h: 76 },
    "PREPARED BHAJI": { dx: -40, dy: 0, w: 92, h: 66 },
    "LEMON": { dx: -8, dy: 44, w: 38, h: 24 },
    "CHOPPED ONION": { dx: -41, dy: -40, w: 34, h: 24 },
    "PARATHA": { dx: -20, dy: -5, w: 130, h: 80 },
    "CURD": { dx: 62, dy: -30, w: 46, h: 46 },
    "PICKLE": { dx: 62, dy: 30, w: 46, h: 32 },
    "BOMBAY SANDWICH": { dx: 0, dy: 0, w: 140, h: 80 },
    "KANDA BHAJIYA": { dx: -24, dy: -4, w: 100, h: 70 },
    "GREEN CHUTNEY": { dx: 62, dy: 26, w: 44, h: 44 }
};

// Lookups built from DISHES: which dish an item belongs to, and which items are sides
export const ITEM_DISH = {};
export const SIDE_DISH = {};
for (const [dish, d] of Object.entries(DISHES)) {
    d.mains.forEach(name => { ITEM_DISH[name] = dish; });
    d.sides.forEach(name => { ITEM_DISH[name] = dish; SIDE_DISH[name] = dish; });
}

function drawPavBhajiPlate(g, items, x, y) {
    if (items.includes("PREPARED BHAJI")) {
        g.fillStyle(0xc4471f);
        g.fillEllipse(x - 40, y, 90, 66);
        g.fillStyle(0xe8692c);
        g.fillEllipse(x - 40, y - 4, 66, 44);
    }
    if (items.includes("PAV")) {
        for (const dy of [-36, 4]) {
            g.fillStyle(0xb8742f);
            g.fillRoundedRect(x + 20, y + dy, 52, 34, 11);
            g.fillStyle(0xf2c87e);
            g.fillRoundedRect(x + 24, y + dy + 1, 44, 26, 9);
        }
    }
    if (items.includes("LEMON")) {
        g.fillStyle(0xf4d03f);
        g.fillEllipse(x - 8, y + 44, 34, 22);
    }
    if (items.includes("CHOPPED ONION")) {
        g.fillStyle(0xb0598f);
        for (const [dx, dy] of [[-52, -44], [-40, -48], [-30, -40], [-44, -36]]) {
            g.fillRoundedRect(x + dx, y + dy, 10, 10, 3);
        }
    }
}

function drawParathaPlate(g, items, x, y) {
    if (items.includes("PARATHA")) {
        g.fillStyle(0xd99a45);
        g.fillEllipse(x - 20, y - 5, 130, 80);
        g.fillStyle(0xa8662c);
        for (const [dx, dy] of [[-50, -10], [-30, 14], [-12, -22], [8, 6], [22, -12]]) {
            g.fillEllipse(x + dx, y + dy, 14, 7);
        }
        g.fillStyle(0xffe27a, 0.5);
        g.fillEllipse(x - 28, y - 10, 70, 34);
    }
    if (items.includes("CURD")) {
        g.fillStyle(0x9a6a45);
        g.fillCircle(x + 62, y - 30, 23);
        g.fillStyle(0xfffaf0);
        g.fillCircle(x + 62, y - 30, 18);
    }
    if (items.includes("PICKLE")) {
        g.fillStyle(0xa2321c);
        g.fillEllipse(x + 62, y + 30, 38, 24);
        g.fillStyle(0x5c9e3f);
        g.fillCircle(x + 54, y + 28, 4);
        g.fillCircle(x + 70, y + 33, 4);
    }
}

function drawSandwichPlate(g, items, x, y) {
    if (!items.includes("BOMBAY SANDWICH")) return;
    // Cut into two triangles
    g.fillStyle(0xe3b565);
    g.fillTriangle(x - 66, y - 38, x + 50, y - 38, x - 66, y + 28);
    g.fillTriangle(x + 66, y - 28, x + 66, y + 38, x - 50, y + 38);
    g.lineStyle(5, 0x6bb04a);
    g.lineBetween(x + 40, y - 34, x - 62, y + 20);
    g.lineBetween(x + 62, y + 28, x - 40, y + 34);
    g.lineStyle(3, 0xa66a2d);
    g.strokeTriangle(x - 66, y - 38, x + 50, y - 38, x - 66, y + 28);
    g.strokeTriangle(x + 66, y - 28, x + 66, y + 38, x - 50, y + 38);
}

function drawBhajiyaPlate(g, items, x, y) {
    if (items.includes("KANDA BHAJIYA")) {
        const balls = [[-64, -10], [-46, -26], [-44, 8], [-26, -12], [-22, 16], [-4, -26], [0, 2], [18, -12]];
        for (const [dx, dy] of balls) {
            g.fillStyle(0xa85a1c);
            g.fillCircle(x + dx, y + dy, 11);
            g.fillStyle(0xd98a2e);
            g.fillCircle(x + dx - 2, y + dy - 3, 8);
        }
    }
    if (items.includes("GREEN CHUTNEY")) {
        g.fillStyle(0x9a6a45);
        g.fillCircle(x + 62, y + 26, 22);
        g.fillStyle(0x6bb04a);
        g.fillCircle(x + 62, y + 26, 16);
    }
}

// Item names are unique across dishes, so drawing every dish's items just works:
// only the items actually on the plate (always one dish's) get drawn.
export function drawPlateFood(g, items, x, y) {
    drawPavBhajiPlate(g, items, x, y);
    drawParathaPlate(g, items, x, y);
    drawSandwichPlate(g, items, x, y);
    drawBhajiyaPlate(g, items, x, y);
}