// Kanda Bhajiya: heat oil, chop onions, drop 8 portions, one flip, one removal.
// The whole batch shares ONE timer at each step.

import Plate from "./Plate";

const HEAT = 8000;       // ms
const FRY_1 = 8000;
const FRY_2 = 8000;
const BATCH = 8;         // portions per batch
const PER_ONION = 4;     // portions from one whole onion
const BOARD_MAX = 8;
const BOARD = { x: 640, y: 420 };
// Where each bhajiya sits in the oil, relative to the kadhai centre
const PIECES = [[-60, -6], [-38, 8], [-30, -12], [-8, 4], [-2, -14], [22, 6], [34, -10], [56, 0]];

function drawPlateFood(g, items, x, y) {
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

export default class Bhajiya {
    constructor(scene) {
        this.scene = scene;
        // empty -> oil -> heating -> hot -> fry1 -> ready1 -> fry2 -> done
        this.state = "empty";
        this.timer = 0;
        this.stoveOn = false;
        this.dropped = 0;        // portions dropped into the oil
        this.chopped = 0;        // chopped portions waiting on the board
        this.label = scene.stationLabel["bhajiya"];
        this.food = scene.stationFood["bhajiya"];
        this.bars = scene.add.graphics();

        this.createChoppingBoard();

        this.itemZone = scene.add.rectangle(1090, 517, 190, 76, 0xffffff, 0);
        scene.interactive(this.itemZone, () => this.onItem());
        scene.enable(this.itemZone, false);

        this.setSwitch = scene.createStoveSwitch(1230, 478, () => this.switchStove());

        scene.registerTarget({ type: "rect", x: 1090, y: 535, w: 340, h: 160, r: 16 }, {
            accepts: sel =>
                (sel.kind === "ingredient" && sel.id === "oil" && this.state === "empty") ||
                (sel.kind === "ingredient" && sel.id === "batter" &&
                    this.state === "hot" && this.chopped > 0) ||
                (sel.kind === "tawaItem" && sel.dish === "KANDA BHAJIYA" && this.state === "ready1"),
            ready: () => this.state === "ready1" || this.state === "done"
        });

        this.plate = new Plate(scene, {
            x: 810, y: 449, scale: 0.64,
            dish: "KANDA BHAJIYA",
            label: "BHAJIYA\nPLATE",
            mains: ["KANDA BHAJIYA"],
            sides: ["GREEN CHUTNEY"],
            zones: {
                "KANDA BHAJIYA": { dx: -24, dy: -4, w: 100, h: 70 },
                "GREEN CHUTNEY": { dx: 62, dy: 26, w: 44, h: 44 }
            },
            draw: drawPlateFood
        });
    }

    say(message) {
        this.scene.statusText.setText(message);
    }

    // ---------- Chopping board ----------

    createChoppingBoard() {
        const scene = this.scene;
        this.boardArt = scene.add.graphics();
        this.boardLabel = scene.add.text(BOARD.x, BOARD.y, "CHOPPING\nBOARD", {
            fontSize: "11px", fontStyle: "bold", align: "center",
            color: "#7a5230", fontFamily: "Arial"
        }).setOrigin(0.5);

        this.boardZone = scene.add.rectangle(BOARD.x, BOARD.y, 150, 120, 0xffffff, 0);
        scene.interactive(this.boardZone, () => this.clickBoard());
        this.drawBoard();

        scene.registerTarget({ type: "rect", x: BOARD.x, y: BOARD.y, w: 150, h: 120, r: 10 }, {
            accepts: sel => sel.kind === "ingredient" && sel.id === "wholeonion" &&
                this.chopped + PER_ONION <= BOARD_MAX
        });
    }

    clickBoard() {
        const scene = this.scene;
        const sel = scene.selectedIngredient;

        if (!sel) {
            if (this.chopped === 0) {
                this.say("Select a whole onion, then click the chopping board.");
                return;
            }
            scene.select({
                kind: "chopped",
                name: "CHOPPED ONION",
                card: this.boardZone,
                discard: () => { this.chopped = 0; this.drawBoard(); }
            });
            this.say("Chopped onion selected. Click the bin to throw it away.");
        } else if (sel.card === this.boardZone) {
            scene.clearSelection();
            this.say("Selection cleared.");
        } else if (sel.id === "wholeonion") {
            if (this.chopped + PER_ONION > BOARD_MAX) {
                this.say("There is enough chopped onion on the board.");
            } else {
                this.chopped += PER_ONION;
                scene.clearSelection();
                this.drawBoard();
                this.say(`Chopped! ${this.chopped}/${BATCH} portions on the board.`);
            }
        } else {
            this.say(`${sel.name} doesn't go on the chopping board.`);
        }
    }

    drawBoard() {
        const g = this.boardArt;
        const { x, y } = BOARD;
        g.clear();
        g.fillStyle(0xe9cfa0);
        g.fillRoundedRect(x - 75, y - 60, 150, 120, 10);
        g.lineStyle(2, 0xa96b3c);
        g.strokeRoundedRect(x - 75, y - 60, 150, 120, 10);
        this.boardLabel.setVisible(this.chopped === 0);

        // one small heap per portion
        for (let i = 0; i < this.chopped; i++) {
            const cx = x - 49 + (i % 4) * 33;
            const cy = y - 22 + Math.floor(i / 4) * 44;
            g.fillStyle(0xb0598f);
            for (const [dx, dy] of [[-6, -4], [4, -5], [-2, 5], [7, 4]]) {
                g.fillRoundedRect(cx + dx - 4, cy + dy - 4, 9, 9, 2);
            }
        }
    }

    // ---------- Kadhai actions ----------

    // Something is dropped on the kadhai
    clickKadhai() {
        const sel = this.scene.selectedIngredient;

        if (!sel) {
            this.say("Select something first!");
        } else if (sel.kind === "tawaItem" && sel.dish === "KANDA BHAJIYA") {
            this.flip();
        } else if (sel.kind === "ingredient" && sel.id === "oil") {
            this.addOil();
        } else if (sel.kind === "ingredient" && sel.id === "batter") {
            this.dropPortion();
        } else if (sel.kind === "ingredient") {
            this.say(`${sel.name} doesn't go in the kadhai.`);
        } else {
            this.say(`${sel.name} doesn't go in the kadhai.`);
        }
    }

    addOil() {
        if (this.state !== "empty") {
            this.say("There is already oil in the kadhai.");
        } else {
            this.state = "oil";
            this.scene.clearSelection();
            this.refresh();
            this.say("Oil added. Turn on the stove.");
        }
    }

    switchStove() {
        if (this.state === "empty") {
            this.say("Add oil to the kadhai first.");
        } else if (this.stoveOn) {
            this.say("The stove is already on.");
        } else {
            this.stoveOn = true;
            this.state = "heating";
            this.timer = HEAT;
            this.setSwitch(true);
            this.refresh();
            this.say("Stove on! The oil is heating. Chop onions meanwhile.");
        }
    }

    // Batter stays selected, so every click on the kadhai drops one more portion
    dropPortion() {
        const messages = {
            empty: "Add oil first.",
            oil: "Turn on the stove to heat the oil first.",
            heating: "The oil isn't hot yet.",
            fry1: "The batch is already frying.",
            ready1: "The batch is already frying.",
            fry2: "The batch is already frying.",
            done: "The batch is already cooked."
        };

        if (this.state !== "hot") {
            this.say(messages[this.state]);
        } else if (this.chopped === 0) {
            this.say("No chopped onion left. Chop more with a whole onion.");
        } else {
            this.chopped--;
            this.dropped++;
            this.drawBoard();

            if (this.dropped === BATCH) {
                this.state = "fry1";
                this.timer = FRY_1;
                this.scene.clearSelection();
                this.say(`All ${BATCH} portions are in! The batch is frying.`);
            } else {
                this.say(`Portion ${this.dropped}/${BATCH} dropped. Click the kadhai again for the next.`);
            }
            this.refresh();
        }
    }

    flip() {
        const messages = {
            oil: "Nothing to flip yet.",
            heating: "Nothing to flip yet.",
            hot: "Nothing to flip yet.",
            fry1: "Side 1 is still frying.",
            fry2: "The second side is still frying.",
            done: "Fully fried. Click the plate, or the bin."
        };

        if (this.state === "ready1") {
            this.state = "fry2";
            this.timer = FRY_2;
            this.scene.clearSelection();
            this.refresh();
            this.say("Flipped the whole batch! Frying the other side.");
        } else {
            this.say(messages[this.state]);
        }
    }

    // The kadhai contents are clicked
    onItem() {
        const scene = this.scene;
        const sel = scene.selectedIngredient;

        if (sel?.kind === "ingredient") {
            this.clickKadhai();          // you were carrying an ingredient: it is meant for the kadhai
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

        const cooking = this.dropped > 0;
        scene.select({
            kind: "tawaItem",
            dish: "KANDA BHAJIYA",
            item: "KANDA BHAJIYA",
            ready: () => this.state === "done",
            name: cooking ? "BHAJIYAS" : "OIL",
            card: this.itemZone,
            onPlate: plate => this.plateIt(plate),
            discard: () => this.reset()
        });

        const hints = {
            oil: "Oil selected. Click the bin to throw it away.",
            heating: "Oil is heating. Click the bin to throw it away.",
            hot: cooking
                ? "Bhajiyas are in the oil. Click the bin to throw them away."
                : "The oil is hot. Click the bin to throw it away.",
            fry1: "Side 1 is frying. Click the bin to throw them away.",
            ready1: "Side 1 is done! Click the kadhai to flip the batch, or the bin.",
            fry2: "The other side is frying. Click the bin to throw them away.",
            done: "Ready! Click the bhajiya plate, or the bin."
        };
        this.say(hints[this.state]);
    }

    plateIt(plate) {
        if (this.state !== "done") {
            this.say("The bhajiyas aren't fully fried yet.");
        } else if (plate.has("KANDA BHAJIYA")) {
            this.say("The plate already has bhajiyas. Serve or bin them first.");
        } else {
            this.scene.clearSelection();
            plate.add("KANDA BHAJIYA");
            this.reset();
            this.say(`All bhajiyas are drained onto the plate. ${plate.progress()}`);
        }
    }

    reset() {
        this.state = "empty";
        this.stoveOn = false;
        this.timer = 0;
        this.dropped = 0;
        this.setSwitch(false);
        this.refresh();
    }

    // ---------- Timers (called every frame) ----------

    update(delta) {
        this.bars.clear();
        const total = { heating: HEAT, fry1: FRY_1, fry2: FRY_2 }[this.state];
        if (!total) return;

        this.timer = Math.max(0, this.timer - delta);

        if (this.timer === 0) {
            const next = { heating: "hot", fry1: "ready1", fry2: "done" };
            this.state = next[this.state];
            this.say({
                hot: "The oil is hot! Select besan batter, then click the kadhai to drop portions.",
                ready1: "Side 1 is done! Select the batch and flip it.",
                done: "Bhajiyas are ready!"
            }[this.state]);
            this.refresh();
            return;
        }

        this.bars.fillStyle(0x222222, 0.85);
        this.bars.fillRoundedRect(1010, 467, 160, 12, 5);
        this.bars.fillStyle(0xffb02e);
        this.bars.fillRect(1012, 469, 156 * (1 - this.timer / total), 8);

        const names = { heating: "Heating oil", fry1: "Frying side 1", fry2: "Frying side 2" };
        this.label.setText(`${names[this.state]}: ${Math.ceil(this.timer / 1000)}s`);
    }

    // ---------- Drawing ----------

    refresh() {
        const g = this.food;       // drawn relative to the kadhai centre (1090, 516)
        const st = this.state;
        g.clear();

        const labels = {
            empty: "Empty",
            oil: "Oil added: stove off",
            heating: "Heating oil",
            hot: `Oil hot: ${this.dropped}/${BATCH} dropped`,
            fry1: "Frying side 1",
            ready1: "Side 1 done: flip it",
            fry2: "Frying side 2",
            done: "Bhajiyas: READY"
        };
        this.label.setText(labels[st]);
        this.scene.enable(this.itemZone, st !== "empty");

        if (st === "empty") return;

        const hot = st !== "oil" && st !== "heating";
        g.fillStyle(hot ? 0xf0a21c : 0xe9c25a);
        g.fillEllipse(0, -2, 170, 56);

        const colors = { hot: 0xe9d9a8, fry1: 0xdfa94a, ready1: 0xd98a2e, fry2: 0xc9791f, done: 0xa85a1c };
        if (this.dropped > 0) {
            PIECES.slice(0, this.dropped).forEach(([dx, dy]) => {
                g.fillStyle(0x6b3a14, 0.5);
                g.fillCircle(dx + 1, dy + 3, 10);
                g.fillStyle(colors[st]);
                g.fillCircle(dx, dy, 10);
            });
        }
    }
}