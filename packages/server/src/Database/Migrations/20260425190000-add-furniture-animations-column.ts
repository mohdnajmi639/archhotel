import { existsSync, readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { QueryInterface, DataTypes } from 'sequelize';
import type { Migration } from "sequelize-cli";

export default {
    up: async (queryInterface: QueryInterface): Promise<void> => {
        const tableDesc = await queryInterface.describeTable("furnitures");
        if (!tableDesc.animations) {
            await queryInterface.addColumn("furnitures", "animations", {
                type: new DataTypes.STRING(1024),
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

        const updates: Array<{ type: string; animations: string }> = [];

        for (const assetName of assetNames) {
            const fileName = join(assetsDir, assetName, `${assetName}.json`);
            if (!existsSync(fileName)) continue;

            try {
                const data = JSON.parse(readFileSync(fileName, { encoding: "utf-8" }));
                const visualization = data?.visualization?.visualizations?.find((v: any) => v.size === 64);
                if (!visualization || !visualization.animations?.length) continue;

                const animations: number[] = visualization.animations.map((a: any) => a.id).sort();
                updates.push({ type: assetName, animations: JSON.stringify(animations) });
            } catch {
                continue;
            }
        }

        const chunkSize = 200;
        for (let i = 0; i < updates.length; i += chunkSize) {
            const chunk = updates.slice(i, i + chunkSize);
            const cases = chunk
                .map((u) => `WHEN ${queryInterface.sequelize.escape(u.type)} THEN ${queryInterface.sequelize.escape(u.animations)}`)
                .join(" ");
            const types = chunk.map((u) => queryInterface.sequelize.escape(u.type)).join(",");
            await queryInterface.sequelize.query(
                `UPDATE \`furnitures\` SET \`animations\` = CASE \`type\` ${cases} ELSE \`animations\` END WHERE \`type\` IN (${types})`
            );
        }
    },

    down: async (queryInterface: QueryInterface): Promise<void> => {
        const tableDesc = await queryInterface.describeTable("furnitures");
        if (tableDesc.animations) {
            await queryInterface.removeColumn("furnitures", "animations");
        }
    }
} satisfies Migration;
