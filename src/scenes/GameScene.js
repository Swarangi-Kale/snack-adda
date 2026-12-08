import Phaser from "phaser";
import PavBhaji from "./PavBhaji";
import Paratha from "./Paratha";
import Sandwich from "./Sandwich";
import Bhajiya from "./Bhajiya";
import Counter from "./Counter";
import Bin from "./Bin";
import Plate from "./Plate";
import Customers from "./Customers";
import { drawDishIcon } from "./DishIcons";
import { RECIPES } from "./Recipes";

const DAY_LENGTH = 180000; // ms. 3-minute test day; raise it later

export default class GameScene extends Phaser.Scene {
    constructor() {
        super("GameScene");
    }

    create() {
        this.selectedIngredient = null;
        this.stationContents = {};
        this.stationFood = {};
        this.stationLabel = {};

        // Day and money state (read by Customers.js too)
        this.money = 0;
        this.tipTotal = 0;
        this.servedCount = 0;
        this.lostCount = 0;
        this.dayLeft = DAY_LENGTH;
        this.closing = false;   // true after the clock hits 0: no new arrivals
        this.dayOver = false;   // true once the last customer is resolved
        this.targets = [];      // drop zones and ready rings (see registerTarget)
        this.recipesOpen = false;

        this.drawEnvironment();
        this.drawHeader();
        this.drawKitchen();
        this.drawPreparationArea();
        this.drawStatus();
        this.drawHud();
        this.pavBhaji = new PavBhaji(this);
        this.paratha = new Paratha(this);
        this.sandwich = new Sandwich(this);
        this.bhajiya = new Bhajiya(this);

        // Four identical plates on the board. Any of them can hold any dish.
        this.plates = [[470, 347], [470, 449], [810, 347], [810, 449]]
            .map(([x, y]) => new Plate(this, { x, y, scale: 0.64 }));

        this.counter = new Counter(this);
        this.customers = new Customers(this);
        this.hintLayer = this.add.graphics().setDepth(30);   // rings and highlights on top

    }

    update(time, delta) {
        if (this.dayOver || this.recipesOpen) return;

        // rawDelta = real elapsed ms, so timers stay accurate on slow frames
        const dt = this.game.loop.rawDelta;
        this.pavBhaji.update(dt);
        this.paratha.update(dt);
        this.sandwich.update(dt);
        this.bhajiya.update(dt);
        this.customers.update(dt);

        if (!this.closing) {
            this.dayLeft -= dt;
            if (this.dayLeft <= 0) {
                this.dayLeft = 0;
                this.closing = true;
                this.statusText.setText(
                    "Closing time! Serve the customers still waiting."
                );
            }
        } else if (this.customers.isEmpty()) {
            this.endDay();   // everyone served or gone
        }

        this.updateHud();
        this.drawHints(time);
    }

    // =========================================
    // MONEY, DAY CLOCK AND END-OF-DAY SCREEN
    // =========================================

    drawHud() {
        const g = this.add.graphics();

        // Two panels flanking the signboard, same style as the sign
        for (const x of [30, 860]) {
            g.fillStyle(0x78301f);
            g.fillRoundedRect(x, 6, 390, 52, 10);
            g.lineStyle(3, 0xf3bd68);
            g.strokeRoundedRect(x, 6, 390, 52, 10);
        }

        const big = {
            fontSize: "24px", fontStyle: "bold",
            color: "#fff0ce", fontFamily: "Arial"
        };
        this.moneyText = this.add.text(48, 32, "", big).setOrigin(0, 0.5);
        this.countText = this.add.text(402, 32, "", {
            ...big, fontSize: "15px"
        }).setOrigin(1, 0.5);
        this.clockText = this.add.text(1055, 32, "", big).setOrigin(0.5);

        // "?" opens the recipe card
        const help = this.add.graphics();
        help.fillStyle(0xf3bd68);
        help.fillCircle(1218, 32, 17);
        this.add.text(1218, 32, "?", {
            fontSize: "22px", fontStyle: "bold",
            color: "#78301f", fontFamily: "Arial"
        }).setOrigin(0.5);
        this.interactive(this.add.circle(1218, 32, 17, 0xffffff, 0), () => this.toggleRecipes())
            .on("pointerover", () => this.statusText?.setText(
                "Recipes. The day is paused while they are open."));

        this.updateHud();
    }

