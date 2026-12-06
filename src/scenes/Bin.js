// The bin. Select anything you've used, then click here to throw it away.

export default class Bin {
    constructor(scene) {
        this.scene = scene;
        const g = scene.add.graphics();

        g.fillStyle(0xe5b77d);
        g.fillRoundedRect(955, 636, 135, 138, 15);
        g.lineStyle(3, 0xa96b3c);
        g.strokeRoundedRect(955, 636, 135, 138, 15);

        g.fillStyle(0x6f777b);
        g.fillRoundedRect(995, 683, 54, 62, 8);
        g.lineStyle(3, 0x4d5558);
        for (const dx of [-12, 0, 12]) {
            g.lineBetween(1022 + dx, 692, 1022 + dx, 736);
        }
        g.fillStyle(0x8f989c);
        g.fillRoundedRect(988, 671, 68, 12, 5);
        g.fillRoundedRect(1011, 663, 22, 9, 3);

        scene.add.text(1022, 758, "BIN", {
            fontSize: "14px", fontStyle: "bold",
            color: "#713e26", fontFamily: "Arial"
        }).setOrigin(0.5);

        scene.add.text(1022, 648, "THROW AWAY", {
            fontSize: "11px", color: "#96613c", fontFamily: "Arial"
        }).setOrigin(0.5);

        const zone = scene.add.rectangle(1022, 705, 135, 138, 0xffffff, 0);
        scene.interactive(zone, () => this.click());
    }

    click() {
        const scene = this.scene;
        const sel = scene.selectedIngredient;
        const say = m => scene.statusText.setText(m);

        if (!sel) {
            say("Select something you've used first, then click the bin.");
        } else if (!sel.discard) {
            scene.clearSelection();
            say(`${sel.name} is still in the tray. Nothing to throw away.`);
        } else {
            const name = sel.name;
            sel.discard();
            scene.clearSelection();
            say(`${name} thrown away.`);
        }
    }
}