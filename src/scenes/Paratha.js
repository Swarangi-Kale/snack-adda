// Aaloo Paratha: roll and stuff on the board, cook both sides on the tawa, plate.

import Plate from "./Plate";

const SIDE_1 = 8000;     // ms
const SIDE_2 = 6000;
const SPOT = { x: 470, y: 551 };   // rolling spot on the board

function drawPlateFood(g, items, x, y) {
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

export default class Paratha {
    constructor(scene) {
        this.scene = scene;
        // empty -> placed -> cooking1 -> ready1 -> flipped -> cooking2 -> done
        this.state = "empty";
        this.timer = 0;
        this.stoveOn = false;
        this.rolling = 0;        // 0 nothing, 1 flattened dough, 2 stuffed and ready
        this.label = scene.stationLabel["paratha"];
        this.food = scene.stationFood["paratha"];
        this.bars = scene.add.graphics();

        this.createRollingSpot();

        this.itemZone = scene.add.rectangle(190, 516, 160, 76, 0xffffff, 0);
        scene.interactive(this.itemZone, () => this.onItem());
        scene.enable(this.itemZone, false);

        this.setSwitch = scene.createStoveSwitch(330, 478, () => this.switchStove());

        scene.registerTarget({ type: "rect", x: 190, y: 535, w: 340, h: 160, r: 16 }, {
            accepts: sel =>
                (sel.kind === "rawParatha" && this.state === "empty" && this.rolling === 2) ||
                (sel.kind === "ingredient" && sel.id === "butter" && this.state === "flipped") ||
                (sel.kind === "tawaItem" && sel.dish === "ALOO PARATHA" && this.state === "ready1"),
            ready: () => this.state === "ready1" || this.state === "done"
        });

        this.plate = new Plate(scene, {
            x: 470, y: 449, scale: 0.64,
            dish: "ALOO PARATHA",
            label: "PARATHA\nPLATE",
            mains: ["PARATHA"],
            sides: ["CURD", "PICKLE"],
            zones: {
                "PARATHA": { dx: -20, dy: -5, w: 130, h: 80 },
                "CURD": { dx: 62, dy: -30, w: 46, h: 46 },
                "PICKLE": { dx: 62, dy: 30, w: 46, h: 32 }
            },
            draw: drawPlateFood
        });
    }

    say(message) {
        this.scene.statusText.setText(message);
    }

    // ---------- Rolling spot on the board ----------

    createRollingSpot() {
        const scene = this.scene;
        this.spotArt = scene.add.graphics();

        this.spotLabel = scene.add.text(SPOT.x, SPOT.y, "ROLLING\nSPOT", {
            fontSize: "11px", fontStyle: "bold", align: "center",
            color: "#7a5230", fontFamily: "Arial"
        }).setOrigin(0.5);

        this.spotZone = scene.add.rectangle(SPOT.x, SPOT.y, 150, 72, 0xffffff, 0);
        scene.interactive(this.spotZone, () => this.clickSpot());
        this.drawSpot();

        scene.registerTarget({ type: "ellipse", x: SPOT.x, y: SPOT.y, w: 150, h: 72 }, {
            accepts: sel => sel.kind === "ingredient" &&
                ((sel.id === "dough" && this.rolling === 0) ||
                 (sel.id === "filling" && this.rolling === 1))
        });
    }

    clickSpot() {
        const scene = this.scene;
        const sel = scene.selectedIngredient;

        if (!sel) {
            if (this.rolling === 0) {
                this.say("Select a dough ball, then click the rolling spot.");
                return;
            }
            scene.select({
                kind: "rawParatha",
                name: this.rolling === 2 ? "ROLLED PARATHA" : "FLATTENED DOUGH",
                card: this.spotZone,
                discard: () => { this.rolling = 0; this.drawSpot(); }
            });
            this.say(this.rolling === 2
                ? "Now click the paratha tawa, or the bin."
                : "Add potato filling, or click the bin to throw it away.");
        } else if (sel.card === this.spotZone) {
            scene.clearSelection();
            this.say("Selection cleared.");
        } else if (sel.kind !== "ingredient") {
            this.say(`${sel.name} doesn't go on the rolling spot.`);
        } else if (sel.id === "dough") {
            if (this.rolling > 0) {
                this.say("There is already dough here.");
            } else {
                this.rolling = 1;
                scene.clearSelection();
                this.drawSpot();
                this.say("Dough flattened. Now add the potato filling.");
            }
        } else if (sel.id === "filling") {
            if (this.rolling === 0) {
                this.say("Flatten a dough ball first.");
            } else if (this.rolling === 2) {
                this.say("The filling is already sealed in.");
            } else {
                this.rolling = 2;
                scene.clearSelection();
                this.drawSpot();
                this.say("Stuffed, sealed and rolled! Click it, then the paratha tawa.");
            }
        } else {
            this.say(`${sel.name} doesn't go on the rolling spot.`);
        }
    }

    drawSpot() {
        const g = this.spotArt;
        const { x, y } = SPOT;
        g.clear();
        g.fillStyle(0xdcae72);
        g.fillEllipse(x, y, 150, 70);
        g.lineStyle(2, 0xa96b3c);
        g.strokeEllipse(x, y, 150, 70);
        this.spotLabel.setVisible(this.rolling === 0);

        if (this.rolling === 1) {
            g.fillStyle(0xf3e3bd);
            g.fillEllipse(x, y, 92, 44);
        } else if (this.rolling === 2) {
            g.fillStyle(0xf3e3bd);
            g.fillEllipse(x, y, 118, 56);
            g.lineStyle(2, 0xcdb47c);
            g.strokeEllipse(x, y, 118, 56);
            g.fillStyle(0xe6c050, 0.5);
            g.fillEllipse(x, y, 58, 26);
        }
    }

    // ---------- Tawa actions ----------

    // Something is dropped on the tawa
    clickTawa() {
        const sel = this.scene.selectedIngredient;

        if (!sel) {
            this.say("Select something first!");
        } else if (sel.kind === "rawParatha") {
            this.place();
        } else if (sel.kind === "tawaItem" && sel.dish === "ALOO PARATHA") {
            this.flip();
        } else if (sel.kind === "ingredient" && sel.id === "butter") {
            this.addButter();
        } else if (sel.kind === "ingredient") {
            this.say(`${sel.name} cannot be added here. Try another station!`);
        } else {
            this.say(`${sel.name} doesn't go on the tawa.`);
        }
    }

    place() {
        if (this.state !== "empty") {
            this.say("The tawa already has a paratha.");
        } else if (this.rolling < 2) {
            this.say("Add the potato filling first.");
        } else {
            this.state = "placed";
            this.rolling = 0;
            this.drawSpot();
            this.scene.clearSelection();
            this.refresh();
            this.say("Paratha is on the tawa. Turn on the stove.");
        }
    }

    switchStove() {
        if (this.state === "empty") {
            this.say("Place a paratha on the tawa first.");
        } else if (this.stoveOn) {
            this.say("The stove is already on.");
        } else {
            this.stoveOn = true;
            this.state = "cooking1";
            this.timer = SIDE_1;
            this.setSwitch(true);
            this.refresh();
            this.say("Stove on! Side 1 is cooking.");
        }
    }

    flip() {
        const messages = {
            placed: "Turn on the stove first.",
            cooking1: "Side 1 is still cooking.",
            flipped: "Already flipped. Add butter now.",
            cooking2: "Side 2 is still cooking.",
            done: "It's cooked on both sides. Click the plate, or the bin."
        };

        if (this.state === "ready1") {
            this.state = "flipped";
            this.scene.clearSelection();
            this.refresh();
            this.say("Flipped! Now add butter.");
        } else {
            this.say(messages[this.state]);
        }
    }

    addButter() {
        const messages = {
            empty: "Place a paratha on the tawa first.",
            placed: "Butter goes on after flipping. Turn on the stove first.",
            cooking1: "Butter goes on after flipping. Side 1 is still cooking.",
            ready1: "Flip the paratha first. Butter goes on the second side.",
            cooking2: "Butter is already on.",
            done: "Butter is already on."
        };

        if (this.state === "flipped") {
            this.state = "cooking2";
            this.timer = SIDE_2;
            this.scene.clearSelection();
            this.refresh();
            this.say("Butter added. Side 2 is cooking.");
        } else {
            this.say(messages[this.state]);
        }
    }

    // The paratha on the tawa is clicked
    onItem() {
        const scene = this.scene;
        const sel = scene.selectedIngredient;

        if (sel?.kind === "ingredient" || sel?.kind === "rawParatha") {
            this.clickTawa();
            return;
        }
        if (sel?.card === this.itemZone) {
            if (this.state === "ready1") {
                this.flip();             // clicking it again flips it
            } else {
                scene.clearSelection();
                this.say("Selection cleared.");
            }
            return;
        }

        scene.select({
            kind: "tawaItem",
            dish: "ALOO PARATHA",
            item: "PARATHA",
            ready: () => this.state === "done",
            name: "PARATHA",
            card: this.itemZone,
            onPlate: plate => this.plateIt(plate),
            discard: () => this.removeFromTawa()
        });

        const hints = {
            placed: "Turn on the stove, or click the bin to throw it away.",
            cooking1: "Side 1 is cooking. Click the bin to throw it away.",
            ready1: "Side 1 is done! Click the tawa to flip it, or the bin.",
            flipped: "Flipped. Select butter, then click the tawa.",
            cooking2: "Side 2 is cooking. Click the bin to throw it away.",
            done: "Ready! Click the paratha plate, or the bin."
        };
        this.say(hints[this.state]);
    }

    plateIt(plate) {
        if (this.state !== "done") {
            this.say("The paratha isn't cooked on both sides yet.");
        } else if (plate.has("PARATHA")) {
            this.say("The plate already has a paratha. Serve or bin it first.");
        } else {
            this.scene.clearSelection();
            plate.add("PARATHA");
            this.removeFromTawa();
            this.say(`Paratha is on the plate. ${plate.progress()}`);
        }
    }

    removeFromTawa() {
        this.state = "empty";
        this.stoveOn = false;
        this.timer = 0;
        this.setSwitch(false);
        this.refresh();
    }

    // ---------- Timer (called every frame) ----------

    update(delta) {
        this.bars.clear();
        if (this.state !== "cooking1" && this.state !== "cooking2") return;

        const total = this.state === "cooking1" ? SIDE_1 : SIDE_2;
        this.timer = Math.max(0, this.timer - delta);

        if (this.timer === 0) {
            this.state = this.state === "cooking1" ? "ready1" : "done";
            this.say(this.state === "ready1"
                ? "Side 1 is done! Select the paratha and flip it."
                : "Paratha is ready!");
            this.refresh();
            return;
        }

        this.bars.fillStyle(0x222222, 0.85);
        this.bars.fillRoundedRect(110, 467, 160, 12, 5);
        this.bars.fillStyle(0xffb02e);
        this.bars.fillRect(112, 469, 156 * (1 - this.timer / total), 8);

        const side = this.state === "cooking1" ? 1 : 2;
        this.label.setText(`Side ${side}: ${Math.ceil(this.timer / 1000)}s`);
    }

    // ---------- Drawing ----------

    refresh() {
        const g = this.food;       // drawn relative to the tawa centre (190, 516)
        const st = this.state;
        g.clear();

        const labels = {
            empty: "Empty",
            placed: "Paratha: stove off",
            cooking1: "Side 1 cooking",
            ready1: "Side 1 done: flip it",
            flipped: "Add butter",
            cooking2: "Side 2 cooking",
            done: "Paratha: READY"
        };
        this.label.setText(labels[st]);
        this.scene.enable(this.itemZone, st !== "empty");

        if (st === "empty") return;

        const cooked = st === "ready1" || st === "done";
        g.fillStyle(0x000000, 0.18);
        g.fillEllipse(2, 6, 128, 60);
        g.fillStyle(st === "done" ? 0xd99a45 : cooked ? 0xe3b565 : 0xf1dfb5);
        g.fillEllipse(0, 0, 124, 58);

        if (cooked) {
            g.fillStyle(0xa8662c);
            for (const [dx, dy] of [[-34, -6], [-12, 10], [6, -14], [24, 6], [38, -8]]) {
                g.fillEllipse(dx, dy, 14, 7);
            }
        }
        if (st === "cooking2" || st === "done") {
            g.fillStyle(0xffe27a, 0.55);
            g.fillEllipse(-8, -4, 70, 30);
        }
    }
}