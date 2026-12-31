#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import readline from "node:readline/promises";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const requireFromServer = createRequire(path.join(ROOT, "packages", "server", "package.json"));

const mysql = requireFromServer("mysql2/promise");
const bcrypt = requireFromServer("bcrypt");

function loadDotEnv(envPath) {
    const out = {};
    if (!fs.existsSync(envPath)) return out;
    for (const raw of fs.readFileSync(envPath, "utf-8").split(/\r?\n/)) {
        const line = raw.trim();
        if (!line || line.startsWith("#")) continue;
        const eq = line.indexOf("=");
        if (eq === -1) continue;
        const key = line.slice(0, eq).trim();
        let val = line.slice(eq + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
            val = val.slice(1, -1);
        }
        out[key] = val;
    }
    return out;
}

function parseCliArgs(argv) {
    const args = {};
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg.startsWith("--")) {
            const [k, v] = arg.slice(2).split("=");
            if (v !== undefined) {
                args[k] = v;
            } else if (argv[i + 1] && !argv[i + 1].startsWith("--")) {
                args[k] = argv[++i];
            } else {
                args[k] = "true";
            }
        }
    }
    return args;
}

function normalizeSqlForTiDB(sql) {
    return sql
        .replace(/CHARACTER SET utf8mb3/gi, "CHARACTER SET utf8mb4")
        .replace(/CHARSET=utf8mb3/gi, "CHARSET=utf8mb4")
        .replace(/utf8mb3_unicode_ci/gi, "utf8mb4_unicode_ci")
        .replace(/\/\*\!50503 SET NAMES utf8 \*\//gi, "/*!50503 SET NAMES utf8mb4 */")
        .replace(/^LOCK TABLES .*?;$/gim, "")
        .replace(/^UNLOCK TABLES;$/gim, "")
        .replace(/\/\*\!40000 ALTER TABLE .*? (?:DISABLE|ENABLE) KEYS \*\/;/gim, "")
        .replace(/\/\*\!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS \*\/;/gim, "");
}

async function main() {
    const envPath = path.join(ROOT, ".env");
    const envFile = loadDotEnv(envPath);
    const cli = parseCliArgs(process.argv.slice(2));
    const merged = { ...envFile, ...process.env };

    let host = cli.host || merged.TIDB_HOST || "";
    let port = Number(cli.port || merged.TIDB_PORT || 4000);
    let username = cli.user || cli.username || merged.TIDB_USER || "";
    let password = cli.password ?? merged.TIDB_PASSWORD ?? "";
    let database = cli.database || merged.TIDB_DATABASE || "hotel";
    const forceReset = cli.reset === "true";

    if (!host || !username) {
        if (!process.stdin.isTTY) {
            console.error("Missing TiDB Cloud credentials. Set TIDB_HOST, TIDB_PORT, TIDB_USER, TIDB_PASSWORD, TIDB_DATABASE in .env or run interactively.");
            process.exit(1);
        }
        const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
        console.log("=== Pixel63 R63B — TiDB Cloud (MySQL) Setup ===");
        host = (await rl.question(`TiDB Cloud Host [${host || "gateway01.ap-southeast-1.prod.aws.tidbcloud.com"}]: `)).trim() || host || "gateway01.ap-southeast-1.prod.aws.tidbcloud.com";
        const portAns = (await rl.question(`TiDB Cloud Port [${port || 4000}]: `)).trim();
        if (portAns) port = Number(portAns);
        username = (await rl.question(`TiDB Cloud Username (e.g. <prefix>.root) [${username}]: `)).trim() || username;
        password = (await rl.question(`TiDB Cloud Password: `)).trim() || password;
        database = (await rl.question(`Database Name [${database}]: `)).trim() || database;
        rl.close();
    }

    const useSsl =
        cli.ssl === "true" ||
        merged.TIDB_SSL === "true" ||
        merged.TIDB_SSL === "1" ||
        host.includes("tidbcloud.com");

    const sslConfig = useSsl
        ? {
              minVersion: "TLSv1.2",
              rejectUnauthorized: merged.TIDB_SSL_REJECT_UNAUTHORIZED !== "false",
          }
        : undefined;

    console.log(`\n[1/6] Connecting to TiDB / MySQL at ${host}:${port} (TLS: ${useSsl ? "ON" : "OFF"})...`);
    const adminConn = await mysql.createConnection({
        host,
        port,
        user: username,
        password,
        ssl: sslConfig,
        connectTimeout: 20000,
    });

    if (forceReset) {
        console.log(`Dropping existing database \`${database}\` (--reset specified)...`);
        await adminConn.query(`DROP DATABASE IF EXISTS \`${database}\`;`);
    }
    await adminConn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;`);
    await adminConn.end();

    const dbConn = await mysql.createConnection({
        host,
        port,
        user: username,
        password,
        database,
        ssl: sslConfig,
        multipleStatements: true,
        connectTimeout: 30000,
    });

    const [existingUsersTbl] = await dbConn.query("SHOW TABLES LIKE 'users';");
    if (existingUsersTbl.length === 0) {
        console.log(`[2/6] Importing 38 official Pixel63 R63B SQL schema files into \`${database}\`...`);
        await dbConn.query("SET FOREIGN_KEY_CHECKS = 0;");
        const schemaDir = path.join(ROOT, "packages", "server", "schema");
        const files = fs.readdirSync(schemaDir).filter((f) => f.endsWith(".sql")).sort();

        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            process.stdout.write(`  -> (${i + 1}/${files.length}) ${file}\n`);
            const rawSql = fs.readFileSync(path.join(schemaDir, file), "utf-8");
            const cleanSql = "SET FOREIGN_KEY_CHECKS = 0;\n" + normalizeSqlForTiDB(rawSql);
            await dbConn.query(cleanSql);
        }
        await dbConn.query("SET FOREIGN_KEY_CHECKS = 1;");
    } else {
        console.log(`[2/6] Base R63B tables already exist in \`${database}\`, skipping base SQL dump (pass --reset to wipe).`);
    }

    console.log("[3/6] Writing .env, packages/server/config.json, and packages/web/config.json...");
    const webPort = Number(merged.WEB_SERVER_PORT || 8080);
    const gamePort = Number(merged.GAME_SERVER_PORT || 8081);
    const roomPort = Number(merged.ROOM_SERVER_PORT || 8082);
    const publicHost = merged.PUBLIC_HOSTNAME || "localhost";

    const envContents = [
        `TIDB_HOST=${host}`,
        `TIDB_PORT=${port}`,
        `TIDB_USER=${username}`,
        `TIDB_PASSWORD=${password}`,
        `TIDB_DATABASE=${database}`,
        `TIDB_SSL=${useSsl ? "true" : "false"}`,
        `PUBLIC_HOSTNAME=${publicHost}`,
        `WEB_SERVER_PORT=${webPort}`,
        `GAME_SERVER_PORT=${gamePort}`,
        `ROOM_SERVER_PORT=${roomPort}`,
        "",
    ].join("\n");
    fs.writeFileSync(envPath, envContents, "utf-8");

    const dbBlock = {
        dialect: "mysql",
        database,
        username,
        password,
        host,
        port,
        ssl: useSsl,
    };

    const serverConfig = {
        port: gamePort,
        authentication: { useAccessTokens: true },
        assets: {
            externalUrl: "https://pixel63.muff1n-pixel.org/game/assets/assets.zip",
            path: "../../assets",
            paths: {
                reception: {
                    backgrounds: "../../assets/reception/backgrounds/",
                },
            },
        },
        shop: {
            features: {
                path: "../../assets/shop/features/generated/",
            },
        },
        camera: {
            path: "../../assets/room/photos/generated/",
        },
        database: dbBlock,
        rooms: {
            allocatedRoomServers: [
                {
                    public: { host: publicHost, port: roomPort, secure: false },
                    local: { host: "localhost", port: roomPort, secure: false },
                },
            ],
            automaticallySpawnRoomServers: true,
            automaticRoomServerPortAllocations: [{ host: "localhost", port: roomPort }],
        },
    };
    fs.writeFileSync(
        path.join(ROOT, "packages", "server", "config.json"),
        JSON.stringify(serverConfig, null, 4),
        "utf-8"
    );

    const webConfig = {
        port: webPort,
        assets: "../../assets/",
        static: "../../build/",
        database: dbBlock,
        public: {
            server: {
                secure: false,
                hostname: publicHost,
                port: gamePort,
            },
            discord: null,
        },
        users: {
            defaultHomeRoomId: null,
        },
    };
    fs.writeFileSync(
        path.join(ROOT, "packages", "web", "config.json"),
        JSON.stringify(webConfig, null, 4),
        "utf-8"
    );

    const nodeBinDir = path.join(ROOT, ".runtime", "node", "bin");
    const execEnv = {
        ...process.env,
        PATH: `${nodeBinDir}:${process.env.PATH || "/usr/bin:/bin"}`,
    };

    console.log("[4/6] Running Sequelize migration scripts on TiDB Cloud...");
    execSync("npm run build && npm run migrate", {
        cwd: path.join(ROOT, "packages", "server"),
        stdio: "inherit",
        env: execEnv,
    });

    console.log("[5/6] Synchronizing new Sequelize tables and reconciling schema columns...");
    execSync(
        `node -e 'const db = require("./build/Database/Database.js"); (async () => { await db.initializeModels(); await db.sequelize.sync(); await db.reconcileSchemaColumns(); await db.sequelize.close(); })().catch((e) => { console.error(e); process.exit(1); });'`,
        {
            cwd: path.join(ROOT, "packages", "server"),
            stdio: "inherit",
            env: execEnv,
        }
    );

    console.log("[6/6] Seeding Staff Founder account (Admin / ArchStaff2026!), developer permissions & Welcome News...");
    const allPermissions = [
        "badges:edit",
        "furniture:edit",
        "pets:view",
        "pets:edit",
        "shop:edit",
        "feedback:read",
        "room:export_furniture",
        "room:import_furniture",
        "room:type",
        "room:rights",
        "room:maps",
        "command:give",
        "clothing:edit",
        "settings:edit",
        "hotel:activity_rewards",
        "hotel:edit_reception",
    ];

    const now = new Date();
    await dbConn.query(
        "INSERT IGNORE INTO `permission_roles` (`id`, `createdAt`, `updatedAt`) VALUES ('developer', ?, ?);",
        [now, now]
    );
    for (const perm of allPermissions) {
        await dbConn.query(
            "INSERT IGNORE INTO `permissions` (`id`, `createdAt`, `updatedAt`) VALUES (?, ?, ?);",
            [perm, now, now]
        );
        await dbConn.query(
            "INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`, `createdAt`, `updatedAt`) VALUES ('developer', ?, ?, ?);",
            [perm, now, now]
        );
    }

    const adminPassHash = await bcrypt.hash("ArchStaff2026!", 10);
    const adminFigure = JSON.stringify({
        gender: "male",
        parts: [
            { type: "hd", setId: "180", colors: [1] },
            { type: "hr", setId: "831", colors: [34] },
            { type: "ch", setId: "255", colors: [110] },
            { type: "lg", setId: "285", colors: [62] },
            { type: "sh", setId: "305", colors: [62] },
            { type: "ha", setId: "1015", colors: [62] },
        ],
    });

    const [existingAdmin] = await dbConn.query("SELECT `id` FROM `users` WHERE `name` = 'Admin' LIMIT 1;");
    let adminId;
    if (existingAdmin.length > 0) {
        adminId = existingAdmin[0].id;
        await dbConn.query(
            "UPDATE `users` SET `password` = ?, `credits` = 999999, `duckets` = 500000, `diamonds` = 50000, `motto` = 'Hotel Founder & R63B Developer' WHERE `id` = ?;",
            [adminPassHash, adminId]
        );
    } else {
        adminId = crypto.randomUUID();
        await dbConn.query(
            "INSERT INTO `users` (`id`, `name`, `password`, `email`, `credits`, `duckets`, `diamonds`, `figureConfiguration`, `roomChatStyleId`, `motto`, `online`, `createdAt`, `updatedAt`) VALUES (?, 'Admin', ?, 'admin@archhotel.my', 999999, 500000, 50000, ?, 'normal', 'Hotel Founder & R63B Developer', 0, ?, ?);",
            [adminId, adminPassHash, adminFigure, now, now]
        );
    }

    await dbConn.query(
        "INSERT IGNORE INTO `user_roles` (`userId`, `roleId`, `createdAt`, `updatedAt`) VALUES (?, 'developer', ?, ?);",
        [adminId, now, now]
    );

    const [admBadge] = await dbConn.query("SELECT `id` FROM `badges` WHERE `id` = 'ADM' LIMIT 1;");
    if (admBadge.length > 0) {
        const [hasAdm] = await dbConn.query(
            "SELECT `id` FROM `user_badges` WHERE `userId` = ? AND `badgeId` = 'ADM' LIMIT 1;",
            [adminId]
        );
        if (hasAdm.length === 0) {
            await dbConn.query(
                "INSERT INTO `user_badges` (`id`, `equipped`, `createdAt`, `updatedAt`, `badgeId`, `userId`) VALUES (?, 1, ?, ?, 'ADM', ?);",
                [crypto.randomUUID(), now, now, adminId]
            );
        }
    }

    const [roomCount] = await dbConn.query("SELECT COUNT(*) AS cnt FROM `rooms`;");
    if (Number(roomCount[0]?.cnt || 0) === 0) {
        const [maps] = await dbConn.query("SELECT `id`, `door`, `grid` FROM `room_models` WHERE `id` IN ('model_o', 'model_b', 'model_a') LIMIT 1;");
        const [cats] = await dbConn.query("SELECT `id` FROM `room_categories` LIMIT 1;");
        if (maps.length > 0) {
            const door = JSON.parse(maps[0].door);
            const grid = JSON.parse(maps[0].grid).map((r) => String(r).toUpperCase());
            const structure = JSON.stringify({
                $type: "RoomStructureData",
                door,
                grid,
                floor: { $type: "RoomStructureFloorData", id: "111", thickness: 8 },
                wall: { $type: "RoomStructureWallData", id: "201", thickness: 8, hidden: false },
            });
            const welcomeRoomId = crypto.randomUUID();
            await dbConn.query(
                "INSERT INTO `rooms` (`id`, `type`, `trading`, `name`, `description`, `maxUsers`, `structure`, `allowWalkingThroughUsers`, `allowPets`, `allowPetsToEatFood`, `muteAllPets`, `speed`, `lock`, `ownerId`, `categoryId`, `createdAt`, `updatedAt`) VALUES (?, 'public', 'everyone', 'Welcome Lounge', 'Official Pixel63 R63B Welcome Lounge', 50, ?, 1, 1, 0, 0, 1, 'open', ?, ?, ?, ?);",
                [welcomeRoomId, structure, adminId, cats[0]?.id || null, now, now]
            );
        }
    }

    const [articleCount] = await dbConn.query("SELECT COUNT(*) AS cnt FROM `web_articles`;");
    if (Number(articleCount[0]?.cnt || 0) === 0) {
        await dbConn.query(
            "INSERT INTO `web_articles` (`id`, `bannerUrl`, `title`, `content`, `createdAt`, `updatedAt`, `authorId`) VALUES (?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?);",
            [
                crypto.randomUUID(),
                "/assets/reception/backgrounds/default.png",
                "Welcome to Pixel63 Habbo R63B on TiDB Cloud!",
                "Welcome to our authentic Habbo R63B retro hotel powered by Pixel63, lossless SWF spritesheets, Protocol Buffers WebSockets, Dedicated Room Servers, and TiDB Cloud MySQL!\n\nClick Enter Hotel on your profile page to step into the R63B client, explore the full SWF furniture catalogue, build rooms with Wired triggers, adopt pets, and hang out with friends.",
                now,
                now,
                adminId,
                crypto.randomUUID(),
                "/assets/reception/backgrounds/default.png",
                "Staff Housekeeping & In-Game Administration Ready",
                "Staff members with the developer role have access to both the Web Housekeeping panel (/housekeeping) and the built-in R63B In-Game Administration window for managing furniture definitions, shop pages, badges, pets, reception promotions, and live activity rewards.",
                now,
                now,
                adminId,
            ]
        );
    }

    await dbConn.end();

    console.log("\n==============================================================");
    console.log(" TiDB Cloud Setup Complete!");
    console.log("--------------------------------------------------------------");
    console.log(` Web CMS & R63B Client : http://${publicHost}:${webPort}`);
    console.log(` Web Housekeeping      : http://${publicHost}:${webPort}/housekeeping`);
    console.log(` Staff Founder Login   : Admin  /  ArchStaff2026!`);
    console.log(" Start the hotel with  : ./start.sh");
    console.log("==============================================================\n");
}

main().catch((err) => {
    console.error("\n[ERROR] TiDB Cloud setup failed:", err.message || err);
    process.exit(1);
});
