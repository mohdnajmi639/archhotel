#!/usr/bin/env node
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const localNodeBin = path.join(ROOT, ".runtime", "node", "bin");
const localProtocBin = path.join(ROOT, "bin", "protoc", "bin");

const env = {
    ...process.env,
    PATH: `${localNodeBin}:${localProtocBin}:${process.env.PATH || "/usr/bin:/bin:/usr/sbin:/sbin"}`,
};

if (!fs.existsSync(path.join(ROOT, "packages", "server", "config.json")) && !fs.existsSync(path.join(ROOT, ".env"))) {
    console.error("Database configuration not found!");
    console.error("First configure TiDB Cloud by running: ./setup-tidb.sh");
    process.exit(1);
}

const children = [];

function spawnService(label, colorCode, command, args, cwd) {
    const proc = spawn(command, args, {
        cwd,
        env,
        stdio: ["ignore", "pipe", "pipe"],
    });

    const prefix = `\x1b[${colorCode}m[${label}]\x1b[0m `;
    proc.stdout.on("data", (chunk) => {
        for (const line of chunk.toString().split(/\r?\n/)) {
            if (line.trim()) process.stdout.write(prefix + line + "\n");
        }
    });
    proc.stderr.on("data", (chunk) => {
        for (const line of chunk.toString().split(/\r?\n/)) {
            if (line.trim()) process.stderr.write(prefix + line + "\n");
        }
    });

    proc.on("exit", (code) => {
        console.log(`${prefix}exited with code ${code}`);
    });

    children.push(proc);
    return proc;
}

console.log("Starting Pixel63 Habbo R63B Hotel Stack (Game Server + Room Server + Web CMS)...");

// 1. Game Server (:8081) + auto-spawned Dedicated Room Server (:8082)
spawnService(
    "GAME+ROOM",
    "36",
    path.join(ROOT, "packages", "server", "node_modules", ".bin", "tsx"),
    ["src/Game/index.ts"],
    path.join(ROOT, "packages", "server")
);

// 2. Web CMS & R63B Static/Asset Server (:8080)
spawnService(
    "WEB:8080",
    "32",
    path.join(ROOT, "packages", "web", "node_modules", ".bin", "tsx"),
    ["src/Server/index.ts"],
    path.join(ROOT, "packages", "web")
);

function shutdown() {
    console.log("\nShutting down Pixel63 servers...");
    for (const child of children) {
        try {
            child.kill("SIGTERM");
        } catch {}
    }
    process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