    updateHud() {
        this.moneyText.setText(`₹ ${this.money}`);
        this.countText.setText(
            `Served ${this.servedCount}  ·  Lost ${this.lostCount}`
        );

        if (this.closing) {
            this.clockText.setText("CLOSING");
            this.clockText.setColor("#ff8a6b");
        } else {
            const s = Math.ceil(this.dayLeft / 1000);
            const m = Math.floor(s / 60);
            this.clockText.setText(`${m}:${String(s % 60).padStart(2, "0")}`);
            this.clockText.setColor(s <= 30 ? "#ff8a6b" : "#fff0ce");
        }
    }

    // Called by Customers when a complete order is served
    addMoney(price, tip, x) {
        this.money += price + tip;
        this.tipTotal += tip;
        this.servedCount++;

        const label = tip > 0 ? `+₹${price}  +₹${tip} tip` : `+₹${price}`;
        const pop = this.add.text(x, 165, label, {
            fontSize: "22px", fontStyle: "bold", fontFamily: "Arial",
            color: "#fff0ce", stroke: "#2b1a10", strokeThickness: 5
        }).setOrigin(0.5).setDepth(50);

        this.tweens.add({
            targets: pop, y: 105, alpha: 0, duration: 1500,
            onComplete: () => pop.destroy()
        });
    }

    endDay() {
        this.dayOver = true;
        this.clearSelection();
        this.hintLayer.clear();
        this.updateHud();

        // Full-screen dim. Being interactive and on top, it also blocks
        // clicks from reaching the stall underneath.
        this.add.rectangle(640, 400, 1280, 800, 0x000000, 0.65)
            .setDepth(100).setInteractive();

        const g = this.add.graphics().setDepth(101);
        g.fillStyle(0xfff8ea);
        g.fillRoundedRect(440, 190, 400, 420, 20);
        g.lineStyle(5, 0x78301f);
        g.strokeRoundedRect(440, 190, 400, 420, 20);

        const text = (y, str, size, color = "#5a2f1c") =>
            this.add.text(640, y, str, {
                fontSize: size, fontStyle: "bold",
                color, fontFamily: "Arial", align: "center"
            }).setOrigin(0.5).setDepth(102);

        text(240, "DAY COMPLETE", "32px", "#78301f");
        text(325, `₹ ${this.money}`, "56px", "#287a43");
        text(375, "earned today", "16px");
        text(430, `Customers served: ${this.servedCount}`, "20px");
        text(465, `Customers lost: ${this.lostCount}`, "20px");
        text(500, `Tips: ₹${this.tipTotal}`, "20px");

        g.fillStyle(0xb8392b);
        g.fillRoundedRect(540, 540, 200, 46, 12);
        text(563, "PLAY AGAIN", "20px", "#fff0ce");

        this.add.rectangle(640, 563, 200, 46, 0xffffff, 0)
            .setDepth(103)
            .setInteractive({ useHandCursor: true })
            .on("pointerdown", () => this.scene.restart());
    }

    // =========================================
    // HINTS: ready rings and valid drop targets
    // =========================================

    // Every place that can receive something registers itself here.
    //   shape:   { type: "rect" | "ellipse", x, y, w, h, r? }  (x, y = centre)
    //   accepts: (selected) => true if that selection could go here right now
    //   ready:   () => true while food here is waiting for the player
    // The rule lives next to the code that handles the click, so they stay in step.
    registerTarget(shape, { accepts, ready } = {}) {
        this.targets.push({ shape, accepts, ready });
    }

