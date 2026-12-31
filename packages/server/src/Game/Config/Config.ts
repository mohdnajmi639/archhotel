import { existsSync, readFileSync } from "fs";
import { resolve } from "path";
import { Options } from "sequelize";

export type Config = {
    port?: number;
    hostname?: string;
    
    authentication: {
        useAccessTokens: boolean;
    };
    
    assets: {
        externalUrl: string;
        path: string;
        paths: {
            reception: {
                backgrounds: string;
            };
        };
    };

    shop: {
        features: {
            path: string;
        };
    };

    camera: {
        path: string;
    };

    database: Options & {
        ssl?: boolean;
    };

    rooms: {
        allocatedRoomServers: {
            local: {
                host: string;
                port: number;
                secure: boolean;
            };

            public: {
                host: string;
                port: number;
                secure: boolean;
            };
        }[];
        
        automaticallySpawnRoomServers: boolean;
        automaticRoomServerPortAllocations: {
            host: string;
            port: number;
        }[];
    };
};

function loadDotEnv(): Record<string, string> {
    const candidates = [
        resolve(process.cwd(), ".env"),
        resolve(process.cwd(), "../../.env"),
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

function normalizeDatabaseOptions(db: Options & { ssl?: boolean; hostname?: string }, env: Record<string, string>): Options {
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
        migrationStorageTableName: "sequelizemeta",
        dialectOptions,
        pool: db.pool ?? {
            max: 10,
            min: 0,
            acquire: 60000,
            idle: 10000,
        },
    } as Options;
}

const envVars = loadDotEnv();
const configFile = existsSync("./config.json") ? "./config.json" : "./config.example.json";
const rawConfig = JSON.parse(readFileSync(configFile, { encoding: "utf-8" })) as Config;

const rawAllocations = (rawConfig.rooms?.automaticRoomServerPortAllocations ?? []) as Array<number | { host: string; port: number }>;
const normalizedAllocations = rawAllocations.map((entry) =>
    typeof entry === "number" ? { host: "localhost", port: entry } : entry
);

export const config: Config = {
    ...rawConfig,
    port: Number(envVars.GAME_SERVER_PORT || rawConfig.port || 8081),
    database: normalizeDatabaseOptions(rawConfig.database as Options & { ssl?: boolean; hostname?: string }, envVars),
    rooms: {
        ...rawConfig.rooms,
        allocatedRoomServers: (rawConfig.rooms?.allocatedRoomServers ?? []).map((srv) => ({
            local: {
                host: srv.local.host || "localhost",
                port: srv.local.port || 8082,
                secure: srv.local.secure ?? false,
            },
            public: {
                host: envVars.PUBLIC_HOSTNAME || srv.public.host || "localhost",
                port: Number(envVars.ROOM_SERVER_PORT || srv.public.port || 8082),
                secure: srv.public.secure ?? false,
            },
        })),
        automaticRoomServerPortAllocations: normalizedAllocations,
    },
};

module.exports = {
    development: config.database,
    production: config.database,
    config
};
