import { initializeModels, reconcileSchemaColumns, recreateShop, resetDatabase, sequelize } from "../Database/Database";
import Game from "./Game";
import { createMissingFurniture } from "../Database/Development/FurnitureDevelopmentData";
import { recreateShopPages } from "../Database/Development/ShopDevelopmentData";
import InitializerManager from "./Initializer/InitializerManager";
import { HotelSettingModel, seedHotelSettings } from "../Database/Models/Hotel/HotelSettingModel";
import { seedAchievements } from "../Database/Models/Achievements/AchievementModel";
import { config } from "./Config/Config";
import { spawn } from "child_process";
import * as path from "path";
import { logger } from "./GameLogger";

let game: Game;

export async function startServer() {
    game = new Game();

    logger.verbose("Initializing models...");

    await initializeModels();

    const forceSync = process.argv.some((v) => v === "--sync");
    const existingSettings = forceSync ? -1 : await HotelSettingModel.count().catch(() => -1);

    if (existingSettings <= 0) {
        logger.verbose("Synchronizing database...");
        await sequelize.sync();
        await reconcileSchemaColumns();

        logger.verbose("Creating server token...");
        await game.createServerToken();

        logger.verbose("Seeding achievements...");
        await seedAchievements();

        logger.verbose("Seeding hotel settings...");
        await seedHotelSettings();
    } else {
        logger.verbose("Creating server token...");
        await game.createServerToken();
    }

    if (recreateShop) {
        await recreateShopPages();
    }

    if (process.argv.some((value) => value === "create-furniture")) {
        await createMissingFurniture();
    }

    logger.verbose("Loading models...");
    await game.loadModels();

    await game.hotelInformation.resetUsersOnline();

    logger.verbose("Loading room servers...");

    if(config.rooms.automaticallySpawnRoomServers) {
        const tsxBin = path.join(process.cwd(), "node_modules", ".bin", "tsx");
        const nodeDir = path.dirname(process.execPath);
        for(const { host, port } of config.rooms.automaticRoomServerPortAllocations) {
            logger.info(`Spawning room server process at ${host}:${port}.`);

            const child = spawn(tsxBin, ["src/Room/index.ts", `--hostname=${host}`, `--port=${port}`], {
                cwd: process.cwd(),
                env: {
                    ...process.env,
                    PATH: `${nodeDir}:${process.env.PATH || "/usr/bin:/bin"}`
                }
            });
            
            child.stdout?.pipe(process.stdout);
            child.stderr?.pipe(process.stderr);
            
            process.on("exit", () => {
                child.kill();
            });
        }
    }

    game.webSocket.ready = true;

    console.log("Server started");
}

(async () => {
    if (process.argv.some((value) => value === "--init")) {
        const initializerManager = new InitializerManager();
        return initializerManager.init();
    }

    await startServer();
})().catch(console.error);

export { game };
