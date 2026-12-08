// Customer arrivals, independent patience timers, order tickets, serving and payment.

import Phaser from "phaser";
import { drawDishIcon } from "./DishIcons";

const PATIENCE = 120000;              // ms, same for every customer
const ARRIVAL = { min: 5000, max: 12000 }; // random gap between arrivals
const FIRST_ARRIVAL = 2000;
const FOODS = ["PAV BHAJI", "ALOO PARATHA", "BOMBAY SANDWICH", "KANDA BHAJIYA"];
const SLOT_X = [250, 640, 1030];
const SKIN = [0xd99567, 0xb97852, 0xe4ac7e];
const SHIRT = [0x3b6fb6, 0xd1495b, 0x3f8f5f];

// Money. Prices roughly follow effort (clicks + waiting), so tune them here.
const MENU_PRICE = {
    "PAV BHAJI": 60,
    "ALOO PARATHA": 60,
    "BOMBAY SANDWICH": 70,
    "KANDA BHAJIYA": 70,
    "CHAI": 10
};

// Patience-bar colour bands. The tip and the customer's face use the same bands,
// so the player can read the tip rule straight off the bar: green 30%, orange 10%, red 0%.
const GREEN_ABOVE = 0.5;
const ORANGE_ABOVE = 0.25;
const TIP_RATE = { green: 0.30, orange: 0.10, red: 0 };

export default class Customers {
    constructor(scene) {
        this.scene = scene;
        this.slots = [null, null, null]; // one customer object or null
        this.nextIn = FIRST_ARRIVAL;     // ms to next arrival, null = none scheduled
        this.count = 0;
        this.lastFood = null;            // food of the previous order (for variety)
        this.lastWasChaiOnly = false;

        SLOT_X.forEach((x, i) => {
            const g = scene.add.graphics();
            g.fillStyle(0xfff8ea, 0.35);
            g.fillRoundedRect(x - 165, 78, 330, 115, 16);
            scene.add.text(x, 135, "Empty spot", {
                fontSize: "14px", color: "#8a6246", fontFamily: "Arial"
            }).setOrigin(0.5);

            // A dish from the counter can be served to a customer who ordered it
            scene.registerTarget(
                { type: "rect", x, y: 135.5, w: 330, h: 115, r: 16 },
                {
                    accepts: sel => sel.kind === "dish" && !!this.slots[i] &&
                        this.slots[i].order.includes(sel.dish)
                }
            );
        });
    }

    // ---------- Timers (called every frame) ----------

    update(delta) {
        this.slots.forEach((customer, i) => {
            if (!customer) return;

            customer.timeLeft -= delta;

            if (customer.timeLeft <= 0) {
                this.scene.statusText.setText(
                    `Customer ${customer.number} ran out of patience and left.`
                );
                this.scene.lostCount++;
                this.remove(i);
            } else {
                this.drawPatience(customer);
            }
        });

        // After closing time nobody new arrives
        if (this.scene.closing) {
            this.nextIn = null;
            return;
        }

        const free = this.slots
            .map((customer, i) => (customer ? null : i))
            .filter(i => i !== null);

        if (free.length === 0) {
            this.nextIn = null;          // stall full: nobody is on the way
            return;
        }

        if (this.nextIn === null) {
            this.nextIn = Phaser.Math.Between(ARRIVAL.min, ARRIVAL.max);
        }

        this.nextIn -= delta;

        if (this.nextIn <= 0) {
            this.arrive(Phaser.Math.RND.pick(free));
            this.nextIn = null;
        }
    }

    isEmpty() {
        return this.slots.every(customer => customer === null);
    }

    // ---------- Money ----------

    // Tip depends on how much patience is left when the order is completed
    tipFor(price, part) {
        const rate = part > GREEN_ABOVE ? TIP_RATE.green
                   : part > ORANGE_ABOVE ? TIP_RATE.orange
                   : TIP_RATE.red;
        return Math.round(price * rate);
    }