    drawHints(time) {
        const g = this.hintLayer;
        const sel = this.selectedIngredient;
        const pulse = 0.5 + 0.5 * Math.sin(time / 230);
        g.clear();

        for (const t of this.targets) {
            if (t.ready?.()) {
                this.outline(g, t.shape, 0x3ddc6b, 0.45 + 0.45 * pulse, 6, 0);
            }
            if (sel && t.accepts?.(sel)) {
                this.outline(g, t.shape, 0xffe14a, 0.55 + 0.4 * pulse, 4, 5);
            }
        }
    }

    outline(g, s, color, alpha, width, pad) {
        g.fillStyle(color, alpha * 0.12);
        g.lineStyle(width, color, alpha);

        if (s.type === "ellipse") {
            g.fillEllipse(s.x, s.y, s.w + 2 * pad, s.h + 2 * pad);
            g.strokeEllipse(s.x, s.y, s.w + 2 * pad, s.h + 2 * pad);
        } else {
            const x = s.x - s.w / 2 - pad;
            const y = s.y - s.h / 2 - pad;
            const r = (s.r ?? 10) + pad;
            g.fillRoundedRect(x, y, s.w + 2 * pad, s.h + 2 * pad, r);
            g.strokeRoundedRect(x, y, s.w + 2 * pad, s.h + 2 * pad, r);
        }
    }

    // =========================================
    // RECIPE CARD
    // =========================================

    toggleRecipes() {
        if (this.recipesOpen) this.closeRecipes();
        else this.openRecipes();
    }

    // Opening the card pauses the day (update() returns early while it is open)
    openRecipes() {
        if (this.dayOver || this.recipesOpen) return;
        this.recipesOpen = true;

        const layer = this.add.container(0, 0).setDepth(90);
        this.recipeLayer = layer;

        const text = (x, y, str, style) => {
            const t = this.add.text(x, y, str, { fontFamily: "Arial", ...style });
            layer.add(t);
            return t;
        };

        // Dim background. Being interactive, it also blocks clicks on the stall.
        const dim = this.add.rectangle(640, 400, 1280, 800, 0x000000, 0.7)
            .setInteractive()
            .on("pointerdown", () => this.closeRecipes());
        layer.add(dim);

        const g = this.add.graphics();
        layer.add(g);
        g.fillStyle(0xfff3d6);
        g.fillRoundedRect(40, 110, 1200, 560, 20);
        g.lineStyle(5, 0x78301f);
        g.strokeRoundedRect(40, 110, 1200, 560, 20);

        text(640, 148, "Recipes", {
            fontSize: "34px", fontStyle: "bold", color: "#78301f"
        }).setOrigin(0.5);

        RECIPES.forEach((r, i) => {
            const x = 66 + i * 232, y = 190, w = 220;

            g.fillStyle(0xffffff, 0.75);
            g.fillRoundedRect(x, y, w, 400, 12);
            g.fillStyle(r.accent);
            g.fillRoundedRect(x, y, w, 60, { tl: 12, tr: 12, bl: 0, br: 0 });

            const icon = this.add.graphics();
            icon.setPosition(x + 40, y + 30);
            drawDishIcon(icon, r.dish);
            layer.add(icon);

            text(x + 78, y + 30, r.title, {
                fontSize: "17px", fontStyle: "bold", color: "#fff6e5",
                wordWrap: { width: 134 }
            }).setOrigin(0, 0.5);

            let cy = y + 76;
            r.steps.forEach((step, n) => {
                const t = text(x + 14, cy, `${n + 1}. ${step}`, {
                    fontSize: "13px", color: "#4a2614", lineSpacing: 2,
                    wordWrap: { width: w - 28 }
                });
                cy += t.height + 10;
            });
        });

        text(640, 636, "Click anywhere to close. The day is paused while recipes are open.", {
            fontSize: "14px", color: "#78301f"
        }).setOrigin(0.5);
    }

    closeRecipes() {
        this.recipeLayer?.destroy();
        this.recipeLayer = null;
        this.recipesOpen = false;
    }

    // =========================================
    // BACKGROUND AND STALL ENVIRONMENT
    // =========================================

