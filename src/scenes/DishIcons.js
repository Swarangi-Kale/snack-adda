// Small dish pictures for order tickets and the recipe card.
// Each is drawn around (0, 0) inside roughly 60 x 44 units. Scale the Graphics
// object to resize it. Like everything else, this is "drawing only": swap these
// for sprites later without touching any game logic.

export function drawDishIcon(g, dish) {
    if (dish === "PAV BHAJI") {
        g.fillStyle(0xc4471f);
        g.fillEllipse(-9, 2, 38, 30);
        g.fillStyle(0xe8692c);
        g.fillEllipse(-9, -1, 28, 19);
        for (const dy of [-17, 1]) {
            g.fillStyle(0xb8742f);
            g.fillRoundedRect(8, dy, 24, 17, 6);
            g.fillStyle(0xf2c87e);
            g.fillRoundedRect(10, dy + 1, 20, 12, 5);
        }
    } else if (dish === "ALOO PARATHA") {
        g.fillStyle(0xd99a45);
        g.fillEllipse(0, 0, 58, 40);
        g.fillStyle(0xa8662c);
        for (const [dx, dy] of [[-16, -5], [-6, 9], [4, -10], [14, 4], [18, -8]]) {
            g.fillEllipse(dx, dy, 8, 4);
        }
        g.fillStyle(0xffe27a, 0.55);
        g.fillEllipse(-5, -3, 30, 15);
    } else if (dish === "BOMBAY SANDWICH") {
        g.fillStyle(0xe3b565);
        g.fillTriangle(-28, -16, 21, -16, -28, 12);
        g.fillTriangle(28, -12, 28, 16, -21, 16);
        g.lineStyle(3, 0x6bb04a);
        g.lineBetween(17, -14, -26, 8);
        g.lineBetween(26, 12, -17, 14);
        g.lineStyle(2, 0xa66a2d);
        g.strokeTriangle(-28, -16, 21, -16, -28, 12);
        g.strokeTriangle(28, -12, 28, 16, -21, 16);
    } else if (dish === "KANDA BHAJIYA") {
        for (const [dx, dy] of [[-18, -4], [-4, -13], [10, -5], [-8, 9], [8, 10], [22, 6]]) {
            g.fillStyle(0xa85a1c);
            g.fillCircle(dx, dy, 10);
            g.fillStyle(0xd98a2e);
            g.fillCircle(dx - 2, dy - 3, 7);
        }
    } else if (dish === "CHAI") {
        g.fillStyle(0xe8dcc4);
        g.fillTriangle(-13, -12, 13, -12, 10, 18);
        g.fillTriangle(-13, -12, 10, 18, -10, 18);
        g.fillStyle(0xb8742f);
        g.fillTriangle(-12, -3, 12, -3, 9.5, 17);
        g.fillTriangle(-12, -3, 9.5, 17, -9.5, 17);
        g.fillStyle(0xf3e3bd);
        g.fillRect(-12, -5, 24, 3);
        g.lineStyle(2, 0xb9a58a);
        g.lineBetween(-4, -15, -6, -22);
        g.lineBetween(4, -15, 6, -22);
    }
}