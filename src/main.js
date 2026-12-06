
import Phaser from "phaser";
import GameScene from "./scenes/GameScene";
import "./style.css";

const config = {
    type: Phaser.AUTO,

    width: 1280,
    height: 800,

    parent: "game-container",

    backgroundColor: "#ffecd0",

    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },

    scene: [GameScene]
};

new Phaser.Game(config);