    drawEnvironment() {
        const g = this.add.graphics();

        // Sky/wall behind the customers
        g.fillGradientStyle(0xffe3b3, 0xffe3b3, 0xf2bd80, 0xf2bd80, 1);
        g.fillRect(0, 0, 1280, 205);

        // Awning with scalloped edge
        for (let i = 0; i < 16; i++) {
            g.fillStyle(i % 2 ? 0xffe2ad : 0xb8392b);
            g.fillRect(i * 80, 0, 80, 34);
            g.slice(i * 80 + 40, 34, 40, 0, Math.PI, false);
            g.fillPath();
        }

        // Teal tiled kitchen wall
        g.fillStyle(0x2f7f7a);
        g.fillRect(0, 205, 1280, 415);
        for (let x = 0; x < 1280; x += 64) {
            for (let y = 205; y < 620; y += 45) {
                g.fillStyle((x / 64 + (y - 205) / 45) % 2 ? 0x358a84 : 0x2f7f7a);
                g.fillRoundedRect(x + 2, y + 2, 60, 41, 6);
            }
        }

        // Wooden counter at the bottom
        g.fillStyle(0x8c4a29);
        g.fillRect(0, 620, 1280, 180);
        g.fillStyle(0xd38b4e);
        g.fillRect(0, 620, 1280, 8);
    }

    // =========================================
    // SIGNBOARD
    // =========================================

    drawHeader() {
        const g = this.add.graphics();

        g.fillStyle(0x78301f);
        g.fillRoundedRect(450, 6, 380, 52, 10);
        g.lineStyle(3, 0xf3bd68);
        g.strokeRoundedRect(450, 6, 380, 52, 10);

        this.add.text(640, 32, "THE SNACK ADDA", {
            fontSize: "30px", fontStyle: "bold",
            color: "#fff0ce", fontFamily: "Arial"
        }).setOrigin(0.5);
    }

    // =========================================
    // KITCHEN
    // =========================================

    drawKitchen() {
        this.drawServingCounter();
        this.drawPrepBoard();

        this.createStation(190, 365, "PAV BHAJI TAWA", "pav-bhaji");
        this.createStation(190, 535, "PARATHA TAWA", "paratha");
        this.createStation(1090, 365, "SANDWICH GRILL", "sandwich");
        this.createStation(1090, 535, "KADHAI", "bhajiya");
    }

    drawServingCounter() {
        const g = this.add.graphics();

        g.fillStyle(0xd38b4e);
        g.fillRoundedRect(20, 206, 1240, 66, 10);
        g.fillStyle(0xf2d3a5);
        g.fillRoundedRect(28, 212, 1224, 48, 8);

        this.add.text(105, 236, "SERVING\nCOUNTER", {
            fontSize: "14px", fontStyle: "bold", align: "center",
            color: "#713e26", fontFamily: "Arial"
        }).setOrigin(0.5);

        // A finished plate can be put down anywhere on the strip
        this.registerTarget(
            { type: "rect", x: 640, y: 239, w: 1240, h: 66, r: 10 },
            { accepts: sel => sel.kind === "plate" && sel.complete }
        );
    }

    drawPrepBoard() {
        const g = this.add.graphics();

        g.fillStyle(0x000000, 0.2);
        g.fillRoundedRect(386, 291, 520, 324, 18);
        g.fillStyle(0xc98a4b);
        g.fillRoundedRect(380, 285, 520, 324, 18);

        this.add.text(640, 592, "PREP AND PLATING BOARD", {
            fontSize: "13px", fontStyle: "bold",
            color: "#4a2614", fontFamily: "Arial"
        }).setOrigin(0.5);
    }

