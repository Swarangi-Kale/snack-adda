// Pav Bhaji: tawa cooking with two independent timers, plus its plate.

import Plate from "./Plate";

const COOK_TIME = { "PAV": 8000, "PREPARED BHAJI": 12000 }; // milliseconds
// Clickable spots on the tawa (butter first so bhaji and pav sit on top of it)
const SPOT = {
    "BUTTER": { x: 190, y: 378, w: 80, h: 22 },
    "PREPARED BHAJI": { x: 138, y: 342, w: 96, h: 50 },
    "PAV": { x: 249, y: 338, w: 96, h: 46 }
};
const short = name => name.replace("PREPARED ", "");

function drawPlateFood(g, items, x, y) {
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

export default class PavBhaji {
    constructor(scene) {
        this.scene = scene;
        this.contents = [];     // what is on the tawa
        this.stoveOn = false;
        this.timeLeft = {};     // item -> ms remaining (only while the stove is on)
        this.label = scene.stationLabel["pav-bhaji"];
        this.food = scene.stationFood["pav-bhaji"];
        this.bars = scene.add.graphics();

        this.createTawaZones();
        this.setSwitch = scene.createStoveSwitch(330, 308, () => this.switchStove());

        scene.registerTarget({ type: "rect", x: 190, y: 365, w: 340, h: 160, r: 16 }, {
            accepts: sel => sel.kind === "ingredient" &&
                sel.allowedStations.includes("pav-bhaji") &&
                !this.stoveOn && !this.contents.includes(sel.name),
            ready: () => this.stoveOn && Object.values(this.timeLeft).some(t => t === 0)
        });

        this.plate = new Plate(scene, {
            x: 470, y: 347, scale: 0.64,
            dish: "PAV BHAJI",
            label: "PAV BHAJI\nPLATE",
            mains: ["PAV", "PREPARED BHAJI"],
            sides: ["LEMON", "CHOPPED ONION"],
            zones: {
                "PAV": { dx: 46, dy: 1, w: 56, h: 76 },
                "PREPARED BHAJI": { dx: -40, dy: 0, w: 92, h: 66 },
                "LEMON": { dx: -8, dy: 44, w: 38, h: 24 },
                "CHOPPED ONION": { dx: -41, dy: -40, w: 34, h: 24 }
            },
            draw: drawPlateFood
        });
    }

    say(message) {
        this.scene.statusText.setText(message);
    }

    isReady(name) {
        return this.stoveOn && this.timeLeft[name] === 0;
    }

    // ---------- Player actions ----------

    // An ingredient is dropped on the tawa
    clickTawa() {
        const scene = this.scene;
        const sel = scene.selectedIngredient;

        if (!sel) {
            this.say("Select an ingredient first!");
        } else if (sel.kind !== "ingredient") {
            this.say(`${sel.name} doesn't go back on the tawa.`);
        } else if (!sel.allowedStations.includes("pav-bhaji")) {
            this.say(`${sel.name} cannot be added here. Try another station!`);
        } else if (this.stoveOn) {
            this.say("The stove is on. Wait until the tawa is empty.");
        } else if (this.contents.includes(sel.name)) {
            this.say(`${sel.name} is already on the tawa.`);
        } else {
            this.contents.push(sel.name);
            scene.clearSelection();
            this.refresh();
            this.say(`${sel.name} added to the tawa.`);
        }
    }

    switchStove() {
        if (this.stoveOn) {
            this.say("The stove turns off once pav and bhaji are removed.");
            return;
        }

        const missing = ["BUTTER", "PREPARED BHAJI", "PAV"]
            .filter(name => !this.contents.includes(name));

        if (missing.length > 0) {
            this.say(`Add ${missing.join(", ")} first.`);
            return;
        }

        this.stoveOn = true;
        this.timeLeft = { ...COOK_TIME };
        this.setSwitch(true);
        this.say("Stove on! Pav and bhaji are cooking.");
    }

    // A thing on the tawa is clicked
    onItem(name) {
        const scene = this.scene;
        const sel = scene.selectedIngredient;
        const zone = this.zones[name];

        if (sel?.kind === "ingredient") {
            this.clickTawa();          // you were carrying an ingredient: it is meant for the tawa
            return;
        }
        if (sel?.card === zone) {
            scene.clearSelection();
            this.say("Selection cleared.");
            return;
        }

        scene.select({
            kind: "tawaItem",
            dish: "PAV BHAJI",
            item: name,
            ready: () => name !== "BUTTER" && this.isReady(name),
            name: short(name),
            card: zone,
            onPlate: plate => this.plateItem(name, plate),
            discard: () => this.removeFromTawa(name)
        });

        if (name === "BUTTER") {
            this.say("Butter selected. Click the bin to throw it away.");
        } else if (this.isReady(name)) {
            this.say(`${short(name)} is ready. Click the plate, or the bin.`);
        } else {
            this.say(`${short(name)} isn't ready. Click the bin to throw it away.`);
        }
    }

    plateItem(name, plate) {
        if (name === "BUTTER") {
            this.say("Butter stays on the tawa. Click the bin to throw it away.");
        } else if (!this.isReady(name)) {
            this.say(`${short(name)} is still cooking.`);
        } else if (plate.has(name)) {
            this.say(`The plate already has ${short(name)}. Serve or bin it first.`);
        } else {
            this.scene.clearSelection();
            plate.add(name);
            this.removeFromTawa(name);
            this.say(`${short(name)} is on the plate. ${plate.progress()}`);
        }
    }

    removeFromTawa(name) {
        this.contents.splice(this.contents.indexOf(name), 1);
        delete this.timeLeft[name];

        // Nothing left cooking: the stove turns off and the tawa resets
        if (this.stoveOn && Object.keys(this.timeLeft).length === 0) {
            this.stoveOn = false;
            this.contents.length = 0;
            this.setSwitch(false);
        }
        this.refresh();
    }

    // ---------- Timers (called every frame) ----------

    update(delta) {
        this.bars.clear();
        if (!this.stoveOn) return;

        const status = [];

        for (const name of Object.keys(this.timeLeft)) {
            const before = this.timeLeft[name];
            const left = Math.max(0, before - delta);
            this.timeLeft[name] = left;

            // Runs once, at the moment this item finishes
            if (before > 0 && left === 0) {
                this.say(`${short(name)} is ready!`);
            }

            const { x } = SPOT[name];
            this.bars.fillStyle(0x222222, 0.85);
            this.bars.fillRoundedRect(x - 45, 297, 90, 12, 5);
            this.bars.fillStyle(left === 0 ? 0x46c46a : 0xffb02e);
            this.bars.fillRect(x - 43, 299, 86 * (1 - left / COOK_TIME[name]), 8);

            status.push(left === 0
                ? `${short(name)}: READY`
                : `${short(name)}: ${Math.ceil(left / 1000)}s`);
        }

        this.label.setText(status.join("   "));
    }

    // ---------- Drawing ----------

    createTawaZones() {
        const scene = this.scene;
        this.zones = {};

        for (const [name, s] of Object.entries(SPOT)) {
            const zone = scene.add.rectangle(s.x, s.y, s.w, s.h, 0xffffff, 0);
            scene.interactive(zone, () => this.onItem(name));
            scene.enable(zone, false);
            this.zones[name] = zone;
        }
    }

    refresh() {
        const g = this.food;      // drawn relative to the tawa centre (190, 346)
        g.clear();

        if (this.contents.includes("BUTTER")) {
            g.fillStyle(0xffd75e, 0.85);
            g.fillEllipse(0, 32, 80, 20);
            g.fillStyle(0xfff0a8);
            g.fillRoundedRect(-16, 26, 32, 12, 4);
        }
        if (this.contents.includes("PREPARED BHAJI")) {
            g.fillStyle(0xc4471f);
            g.fillEllipse(-52, -4, 96, 50);
            g.fillStyle(0xe8692c);
            g.fillEllipse(-52, -8, 72, 34);
        }
        if (this.contents.includes("PAV")) {
            for (const dx of [14, 62]) {
                g.fillStyle(0xb8742f);
                g.fillRoundedRect(dx, -24, 42, 40, 12);
                g.fillStyle(0xf2c87e);
                g.fillRoundedRect(dx + 4, -23, 34, 31, 10);
            }
        }

        for (const [name, zone] of Object.entries(this.zones)) {
            this.scene.enable(zone, this.contents.includes(name));
        }

        this.label.setText(this.contents.join(", ") || "Empty");
    }
}