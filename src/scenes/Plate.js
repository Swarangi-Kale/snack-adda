// A plate on the prep board. Any plate can hold any dish: the first item placed on it
// decides which dish it is, and everything else must belong to that dish.
// Items on it can be clicked individually (to throw away) or the whole plate
// can be picked up (to serve).

import { DISHES, ITEM_ZONE, ITEM_DISH, SIDE_DISH, drawPlateFood } from "./PlateDishes";

export default class Plate {
    constructor(scene, cfg) {
        this.scene = scene;
        this.cfg = cfg;           // x, y, scale
        this.contents = [];
        const k = cfg.scale || 1;     // plates are drawn at 230 x 150, then scaled
        this.art = scene.add.graphics();
        this.art.setPosition(cfg.x, cfg.y);
        this.art.setScale(k);

        this.title = scene.add.text(cfg.x, cfg.y, "PLATE", {
            fontSize: "11px", fontStyle: "bold", align: "center",
            color: "#6b777b", fontFamily: "Arial"
        }).setOrigin(0.5);

        // Whole-plate area first, item areas on top of it
        this.base = scene.add.ellipse(cfg.x, cfg.y, 230 * k, 150 * k, 0xffffff, 0);
        scene.interactive(this.base, () => this.click());

        // One click area per possible item; only the ones on the plate are switched on
        this.zones = {};
        for (const [name, z] of Object.entries(ITEM_ZONE)) {
            const zone = scene.add.rectangle(
                cfg.x + z.dx * k, cfg.y + z.dy * k,
                Math.max(z.w * k, 28), Math.max(z.h * k, 22), 0xffffff, 0
            );
            scene.interactive(zone, () => this.clickItem(name));
            this.zones[name] = zone;
        }

        // Highlight this plate when the selected thing could go on it right now
        scene.registerTarget(
            { type: "ellipse", x: cfg.x, y: cfg.y, w: 230 * k, h: 150 * k },
            {
                accepts: sel =>
                    (sel.kind === "tawaItem" && this.fits(sel.dish) &&
                        !this.has(sel.item) && (!sel.ready || sel.ready())) ||
                    (sel.kind === "ingredient" && SIDE_DISH[sel.name] !== undefined &&
                        this.fits(SIDE_DISH[sel.name]) && !this.has(sel.name))
            }
        );

        this.redraw();
    }

    say(message) {
        this.scene.statusText.setText(message);
    }

    // The dish this plate holds, decided by whatever is on it. null when empty.
    get dish() {
        return this.contents.length ? ITEM_DISH[this.contents[0]] : null;
    }

    // Can an item of this dish go on this plate? (empty plates take anything)
    fits(dish) {
        return this.dish === null || this.dish === dish;
    }

    has(name) {
        return this.contents.includes(name);
    }

    get missing() {
        const d = DISHES[this.dish];
        if (!d) return [];
        return [...d.mains, ...d.sides].filter(n => !this.has(n));
    }

    // What the plate still needs, as a status message
    progress() {
        return this.missing.length
            ? `Still needs: ${this.missing.join(", ")}.`
            : "The plate is complete! Click it to pick it up.";
    }

    add(name) {
        this.contents.push(name);
        this.redraw();
    }

    remove(name) {
        this.contents.splice(this.contents.indexOf(name), 1);
        this.redraw();
    }

    clear() {
        this.contents = [];
        this.redraw();
    }

    // Click on the plate itself
    click() {
        const scene = this.scene;
        const sel = scene.selectedIngredient;

        if (!sel) {
            this.pickUp();
        } else if (sel.card === this.base) {
            scene.clearSelection();
            this.say("Selection cleared.");
        } else if (sel.kind === "tawaItem") {
            if (this.fits(sel.dish)) {
                sel.onPlate(this);
            } else {
                this.say(`This plate already has ${this.dish}. Use another plate.`);
            }
        } else if (sel.kind === "ingredient" && SIDE_DISH[sel.name] !== undefined) {
            this.addSide(sel.name);
        } else {
            this.say(`${sel.name} doesn't go on a plate.`);
        }
    }

    // Sides can go on in any order, even before the main food arrives
    addSide(name) {
        if (this.has(name)) {
            this.say(`${name} is already on the plate.`);
        } else if (!this.fits(SIDE_DISH[name])) {
            this.say(`${name} goes with ${SIDE_DISH[name]}, but this plate has ${this.dish}. Use another plate.`);
        } else {
            this.scene.clearSelection();
            this.add(name);
            this.say(`${name} added. ${this.progress()}`);
        }
    }

    pickUp() {
        if (this.contents.length === 0) {
            this.say("The plate is empty.");
            return;
        }

        const complete = this.missing.length === 0;
        this.scene.select({
            kind: "plate",
            dish: this.dish,
            name: `${this.dish} PLATE`,
            card: this.base,
            complete,
            finish: () => this.clear(),
            discard: () => this.clear()
        });

        this.say(complete
            ? "Now click the serving counter, or the bin."
            : `Still needs: ${this.missing.join(", ")}. Add them, or click the bin to throw the plate away.`);
    }

    // Click on one thing that is on the plate
    clickItem(name) {
        const scene = this.scene;
        const sel = scene.selectedIngredient;

        if (sel && (sel.kind === "tawaItem" || sel.kind === "ingredient")) {
            this.click();            // you were carrying something: it is meant for the plate
            return;
        }
        if (sel?.card === this.zones[name]) {
            scene.clearSelection();
            this.say("Selection cleared.");
            return;
        }

        scene.select({
            kind: "plateItem",
            name,
            card: this.zones[name],
            discard: () => this.remove(name)
        });
        this.say(`${name} selected. Click the bin to throw it away.`);
    }

    redraw() {
        const g = this.art;
        g.clear();
        g.fillStyle(0xe8ecee);
        g.fillEllipse(0, 0, 230, 150);
        g.lineStyle(4, 0x9aa3a7);
        g.strokeEllipse(0, 0, 196, 122);

        drawPlateFood(g, this.contents, 0, 0);
        this.title.setVisible(this.contents.length === 0);

        for (const [name, zone] of Object.entries(this.zones)) {
            this.scene.enable(zone, this.has(name));
        }
    }
}