    createStation(x, y, name, stationId) {
        const g = this.add.graphics();

        // Station base
        g.fillStyle(0x000000, 0.2);
        g.fillRoundedRect(x - 164, y - 74, 340, 160, 16);
        g.fillStyle(0xc9d1d3);
        g.fillRoundedRect(x - 170, y - 80, 340, 160, 16);

        // Empty cooking surface
        if (stationId === "pav-bhaji" || stationId === "paratha") {
            g.fillStyle(0x1f2224);
            g.fillEllipse(x, y - 13, 260, 100);
            g.fillStyle(0x3a3f43);
            g.fillEllipse(x, y - 19, 244, 88);
        }
        else if (stationId === "bhajiya") {
            g.lineStyle(7, 0x2b2f31);
            g.strokeCircle(x - 112, y - 18, 13);
            g.strokeCircle(x + 112, y - 18, 13);
            g.fillStyle(0x2b2f31);
            g.fillEllipse(x, y - 18, 214, 94);
            g.fillStyle(0x4c5256);
            g.fillEllipse(x, y - 20, 188, 72);
        }
        else if (stationId === "sandwich") {
            g.fillStyle(0x1f2224);
            g.fillRoundedRect(x - 110, y - 66, 220, 94, 14);
            g.lineStyle(3, 0x565c61);
            for (let dx = -88; dx <= 88; dx += 22) {
                g.lineBetween(x + dx, y - 58, x + dx, y + 20);
            }
        }

        // Food on this station, redrawn whenever its contents change
        this.stationContents[stationId] = [];
        const food = this.add.graphics();
        food.setPosition(x, y - 19);
        this.stationFood[stationId] = food;

        // Name plate
        g.fillStyle(0x5a2a18);
        g.fillRoundedRect(x - 160, y + 34, 320, 40, 8);

        this.add.text(x, y + 45, name, {
            fontSize: "14px", fontStyle: "bold",
            color: "#fff6e5", fontFamily: "Arial"
        }).setOrigin(0.5);

        const contentsText = this.add.text(x, y + 63, "Empty", {
            fontSize: "11px", color: "#ffe2b5", fontFamily: "Arial"
        }).setOrigin(0.5);
        this.stationLabel[stationId] = contentsText;

        // Invisible interactive region over the station
        const hitArea = this.add.rectangle(x, y, 340, 160, 0xffffff, 0);
        hitArea.setInteractive({ useHandCursor: true });

        hitArea.on("pointerdown", () => {
            this.handleStationClick(stationId, name, contentsText);
        });

        hitArea.on("pointerover", () => {
            this.statusText?.setText(`${name} selected area`);
        });

        hitArea.on("pointerout", () => {
            this.statusText?.setText(
                this.selectedIngredient
                    ? `${this.selectedIngredient.name} selected. Choose a station.`
                    : "Select an ingredient to get started."
            );
        });
    }

    // =========================================
    // INGREDIENT TRAY, BIN AND CHAI KETTLE
    // =========================================

