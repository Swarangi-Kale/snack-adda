// A plate on the prep board. Each dish owns one.
// Items on it can be clicked individually (to throw away) or the whole plate
// can be picked up (to serve).

export default class Plate {
    constructor(scene, cfg) {
        this.scene = scene;
        this.cfg = cfg;           // x, y, dish, label, mains, sides, zones, draw
        this.contents = [];
        const k = cfg.scale || 1;     // plates are drawn at 230 x 150, then scaled
        this.art = scene.add.graphics();
        this.art.setPosition(cfg.x, cfg.y);
        this.art.setScale(k);

        this.title = scene.add.text(cfg.x, cfg.y, cfg.label, {
            fontSize: "11px", fontStyle: "bold", align: "center",
            color: "#6b777b", fontFamily: "Arial"
        }).setOrigin(0.5);

        // Whole-plate area first, item areas on top of it
        this.base = scene.add.ellipse(cfg.x, cfg.y, 230 * k, 150 * k, 0xffffff, 0);
        scene.interactive(this.base, () => this.click());

        this.zones = {};
        for (const [name, z] of Object.entries(cfg.zones)) {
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
                    (sel.kind === "tawaItem" && sel.dish === cfg.dish &&
                        !this.has(sel.item) && (!sel.ready || sel.ready())) ||
                    (sel.kind === "ingredient" && cfg.sides.includes(sel.name) &&
                        !this.has(sel.name))
            }
        );

        this.redraw();
    }

    say(message) {
        this.scene.statusText.setText(message);
    }

    has(name) {
        return this.contents.includes(name);
    }

    get missing() {
        return [...this.cfg.mains, ...this.cfg.sides].filter(n => !this.has(n));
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
        } else if (sel.kind === "tawaItem" && sel.dish === this.cfg.dish) {
            sel.onPlate(this);
        } else if (sel.kind === "ingredient" && this.cfg.sides.includes(sel.name)) {
            this.addSide(sel.name);
        } else {
            this.say(`${sel.name} doesn't go on this plate.`);
        }
    }

    // Sides can go on in any order, even before the main food arrives
    addSide(name) {
        if (this.has(name)) {
            this.say(`${name} is already on the plate.`);
        } else {
            this.scene.clearSelection();
            this.add(name);
            this.say(`${name} added. ${this.progress()}`);
        }
    }

    // What the plate still needs, as a status message
    progress() {
        return this.missing.length
            ? `Still needs: ${this.missing.join(", ")}.`
            : "The plate is complete! Click it to pick it up.";
    }

    pickUp() {
        if (this.contents.length === 0) {
            this.say("The plate is empty.");
            return;
        }

        const complete = this.missing.length === 0;
        this.scene.select({
            kind: "plate",
            dish: this.cfg.dish,
            name: this.cfg.label,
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

        this.cfg.draw(g, this.contents, 0, 0);
        this.title.setVisible(this.contents.length === 0);

        for (const [name, zone] of Object.entries(this.zones)) {
            this.scene.enable(zone, this.has(name));
        }
    }
}