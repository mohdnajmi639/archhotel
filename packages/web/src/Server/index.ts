import express from 'express';
import { Options, Sequelize } from 'sequelize';
import { existsSync, readFileSync } from 'fs';
import path from 'path';
import cookieParser from "cookie-parser";
import type { Config } from './Interfaces/Config.ts';
import { sendCriticalError, sendLog } from "@shared/Logger/LoggerEx";
import { ModelManager } from './Models/ModelManager.ts';
import { ApiManager } from './Api/ApiManager.ts';

function loadDotEnv(): Record<string, string> {
    const candidates = [
        path.resolve(process.cwd(), ".env"),
        path.resolve(process.cwd(), "../../.env"),
    ];
    const env: Record<string, string> = {};
    for (const candidate of candidates) {
        if (!existsSync(candidate)) continue;
        const lines = readFileSync(candidate, "utf-8").split(/\r?\n/);
        for (const raw of lines) {
            const line = raw.trim();
            if (!line || line.startsWith("#")) continue;
            const eq = line.indexOf("=");
            if (eq === -1) continue;
            const key = line.slice(0, eq).trim();
            let val = line.slice(eq + 1).trim();
            if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
                val = val.slice(1, -1);
            }
            env[key] = val;
        }
        break;
    }
    return { ...env, ...(process.env as Record<string, string>) };
}

function normalizeWebDatabaseOptions(db: Options & { ssl?: boolean; hostname?: string }, env: Record<string, string>): Options {
    const host = env.TIDB_HOST || db.host || db.hostname || "localhost";
    const port = Number(env.TIDB_PORT || db.port || (host.includes("tidbcloud.com") ? 4000 : 3306));
    const username = env.TIDB_USER || db.username || "root";
    const password = env.TIDB_PASSWORD ?? db.password ?? "";
    const database = env.TIDB_DATABASE || db.database || "hotel";
    const dialect = (env.DB_DIALECT as Options["dialect"]) || db.dialect || "mysql";
    const enableSsl =
        env.TIDB_SSL === "true" ||
        env.TIDB_SSL === "1" ||
        db.ssl === true ||
        host.includes("tidbcloud.com");

    const dialectOptions: Record<string, unknown> = {
        ...((db.dialectOptions as Record<string, unknown>) || {}),
    };

    if (dialect === "mysql" && enableSsl && !dialectOptions.ssl) {
        dialectOptions.ssl = {
            minVersion: "TLSv1.2",
            rejectUnauthorized: env.TIDB_SSL_REJECT_UNAUTHORIZED !== "false",
        };
    }

    return {
        ...db,
        dialect,
        host,
        port,
        username,
        password,
        database,
        logging: false,
        dialectOptions,
        pool: db.pool ?? {
            max: 10,
            min: 0,
            acquire: 60000,
            idle: 10000,
        },
    } as Options;
}

class App {
    config: Config | null;
    modelManager: ModelManager;
    apiManager: ApiManager;
    sequelize: Sequelize | null;
    expressApp: express.Application;

    constructor() {
        this.config = null;
        this.modelManager = new ModelManager();
        this.apiManager = new ApiManager();
        this.sequelize = null;
        this.expressApp = express();
    }

    async init() {
        console.log("  _____ _          _   __ ____  \r\n |  __ (_)        | | \/ \/|___ \\ \r\n | |__) |__  _____| |\/ \/_  __) |\r\n |  ___\/ \\ \\\/ \/ _ \\ | \'_ \\|__ < \r\n | |   | |>  <  __\/ | (_) |__) |\r\n |_|   |_\/_\/\\_\\___|_|\\___\/____\/ \r\n");
        sendLog("INFO", "Initializing web server...");

        const env = loadDotEnv();
        const configPath = existsSync("./config.json") ? "./config.json" : "./config.example.json";
        const rawConfig = JSON.parse(readFileSync(configPath, { encoding: "utf-8" })) as Config;

        this.config = {
            ...rawConfig,
            port: Number(env.WEB_SERVER_PORT || rawConfig.port || 8080),
            database: normalizeWebDatabaseOptions(rawConfig.database as Options & { ssl?: boolean; hostname?: string }, env),
            public: {
                ...rawConfig.public,
                server: {
                    ...rawConfig.public.server,
                    hostname: env.PUBLIC_HOSTNAME || rawConfig.public.server.hostname || "localhost",
                    port: Number(env.GAME_SERVER_PORT || rawConfig.public.server.port || 8081),
                }
            }
        };

        if (!this.config)
            return sendCriticalError("Failed to load config.json");

        this.sequelize = new Sequelize(this.config.database);
        const modelsLoaded = await this.modelManager.init(this.sequelize);
        sendLog("INFO", `${modelsLoaded} models loaded.`);

        this.expressApp.use(express.json());
        this.expressApp.use(cookieParser());
        const apiRoutesLoaded = await this.apiManager.init(this.expressApp);
        sendLog("INFO", `${apiRoutesLoaded} API routes loaded.`);

        this.expressApp.use(express.static(path.join(this.config.static, "web")));

        this.expressApp.use("/game", express.static(path.join(this.config.static, "game")));
        this.expressApp.use("/game/assets", express.static(this.config.assets));
        this.expressApp.use("/assets", express.static(this.config.assets));

        this.expressApp.get('/game/config.json', (request, response) => {
            return response.json(this.config?.public);
        });

        this.expressApp.get('/discord', (request, response) => {
            if (this.config?.public.discord) {
                return response.redirect(this.config.public.discord);
            }

            return response.redirect("/404");
        });

        this.expressApp.get('/{*any}', (req, res) => res.sendFile("index.html", {
            root: path.join((this.config as Config).static, "web")
        }));

        if(this.config.hostname) {
            this.expressApp.listen(this.config.port, this.config.hostname);
        }
        else {
            this.expressApp.listen(this.config.port);
        }
    }
};

const Server = new App();

Server.init()
    .then(() => sendLog("SUCCESS", `Web server listening on port ${Server.config?.port}`))
    .catch((error: string) => { sendCriticalError(error) });

export default Server;