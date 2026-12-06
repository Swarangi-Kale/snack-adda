// The serving counter: finished dishes wait here until you serve them.

const MAX = 6;
const X0 = 270;
const DX = 150;
const Y = 236;

export default class Counter {
    constructor(scene) {
        this.scene = scene;
        this.items = [];           // objects like { dish: "CHAI" }
        this.art = scene.add.graphics();

        this.strip = scene.add.rectangle(640, Y, 1224, 48, 0xffffff, 0);
        scene.interactive(this.strip, () => this.clickStrip());

        this.zones = [];
        for (let i = 0; i < MAX; i++) {
            const zone = scene.add.rectangle(X0 + i * DX, Y, 136, 44, 0xffffff, 0);
            scene.interactive(zone, () => this.clickSlot(i));
            scene.enable(zone, false);
            this.zones.push(zone);
        }
    }

    say(message) {
        this.scene.statusText.setText(message);
    }

    add(dish) {
        if (this.items.length >= MAX) return false;
        this.items.push({ dish });
        this.redraw();
        return true;
    }

    removeItem(item) {
        this.items.splice(this.items.indexOf(item), 1);
        this.redraw();
    }

    // Click on empty counter space: a plate can be put down here
    clickStrip() {
        const scene = this.scene;
        const sel = scene.selectedIngredient;

        if (sel?.kind === "plate") {
            if (!sel.complete) {
                this.say("That plate isn't complete yet.");
            } else if (this.items.length >= MAX) {
                this.say("The serving counter is full. Serve something first.");
            } else {
                scene.clearSelection();
                sel.finish();
                this.add(sel.dish);
                this.say(`${sel.dish} is on the counter.`);
            }
        } else if (sel) {
            this.say("Only a finished plate goes on the counter.");
        } else {
            this.say("Click a dish on the counter, then the customer.");
        }
    }

    // Click on a dish that is waiting on the counter
    clickSlot(i) {
        const scene = this.scene;
        const item = this.items[i];
        const zone = this.zones[i];

        if (scene.selectedIngredient?.card === zone) {
            scene.clearSelection();
            this.say("Selection cleared.");
            return;
        }

        scene.select({
            kind: "dish",
            dish: item.dish,
            item,
            name: item.dish,
            card: zone,
            discard: () => this.removeItem(item)
        });
        this.say(`${item.dish} selected. Click the customer, or the bin.`);
    }

    redraw() {
        const g = this.art;
        g.clear();

        this.items.forEach((item, i) => {
            this.drawDish(g, item.dish, X0 + i * DX, Y);
        });

        this.zones.forEach((zone, i) => {
            this.scene.enable(zone, i < this.items.length);
        });
    }

    drawDish(g, dish, x, y) {
        if (dish === "CHAI") {
            g.fillStyle(0xe8ecee);
            g.fillEllipse(x, y + 12, 58, 14);
            g.fillStyle(0xc98248);
            g.fillRoundedRect(x - 15, y - 14, 30, 26, 5);
            g.fillStyle(0xf0c48a);
            g.fillRect(x - 15, y - 14, 30, 6);
            g.lineStyle(2, 0xffffff, 0.8);
            g.lineBetween(x - 5, y - 20, x - 5, y - 17);
            g.lineBetween(x + 5, y - 20, x + 5, y - 17);
            return;
        }

        g.fillStyle(0xe8ecee);
        g.fillEllipse(x, y, 124, 42);
        g.lineStyle(2, 0x9aa3a7);
        g.strokeEllipse(x, y, 104, 32);

        if (dish === "PAV BHAJI") {
            g.fillStyle(0xc4471f);
            g.fillEllipse(x - 22, y, 44, 24);
            g.fillStyle(0xe8692c);
            g.fillEllipse(x - 22, y - 3, 32, 14);
            g.fillStyle(0xf2c87e);
            g.fillRoundedRect(x + 6, y - 11, 30, 22, 8);
            g.fillStyle(0xf4d03f);
            g.fillCircle(x + 46, y, 6);
        } else if (dish === "BOMBAY SANDWICH") {
            g.fillStyle(0xe3b565);
            g.fillTriangle(x - 44, y - 13, x + 8, y - 13, x - 44, y + 12);
            g.fillTriangle(x + 44, y - 10, x + 44, y + 14, x - 8, y + 14);
            g.lineStyle(3, 0x6bb04a);
            g.lineBetween(x + 4, y - 11, x - 40, y + 9);
        } else if (dish === "KANDA BHAJIYA") {
            for (const [dx, dy] of [[-34, -3], [-22, -10], [-20, 7], [-8, -2], [4, 6], [6, -9]]) {
                g.fillStyle(0xa85a1c);
                g.fillCircle(x + dx, y + dy, 7);
                g.fillStyle(0xd98a2e);
                g.fillCircle(x + dx - 1, y + dy - 2, 5);
            }
            g.fillStyle(0x6bb04a);
            g.fillCircle(x + 40, y, 8);
        } else if (dish === "ALOO PARATHA") {
            g.fillStyle(0xd99a45);
            g.fillEllipse(x - 12, y, 66, 30);
            g.fillStyle(0xa8662c);
            g.fillEllipse(x - 24, y - 3, 8, 4);
            g.fillEllipse(x - 6, y + 4, 8, 4);
            g.fillStyle(0xfffaf0);
            g.fillCircle(x + 36, y - 5, 9);
            g.fillStyle(0xa2321c);
            g.fillEllipse(x + 40, y + 8, 14, 8);
        }
    }
}