    drawPreparationArea() {
        const g = this.add.graphics();

        g.fillStyle(0xf2d3a5);
        g.fillRoundedRect(20, 636, 920, 138, 15);
        g.lineStyle(3, 0xa96b3c);
        g.strokeRoundedRect(20, 636, 920, 138, 15);

        // Grouped by type so ingredients are easy to find. Each group fills
        // two-row columns, left to right, on its own tinted shelf.
        const both = ["pav-bhaji", "paratha"];
        const TRAY = [
            { tint: 0xf4d77a, items: [                        // fats and dairy
                ["BUTTER", "butter", both], ["OIL", "oil", []], ["CHEESE", "cheese", []]] },
            { tint: 0x9cc87a, items: [                        // vegetables
                ["WHOLE ONION", "wholeonion", []], ["CHOPPED ONION", "onion", []],
                ["POTATO SLICES", "potato", []], ["TOMATO", "tomato", []],
                ["CUCUMBER", "cucumber", []]] },
            { tint: 0xd9a05b, items: [                        // bread and dough
                ["PAV", "pav", ["pav-bhaji"]], ["BREAD", "bread", []],
                ["DOUGH BALL", "dough", []]] },
            { tint: 0xe0845a, items: [                        // ready-made mixes
                ["PREPARED BHAJI", "bhaji", ["pav-bhaji"]], ["POTATO FILLING", "filling", []],
                ["BESAN BATTER", "batter", []]] }
        ];
        const CARD_W = 90, STEP = 94, GAP = 106;
        let x = 86;                                         // centre of the first column

        TRAY.forEach(group => {
            const cols = Math.ceil(group.items.length / 2);
            const left = x - CARD_W / 2 - 4;
            const right = x + (cols - 1) * STEP + CARD_W / 2 + 4;

            g.fillStyle(group.tint, 0.4);
            g.fillRoundedRect(left, 643, right - left, 128, 10);

            group.items.forEach(([name, id, stations], i) => {
                this.createIngredient(x + Math.floor(i / 2) * STEP, i % 2 ? 740 : 677,
                    name, id, stations, { w: CARD_W });
            });
            x += (cols - 1) * STEP + GAP;
        });

        // Plating sides sit on the prep board, around the chopping board
        [["LEMON", "lemon", 595, 322], ["GREEN CHUTNEY", "chutney", 685, 322],
         ["CURD", "curd", 595, 525], ["PICKLE", "pickle", 685, 525]]
            .forEach(([name, id, sx, sy]) => {
                this.createIngredient(sx, sy, name, id, [], { w: 86, h: 50 });
            });

        new Bin(this);

        // Chai kettle: click it to pour a glass onto the serving counter
        g.fillStyle(0xe5b77d);
        g.fillRoundedRect(1105, 636, 155, 138, 15);
        g.strokeRoundedRect(1105, 636, 155, 138, 15);

        g.lineStyle(6, 0x6f777b);
        g.strokeCircle(1182, 685, 28);
        g.fillStyle(0xaeb7bb);
        g.fillTriangle(1148, 705, 1120, 675, 1155, 685);
        g.fillStyle(0xd5dcdf);
        g.fillEllipse(1182, 708, 82, 60);
        g.fillStyle(0xb8392b);
        g.fillCircle(1182, 676, 8);

        this.add.text(1182, 755, "CHAI KETTLE", {
            fontSize: "14px", fontStyle: "bold",
            color: "#713e26", fontFamily: "Arial"
        }).setOrigin(0.5);

        const kettle = this.add.rectangle(1182, 705, 155, 138, 0xffffff, 0);
        this.interactive(kettle, () => this.pourChai());
    }

    pourChai() {
        if (this.selectedIngredient) {
            this.statusText.setText(
                "Put down what you're holding (click it again), then click the kettle."
            );
        } else if (this.counter.add("CHAI")) {
            this.statusText.setText("Chai poured. Pick the glass up from the serving counter.");
        } else {
            this.statusText.setText("The serving counter is full. Serve something first.");
        }
    }

    // =========================================
    // INGREDIENT OBJECTS
    // =========================================

    // size: optional { w, h } for a smaller card (default 96 x 58). Icon and text scale with width.
    createIngredient(x, y, name, ingredientId, allowedStations, size = {}) {
        const w = size.w ?? 96, h = size.h ?? 58, k = w / 96;
        const g = this.add.graphics();

        g.fillStyle(0xfff5df);
        g.fillRoundedRect(x - w / 2, y - h / 2, w, h, 10);
        g.lineStyle(3, 0xb77b46);
        g.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 10);

        const icon = this.add.graphics();
        icon.setPosition(x - 26 * k, y);
        icon.setScale(0.8 * k);
        this.drawIngredientIcon(icon, ingredientId);

        this.add.text(x + 18 * k, y, name, {
            fontSize: "9px", fontStyle: "bold", fontFamily: "Arial",
            color: "#704328", align: "center", wordWrap: { width: 56 * k }
        }).setOrigin(0.5);

        const zone = this.add.rectangle(x, y, w, h, 0xffffff, 0);