    // ---------- Arrive, serve, leave ----------

    arrive(i) {
        const order = this.newOrder();
        const customer = {
            number: ++this.count,
            order,                       // what is still owed (shrinks as dishes are served)
            items: [...order],           // the full order, so the ticket can tick items off
            price: order.reduce((sum, item) => sum + MENU_PRICE[item], 0),
            timeLeft: PATIENCE
        };
        this.slots[i] = customer;
        this.draw(customer, i);
        this.scene.statusText.setText(`Customer ${customer.number} arrived.`);
    }

    // A food item, chai only, or a food item with chai, kept varied on purpose:
    //  - never the same food as the previous customer
    //  - never a food someone is still waiting for (unless there is no other choice)
    //  - never two chai-only orders in a row
    newOrder() {
        const r = Math.random();
        let type = r < 0.35 ? "food" : r < 0.55 ? "chai" : "both";

        if (type === "chai" && this.lastWasChaiOnly) type = "both";
        this.lastWasChaiOnly = type === "chai";
        if (type === "chai") return ["CHAI"];

        const waiting = this.slots.filter(Boolean).flatMap(c => c.order);
        let pool = FOODS.filter(f => f !== this.lastFood && !waiting.includes(f));
        if (pool.length === 0) pool = FOODS.filter(f => f !== this.lastFood);

        const food = Phaser.Math.RND.pick(pool);
        this.lastFood = food;
        return type === "food" ? [food] : [food, "CHAI"];
    }

    serve(i) {
        const customer = this.slots[i];
        const scene = this.scene;
        const selected = scene.selectedIngredient;

        if (selected?.kind !== "dish") {
            scene.statusText.setText(
                "Pick up a dish from the serving counter first."
            );
            return;
        }

        if (!customer.order.includes(selected.dish)) {
            scene.statusText.setText("This customer didn't order that.");
            return;
        }

        customer.order.splice(customer.order.indexOf(selected.dish), 1);
        scene.clearSelection();
        scene.counter.removeItem(selected.item);
        this.renderOrder(customer);

        // Leave only when the complete order has been served
        if (customer.order.length === 0) {
            const tip = this.tipFor(customer.price, customer.timeLeft / PATIENCE);
            scene.addMoney(customer.price, tip, SLOT_X[i]);
            scene.statusText.setText(
                `Customer ${customer.number} paid ₹${customer.price}` +
                (tip > 0 ? ` + ₹${tip} tip!` : ".")
            );
            this.remove(i);
        } else {
            scene.statusText.setText(
                `Customer ${customer.number} got the ${selected.dish}. Still waiting for the rest.`
            );
        }
    }

    remove(i) {
        this.slots[i].view.destroy();    // destroys every object in the card
        this.slots[i] = null;
    }

    // ---------- Drawing ----------

    draw(customer, i) {
        const x = SLOT_X[i];
        const look = (customer.number - 1) % 3;
        const g = this.scene.add.graphics();

        g.fillStyle(0xfff8ea);
        g.fillRoundedRect(x - 165, 78, 330, 115, 16);
        g.lineStyle(4, SHIRT[look]);
        g.strokeRoundedRect(x - 165, 78, 330, 115, 16);

        g.fillStyle(SHIRT[look]);
        g.fillRoundedRect(x - 142, 154, 74, 36, { tl: 26, tr: 26, bl: 4, br: 4 });
        g.fillStyle(0x33211a);
        if (look === 1) g.fillRoundedRect(x - 137, 102, 64, 58, 24);
        g.fillStyle(SKIN[look]);
        g.fillCircle(x - 105, 132, 28);
        g.fillStyle(0x33211a);
        g.slice(x - 105, 127, 29, Math.PI, Math.PI * 2, false);
        g.fillPath();
        g.fillCircle(x - 115, 134, 3.5);
        g.fillCircle(x - 95, 134, 3.5);

        // The mouth and eyebrows live on their own layer so the mood can change
        customer.x = x;
        customer.face = this.scene.add.graphics();
        customer.mood = null;

        const style = { fontSize: "15px", color: "#5a2f1c", fontFamily: "Arial" };
        const title = this.scene.add.text(x - 45, 94, `CUSTOMER ${customer.number}`,
            { ...style, fontStyle: "bold" });
        const price = this.scene.add.text(x + 152, 94, `₹${customer.price}`,
            { ...style, fontStyle: "bold", color: "#287a43" }).setOrigin(1, 0);

        customer.bar = this.scene.add.graphics();
        customer.barX = x - 45;

        const hit = this.scene.add.rectangle(x, 135, 330, 115, 0xffffff, 0)
            .setInteractive({ useHandCursor: true })
            .on("pointerdown", () => this.serve(i));

        customer.view = this.scene.add.container(0, 0,
            [g, customer.face, title, price, customer.bar, hit]);

        customer.rows = [];
        this.renderOrder(customer);
        this.drawPatience(customer);
    }

