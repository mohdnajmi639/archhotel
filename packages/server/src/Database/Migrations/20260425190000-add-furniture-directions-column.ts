import { existsSync, readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { QueryInterface, DataTypes } from 'sequelize';
import type { Migration } from "sequelize-cli";

export default {
    up: async (queryInterface: QueryInterface): Promise<void> => {
        const tableDesc = await queryInterface.describeTable("furnitures");
        if (!tableDesc.directions) {
            await queryInterface.addColumn("furnitures", "directions", {
                type: new DataTypes.STRING(512),
                allowNull: false,
                defaultValue: "[]",
            });
        }

        const assetsDir = join("..", "..", "assets", "furniture");
        if (!existsSync(assetsDir)) {
            return;
        }

        const assetNames = readdirSync(assetsDir, { withFileTypes: true })
            .filter((directory) => directory.isDirectory())
            .map((directory) => directory.name);

        const updates: Array<{ type: string; directions: string }> = [];

        for (const assetName of assetNames) {
            const fileName = join(assetsDir, assetName, `${assetName}.json`);
            if (!existsSync(fileName)) continue;

            try {
                const data = JSON.parse(readFileSync(fileName, { encoding: "utf-8" }));
                if (!data?.logic?.model?.directions) continue;

                const directions: number[] = data.logic.model.directions.map((d: any) => d.id / 45).sort();
                updates.push({ type: assetName, directions: JSON.stringify(directions) });
            } catch {
                continue;
            }
        }

        const chunkSize = 200;
        for (let i = 0; i < updates.length; i += chunkSize) {
            const chunk = updates.slice(i, i + chunkSize);
            const cases = chunk
                .map((u) => `WHEN ${queryInterface.sequelize.escape(u.type)} THEN ${queryInterface.sequelize.escape(u.directions)}`)
                .join(" ");
            const types = chunk.map((u) => queryInterface.sequelize.escape(u.type)).join(",");
            await queryInterface.sequelize.query(
                `UPDATE \`furnitures\` SET \`directions\` = CASE \`type\` ${cases} ELSE \`directions\` END WHERE \`type\` IN (${types})`
            );
        }
    },

    down: async (queryInterface: QueryInterface): Promise<void> => {
        const tableDesc = await queryInterface.describeTable("furnitures");
        if (tableDesc.directions) {
            await queryInterface.removeColumn("furnitures", "directions");
        }
    }
} satisfies Migration;
