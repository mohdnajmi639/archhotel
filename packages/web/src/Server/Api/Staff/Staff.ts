import { Router } from "express";
import { UserRoleModel } from "../../Models/Users/Roles/UserRoleModel";
import { UserModel } from "../../Models/Users/UserModel";
import { Op } from "sequelize";

const router = Router();

router.get("/", async (_req, res) => {
    try {
        const roleLinks = await UserRoleModel.findAll();
        const rolesByUser = new Map<string, string[]>();

        for (const link of roleLinks) {
            const list = rolesByUser.get(link.userId) ?? [];
            list.push(link.roleId);
            rolesByUser.set(link.userId, list);
        }

        const userIds = Array.from(rolesByUser.keys());
        if (userIds.length === 0) {
            return res.json([]);
        }

        const users = await UserModel.findAll({
            where: {
                id: { [Op.in]: userIds },
            },
            order: [["name", "ASC"]],
        });

        return res.json(
            users.map((u) => ({
                id: u.id,
                name: u.name,
                motto: u.motto,
                online: Boolean(u.online),
                figureConfiguration: u.figureConfiguration,
                roles: rolesByUser.get(u.id) ?? [],
            }))
        );
    } catch (error) {
        return res.status(500).json({ error: String(error) });
    }
});

export default router;