        this.interactive(zone, () => {
            if (this.selectedIngredient?.card === zone) {
                this.clearSelection();
                this.statusText.setText("Ingredient selection cleared.");
                return;
            }

            this.select({
                kind: "ingredient",
                id: ingredientId,
                name,
                allowedStations,
                card: zone
            });
            this.statusText.setText(`${name} selected. Now click where it goes.`);
        });

        zone.on("pointerover", () => {
            this.statusText?.setText(`Select ${name}`);
        });

        zone.on("pointerout", () => {
            this.statusText?.setText(
                this.selectedIngredient
                    ? `${this.selectedIngredient.name} selected.`
                    : "Select an ingredient to get started."
            );
        });
    }

    // Icons are drawn around (0, 0)
    drawIngredientIcon(g, id) {
        if (id === "butter") {
            g.fillStyle(0xf2bd36);
            g.fillRoundedRect(-20, -10, 40, 24, 5);
            g.fillStyle(0xffdf79);
            g.fillRect(-14, -10, 28, 7);
        } else if (id === "bhaji") {
            g.fillStyle(0xc4471f);
            g.fillEllipse(0, 2, 50, 28);
            g.fillStyle(0xe8692c);
            g.fillEllipse(0, -2, 38, 17);
        } else if (id === "pav") {
            g.fillStyle(0xd9a05b);
            g.fillRoundedRect(-19, -13, 38, 28, 8);
            g.fillStyle(0xf3d49c);
            g.fillRoundedRect(-14, -10, 28, 20, 5);
        } else if (id === "lemon") {
            g.fillStyle(0xf4d03f);
            g.fillEllipse(0, 1, 38, 26);
            g.fillStyle(0xd4aa1a);
            g.fillCircle(-17, 1, 2);
            g.fillCircle(17, 1, 2);
        } else if (id === "onion") {
            g.fillStyle(0xb0598f);
            for (const [dx, dy] of [[-12, 0], [0, -8], [10, 2], [-2, 9], [-10, -10]]) {
                g.fillRoundedRect(dx - 5, dy - 5, 11, 11, 3);
            }
        } else if (id === "dough") {
            g.fillStyle(0xf3e3bd);
            g.fillCircle(0, 0, 16);
            g.lineStyle(2, 0xcdb47c);
            g.strokeCircle(0, 0, 16);
        } else if (id === "filling") {
            g.fillStyle(0xe6c050);
            g.fillEllipse(0, 3, 44, 24);
            g.fillStyle(0xc79a2d);
            for (const [dx, dy] of [[-10, 2], [2, -3], [11, 5], [-2, 8]]) {
                g.fillCircle(dx, dy, 3);
            }
        } else if (id === "curd") {
            g.fillStyle(0x9a6a45);
            g.fillEllipse(0, 4, 42, 24);
            g.fillStyle(0xfffaf0);
            g.fillEllipse(0, 0, 34, 14);
        } else if (id === "bread") {
            g.fillStyle(0xd9a05b);
            g.fillRoundedRect(-18, -14, 28, 26, 6);
            g.fillStyle(0xf3d49c);
            g.fillRoundedRect(-14, -10, 20, 18, 4);
            g.fillStyle(0xd9a05b);
            g.fillRoundedRect(-6, -8, 28, 26, 6);
            g.fillStyle(0xf3d49c);
            g.fillRoundedRect(-2, -4, 20, 18, 4);
        } else if (id === "chutney") {
            g.fillStyle(0x9a6a45);
            g.fillEllipse(0, 4, 42, 24);
            g.fillStyle(0x6bb04a);
            g.fillEllipse(0, 0, 34, 14);
        } else if (id === "potato") {
            for (const [dx, dy] of [[-10, -2], [6, -6], [8, 8]]) {
                g.fillStyle(0xb59a5c);
                g.fillEllipse(dx, dy, 20, 15);
                g.fillStyle(0xe6cf9a);
                g.fillEllipse(dx, dy, 16, 11);
            }
        } else if (id === "tomato") {
            g.fillStyle(0xd9432c);
            g.fillCircle(0, 2, 14);
            g.fillStyle(0x4f9a3d);
            g.fillTriangle(-6, -11, 6, -11, 0, -4);
        } else if (id === "cucumber") {
            for (const [dx, dy] of [[-10, 0], [8, -4], [6, 10]]) {
                g.fillStyle(0x4f8a2f);
                g.fillCircle(dx, dy, 11);
                g.fillStyle(0x9bd36b);
                g.fillCircle(dx, dy, 8);
            }
        } else if (id === "cheese") {
            g.fillStyle(0xffd23f);
            g.fillTriangle(-18, 12, 18, 12, 18, -10);
            g.fillStyle(0xe0a91e);
            g.fillCircle(8, 6, 3);
            g.fillCircle(0, 9, 2);
        } else if (id === "oil") {
            g.fillStyle(0xe9a82f);
            g.fillRoundedRect(-10, -6, 20, 22, 5);
            g.fillStyle(0xc98a22);
            g.fillRect(-4, -14, 8, 9);
            g.fillStyle(0x4c5256);
            g.fillRect(-5, -17, 10, 4);
        } else if (id === "wholeonion") {
            g.fillStyle(0xb0598f);
            g.fillCircle(0, 4, 13);
            g.fillStyle(0x8a3f6d);
            g.fillTriangle(-4, -6, 4, -6, 0, -14);
        } else if (id === "batter") {
            g.fillStyle(0x9a6a45);
            g.fillEllipse(0, 4, 42, 24);
            g.fillStyle(0xf0dc9a);
            g.fillEllipse(0, 0, 34, 14);
        } else if (id === "pickle") {
            g.fillStyle(0xa2321c);
            for (const [dx, dy] of [[-10, 2], [6, -4], [10, 8]]) {
                g.fillEllipse(dx, dy, 18, 12);
            }
            g.fillStyle(0x5c9e3f);
            g.fillCircle(-2, 8, 4);
        }
    }

    // =========================================
    // SHARED HELPERS
    // =========================================

    // One thing can be selected at a time. "card" is the clickable area that gets the green outline.
    select(obj) {
        this.clearSelection();
        this.selectedIngredient = obj;
        obj.card.setStrokeStyle(4, 0x287a43);
    }

    clearSelection() {
        this.selectedIngredient?.card.setStrokeStyle(0);
        this.selectedIngredient = null;
    }

    interactive(obj, onClick) {
        obj.setInteractive({ useHandCursor: true });
        obj.on("pointerdown", onClick);
        return obj;
    }

    enable(obj, on) {
        obj.input.enabled = on;
    }

    // Returns a function: call it with true/false to light or dim the switch
    createStoveSwitch(x, y, onClick) {
        const art = this.add.graphics();
        const text = this.add.text(x, y, "", {
            fontSize: "12px", fontStyle: "bold",
            color: "#ffffff", fontFamily: "Arial"
        }).setOrigin(0.5);

        const draw = on => {
            art.clear();
            art.fillStyle(on ? 0xe8542c : 0x5f6568);
            art.fillCircle(x, y, 22);
            text.setText(on ? "ON" : "OFF");
        };

        this.interactive(this.add.circle(x, y, 22, 0xffffff, 0), onClick);
        draw(false);
        return draw;
    }

    // =========================================
    // STATION INTERACTION
    // =========================================

    handleStationClick(stationId, stationName, contentsText) {
        if (stationId === "pav-bhaji") {
            this.pavBhaji.clickTawa();
        } else if (stationId === "paratha") {
            this.paratha.clickTawa();
        } else if (stationId === "sandwich") {
            this.sandwich.clickGrill();
        } else {
            this.bhajiya.clickKadhai();
        }
    }

    // =========================================
    // STATUS MESSAGE
    // =========================================

    drawStatus() {
        this.statusText = this.add.text(
            640, 788,
            "Welcome to The Snack Adda! Select an ingredient to get started.",
            {
                fontSize: "14px",
                fontStyle: "bold",
                color: "#fff0ce",
                fontFamily: "Arial"
            }
        ).setOrigin(0.5);
    }
}