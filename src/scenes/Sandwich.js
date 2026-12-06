// Bombay Sandwich: build it on the assembly spot, grill both sides, cut and plate.

import Plate from "./Plate";

const SIDE_1 = 7000;     // ms
const SIDE_2 = 6000;
const SPOT = { x: 810, y: 551 };           // assembly spot on the board
const LAYERS = ["BUTTER", "GREEN CHUTNEY", "POTATO SLICES", "TOMATO",
    "CHOPPED ONION", "CUCUMBER", "CHEESE"];
const LAYER_COLOR = {
    "BUTTER": 0xffe27a, "GREEN CHUTNEY": 0x6bb04a, "POTATO SLICES": 0xe6cf9a,
    "TOMATO": 0xd9432c, "CHOPPED ONION": 0xb0598f, "CUCUMBER": 0x9bd36b,
    "CHEESE": 0xffd23f
};

function drawPlateFood(g, items, x, y) {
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

export default class Sandwich {
    constructor(scene) {
        this.scene = scene;
        // empty -> placed -> cooking1 -> ready1 -> cooking2 -> done
        this.state = "empty";
        this.timer = 0;
        this.stoveOn = false;
        this.bread = false;
        this.layers = [];
        this.closed = false;
        this.label = scene.stationLabel["sandwich"];
        this.food = scene.stationFood["sandwich"];
        this.bars = scene.add.graphics();

        this.createSpot();

        this.itemZone = scene.add.rectangle(1090, 346, 190, 80, 0xffffff, 0);
        scene.interactive(this.itemZone, () => this.onItem());
        scene.enable(this.itemZone, false);

        this.setSwitch = scene.createStoveSwitch(1230, 308, () => this.switchStove());

        scene.registerTarget({ type: "rect", x: 1090, y: 365, w: 340, h: 160, r: 16 }, {
            accepts: sel =>
                (sel.kind === "rawSandwich" && this.state === "empty" && this.closed) ||
                (sel.kind === "tawaItem" && sel.dish === "BOMBAY SANDWICH" && this.state === "ready1"),
            ready: () => this.state === "ready1" || this.state === "done"
        });

        this.plate = new Plate(scene, {
            x: 810, y: 347, scale: 0.64,
            dish: "BOMBAY SANDWICH",
            label: "SANDWICH\nPLATE",
            mains: ["BOMBAY SANDWICH"],
            sides: [],
            zones: { "BOMBAY SANDWICH": { dx: 0, dy: 0, w: 140, h: 80 } },
            draw: drawPlateFood
        });
    }

    say(message) {
        this.scene.statusText.setText(message);
    }

    get missing() {
        return LAYERS.filter(name => !this.layers.includes(name));
    }

    // ---------- Assembly spot on the board ----------

    createSpot() {
        const scene = this.scene;
        this.spotArt = scene.add.graphics();
        this.spotLabel = scene.add.text(SPOT.x, SPOT.y, "ASSEMBLY\nSPOT", {
            fontSize: "11px", fontStyle: "bold", align: "center",
            color: "#7a5230", fontFamily: "Arial"
        }).setOrigin(0.5);

        this.spotZone = scene.add.rectangle(SPOT.x, SPOT.y, 150, 72, 0xffffff, 0);
        scene.interactive(this.spotZone, () => this.clickSpot());
        this.drawSpot();

        scene.registerTarget({ type: "ellipse", x: SPOT.x, y: SPOT.y, w: 150, h: 72 }, {
            accepts: sel => sel.kind === "ingredient" && (
                (sel.id === "bread" && !this.bread) ||
                (this.bread && !this.closed && LAYERS.includes(sel.name) &&
                    !this.layers.includes(sel.name)))
        });
    }

    clickSpot() {
        const scene = this.scene;
        const sel = scene.selectedIngredient;

        if (!sel) {
            if (!this.bread) {
                this.say("Select bread, then click the assembly spot.");
                return;
            }
            scene.select({
                kind: "rawSandwich",
                name: this.closed ? "SANDWICH" : "UNFINISHED SANDWICH",
                card: this.spotZone,
                discard: () => this.resetSpot()
            });
            this.say(this.closed
                ? "Now click the sandwich grill, or the bin."
                : `Still needs: ${this.missing.join(", ")}. Add them, or click the bin.`);
        } else if (sel.card === this.spotZone) {
            scene.clearSelection();
            this.say("Selection cleared.");
        } else if (sel.kind !== "ingredient") {
            this.say(`${sel.name} doesn't go on the assembly spot.`);
        } else if (sel.id === "bread") {
            if (this.bread) {
                this.say("There is already bread here.");
            } else {
                this.bread = true;
                scene.clearSelection();
                this.drawSpot();
                this.say("Two slices of bread are down. Add the layers.");
            }
        } else if (LAYERS.includes(sel.name)) {
            if (!this.bread) {
                this.say("Put the bread down first.");
            } else if (this.closed || this.layers.includes(sel.name)) {
                this.say(`${sel.name} is already in the sandwich.`);
            } else {
                this.layers.push(sel.name);
                scene.clearSelection();
                if (this.missing.length === 0) {
                    this.closed = true;
                    this.say("Sandwich closed! Click it, then the sandwich grill.");
                } else {
                    this.say(`${sel.name} added. Still needs: ${this.missing.join(", ")}.`);
                }
                this.drawSpot();
            }
        } else {
            this.say(`${sel.name} doesn't go in a sandwich.`);
        }
    }

    resetSpot() {
        this.bread = false;
        this.layers = [];
        this.closed = false;
        this.drawSpot();
    }

    drawSpot() {
        const g = this.spotArt;
        const { x, y } = SPOT;
        g.clear();
        g.fillStyle(0xdcae72);
        g.fillEllipse(x, y, 150, 70);
        g.lineStyle(2, 0xa96b3c);
        g.strokeEllipse(x, y, 150, 70);
        this.spotLabel.setVisible(!this.bread);
        if (!this.bread) return;

        g.fillStyle(0xe8c27b);
        g.fillRoundedRect(x - 45, y - 28, 90, 56, 8);
        g.lineStyle(2, 0xa66a2d);
        g.strokeRoundedRect(x - 45, y - 28, 90, 56, 8);

        // Each layer sits slightly inside the one below it
        const present = LAYERS.filter(name => this.layers.includes(name));
        present.forEach((name, i) => {
            const inset = 4 + i * 2;
            g.fillStyle(LAYER_COLOR[name]);
            g.fillRoundedRect(x - 45 + inset, y - 28 + inset,
                90 - 2 * inset, 56 - 2 * inset, 5);
        });

        if (this.closed) {
            g.fillStyle(0xe8c27b);
            g.fillRoundedRect(x - 47, y - 30, 94, 60, 9);
            g.lineStyle(2, 0xa66a2d);
            g.strokeRoundedRect(x - 47, y - 30, 94, 60, 9);
        }
    }

    // ---------- Grill actions ----------

    // Something is dropped on the grill
    clickGrill() {
        const sel = this.scene.selectedIngredient;

        if (!sel) {
            this.say("Select something first!");
        } else if (sel.kind === "rawSandwich") {
            this.place(sel);
        } else if (sel.kind === "tawaItem" && sel.dish === "BOMBAY SANDWICH") {
            this.flip();
        } else if (sel.kind === "ingredient") {
            this.say(`${sel.name} cannot be added here. Build the sandwich first.`);
        } else {
            this.say(`${sel.name} doesn't go on the grill.`);
        }
    }

    place() {
        if (this.state !== "empty") {
            this.say("The grill already has a sandwich.");
        } else if (!this.closed) {
            this.say(`The sandwich isn't finished. It still needs: ${this.missing.join(", ")}.`);
        } else {
            this.state = "placed";
            this.resetSpot();
            this.scene.clearSelection();
            this.refresh();
            this.say("Sandwich is on the grill. Turn on the stove.");
        }
    }

    switchStove() {
        if (this.state === "empty") {
            this.say("Place a sandwich on the grill first.");
        } else if (this.stoveOn) {
            this.say("The stove is already on.");
        } else {
            this.stoveOn = true;
            this.state = "cooking1";
            this.timer = SIDE_1;
            this.setSwitch(true);
            this.refresh();
            this.say("Grill on! Side 1 is cooking.");
        }
    }

    flip() {
        const messages = {
            placed: "Turn on the stove first.",
            cooking1: "Side 1 is still cooking.",
            cooking2: "Side 2 is still cooking.",
            done: "It's grilled on both sides. Click the plate, or the bin."
        };

        if (this.state === "ready1") {
            this.state = "cooking2";
            this.timer = SIDE_2;
            this.scene.clearSelection();
            this.refresh();
            this.say("Flipped! Side 2 is cooking.");
        } else {
            this.say(messages[this.state]);
        }
    }

    // The sandwich on the grill is clicked
    onItem() {
        const scene = this.scene;
        const sel = scene.selectedIngredient;

        if (sel?.kind === "ingredient" || sel?.kind === "rawSandwich") {
            this.clickGrill();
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
            dish: "BOMBAY SANDWICH",
            item: "BOMBAY SANDWICH",
            ready: () => this.state === "done",
            name: "SANDWICH",
            card: this.itemZone,
            onPlate: plate => this.plateIt(plate),
            discard: () => this.removeFromGrill()
        });

        const hints = {
            placed: "Turn on the stove, or click the bin to throw it away.",
            cooking1: "Side 1 is cooking. Click the bin to throw it away.",
            ready1: "Side 1 is done! Click the grill to flip it, or the bin.",
            cooking2: "Side 2 is cooking. Click the bin to throw it away.",
            done: "Ready! Click the sandwich plate (it gets cut), or the bin."
        };
        this.say(hints[this.state]);
    }

    plateIt(plate) {
        if (this.state !== "done") {
            this.say("The sandwich isn't grilled on both sides yet.");
        } else if (plate.has("BOMBAY SANDWICH")) {
            this.say("The plate already has a sandwich. Serve or bin it first.");
        } else {
            this.scene.clearSelection();
            plate.add("BOMBAY SANDWICH");
            this.removeFromGrill();
            this.say("Sandwich is cut into triangles and plated. Click the plate to pick it up.");
        }
    }

    removeFromGrill() {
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
                ? "Side 1 is done! Select the sandwich and flip it."
                : "Sandwich is ready!");
            this.refresh();
            return;
        }

        this.bars.fillStyle(0x222222, 0.85);
        this.bars.fillRoundedRect(1010, 297, 160, 12, 5);
        this.bars.fillStyle(0xffb02e);
        this.bars.fillRect(1012, 299, 156 * (1 - this.timer / total), 8);

        const side = this.state === "cooking1" ? 1 : 2;
        this.label.setText(`Side ${side}: ${Math.ceil(this.timer / 1000)}s`);
    }

    // ---------- Drawing ----------

    refresh() {
        const g = this.food;       // drawn relative to the grill centre (1090, 346)
        const st = this.state;
        g.clear();

        const labels = {
            empty: "Empty",
            placed: "Sandwich: stove off",
            cooking1: "Side 1 cooking",
            ready1: "Side 1 done: flip it",
            cooking2: "Side 2 cooking",
            done: "Sandwich: READY"
        };
        this.label.setText(labels[st]);
        this.scene.enable(this.itemZone, st !== "empty");

        if (st === "empty") return;

        const toasted = st === "ready1" || st === "cooking2" || st === "done";
        g.fillStyle(st === "done" ? 0xd9a24e : toasted ? 0xe3b565 : 0xefd9a0);
        g.fillRoundedRect(-62, -32, 124, 64, 10);
        g.lineStyle(3, 0xa66a2d);
        g.strokeRoundedRect(-62, -32, 124, 64, 10);

        if (toasted) {
            g.lineStyle(3, 0x7a4a22);
            for (let dx = -40; dx <= 40; dx += 20) {
                g.lineBetween(dx, -26, dx, 26);
            }
        }
    }
}   