    // The order ticket: one row per dish (icon + name). Served rows fade and get a tick.
    renderOrder(customer) {
        const scene = this.scene;
        const x = customer.x;

        customer.rows.forEach(obj => obj.destroy());
        customer.rows = [];

        const top = customer.items.length === 1 ? 132 : 124;

        customer.items.forEach((item, n) => {
            const y = top + n * 23;
            const done = !customer.order.includes(item);

            const icon = scene.add.graphics();
            icon.setPosition(x - 31, y);
            icon.setScale(0.45);
            drawDishIcon(icon, item);

            const label = scene.add.text(x - 11, y, item, {
                fontSize: "14px", color: "#5a2f1c", fontFamily: "Arial"
            }).setOrigin(0, 0.5);

            const rows = [icon, label];

            if (done) {
                icon.setAlpha(0.35);
                label.setAlpha(0.45);
                const tick = scene.add.graphics();
                tick.lineStyle(3, 0x2e9d52);
                tick.beginPath();
                tick.moveTo(x + 136, y);
                tick.lineTo(x + 141, y + 5);
                tick.lineTo(x + 151, y - 6);
                tick.strokePath();
                rows.push(tick);
            }

            customer.view.add(rows);
            customer.rows.push(...rows);
        });
    }

    moodFor(part) {
        return part > GREEN_ABOVE ? "happy" : part > ORANGE_ABOVE ? "flat" : "angry";
    }

    // Mouth (and eyebrows when angry), centred under the eyes
    drawFace(customer) {
        const f = customer.face;
        const x = customer.x - 105;
        f.clear();
        f.lineStyle(2, 0x6e2f27);

        if (customer.mood === "happy") {
            f.beginPath();
            f.arc(x, 142, 8, 0.2, Math.PI - 0.2, false);
            f.strokePath();
        } else if (customer.mood === "flat") {
            f.lineBetween(x - 7, 146, x + 7, 146);
        } else {
            f.beginPath();
            f.arc(x, 153, 8, Math.PI + 0.3, Math.PI * 2 - 0.3, false);
            f.strokePath();
            f.lineStyle(3, 0x33211a);
            f.lineBetween(x - 20, 125, x - 8, 130);
            f.lineBetween(x + 20, 125, x + 8, 130);
        }
    }

    drawPatience(customer) {
        const part = customer.timeLeft / PATIENCE;
        const color = part > GREEN_ABOVE ? 0x46c46a
                    : part > ORANGE_ABOVE ? 0xffb02e : 0xd9382b;

        customer.bar.clear();
        customer.bar.fillStyle(0xe3d3bb);
        customer.bar.fillRoundedRect(customer.barX, 160, 180, 14, 6);
        customer.bar.fillStyle(color);
        customer.bar.fillRect(customer.barX + 2, 162, 176 * part, 10);

        const mood = this.moodFor(part);
        if (mood !== customer.mood) {       // redraw the face only when the mood changes
            customer.mood = mood;
            this.drawFace(customer);
        }
    }
}