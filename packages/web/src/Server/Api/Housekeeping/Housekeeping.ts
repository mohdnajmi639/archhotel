import { Request, Response, NextFunction, Router } from "express";
import jsonWebToken from "jsonwebtoken";
import bcrypt from "bcrypt";
import { randomUUID } from "crypto";
import { Op } from "sequelize";
import { UserTokenModel } from "../../Models/Users/UserTokens/UserTokenModel";
import { UserModel } from "../../Models/Users/UserModel";
import { PermissionRoleModel, UserRoleModel } from "../../Models/Users/Roles/UserRoleModel";
import { WebArticleModel } from "../../Models/Web/Article/WebArticleModel";
import { WebHotelFeedbackModel, WebHotelSettingModel, WebRoomModel } from "../../Models/Hotel/HotelAdminModels";

const router = Router();

async function requireStaff(req: Request, res: Response, next: NextFunction) {
    try {
        const accessToken = req.cookies?.accessToken;
        if (!accessToken) {
            return res.status(401).json({ error: "Not authenticated." });
        }

        const token = await UserTokenModel.findOne();
        if (!token) {
            return res.status(401).json({ error: "Server token missing." });
        }

        const payload = jsonWebToken.verify(accessToken, token.secretKey) as { userId?: string };
        if (!payload?.userId) {
            return res.status(401).json({ error: "Invalid token." });
        }

        const roles = await UserRoleModel.findAll({ where: { userId: payload.userId } });
        if (roles.length === 0) {
            return res.status(403).json({ error: "Staff permissions required." });
        }

        (req as any).staffUserId = payload.userId;
        next();
    } catch {
        return res.status(401).json({ error: "Invalid session." });
    }
}

router.use(requireStaff);

router.get("/overview", async (req, res) => {
    try {
        const search = String(req.query.search ?? "").trim();

        const [
            totalUsers,
            onlineUsers,
            totalRooms,
            totalArticles,
            totalFeedback,
            availableRoles,
            allUserRoles,
            users,
            rooms,
            articles,
            settings,
            feedback,
        ] = await Promise.all([
            UserModel.count(),
            UserModel.count({ where: { online: true } }),
            WebRoomModel.count(),
            WebArticleModel.count(),
            WebHotelFeedbackModel.count(),
            PermissionRoleModel.findAll({ order: [["id", "ASC"]] }),
            UserRoleModel.findAll(),
            UserModel.findAll({
                ...(search
                    ? {
                          where: {
                              name: { [Op.like]: `%${search}%` },
                          },
                      }
                    : {}),
                order: [["createdAt", "DESC"]],
                limit: 50,
            }),
            WebRoomModel.findAll({
                order: [["createdAt", "DESC"]],
                limit: 50,
            }),
            WebArticleModel.findAll({
                order: [["createdAt", "DESC"]],
                limit: 30,
            }),
            WebHotelSettingModel.findAll({
                order: [["id", "ASC"]],
            }).catch(() => []),
            WebHotelFeedbackModel.findAll({
                order: [["createdAt", "DESC"]],
                limit: 30,
            }).catch(() => []),
        ]);

        const rolesByUser = new Map<string, string[]>();
        for (const link of allUserRoles) {
            const list = rolesByUser.get(link.userId) ?? [];
            list.push(link.roleId);
            rolesByUser.set(link.userId, list);
        }

        return res.json({
            stats: {
                totalUsers,
                onlineUsers,
                totalRooms,
                totalArticles,
                totalFeedback,
            },
            roles: availableRoles.map((r) => r.id),
            users: users.map((u) => ({
                id: u.id,
                name: u.name,
                email: u.email,
                motto: u.motto,
                credits: u.credits,
                duckets: u.duckets,
                diamonds: u.diamonds,
                online: Boolean(u.online),
                lastLogin: u.lastLogin,
                roles: rolesByUser.get(u.id) ?? [],
            })),
            rooms: rooms.map((r) => ({
                id: r.id,
                name: r.name,
                description: r.description,
                type: r.type,
                lock: r.lock,
                maxUsers: r.maxUsers,
                ownerId: r.ownerId,
            })),
            articles: articles.map((a) => ({
                id: a.id,
                title: a.title,
                bannerUrl: a.bannerUrl,
                content: a.content,
                createdAt: (a as any).createdAt,
            })),
            settings: settings.map((s: any) => ({
                key: s.id,
                value: s.value,
            })),
            feedback: feedback.map((f: any) => ({
                id: f.id,
                userId: f.userId,
                area: f.area,
                description: f.description,
                createdAt: f.createdAt,
            })),
        });
    } catch (error) {
        return res.status(500).json({ error: String(error) });
    }
});

router.post("/users/update", async (req, res) => {
    try {
        const { id, motto, credits, duckets, diamonds, newPassword, roles } = req.body;
        const user = await UserModel.findByPk(id);
        if (!user) {
            return res.status(404).json({ error: "User not found." });
        }

        const patch: Record<string, unknown> = {};
        if (typeof motto === "string") patch.motto = motto.slice(0, 40);
        if (credits !== undefined) patch.credits = Number(credits) || 0;
        if (duckets !== undefined) patch.duckets = Number(duckets) || 0;
        if (diamonds !== undefined) patch.diamonds = Number(diamonds) || 0;
        if (typeof newPassword === "string" && newPassword.trim().length >= 4) {
            patch.password = await bcrypt.hash(newPassword.trim(), 10);
        }

        await user.update(patch);

        if (Array.isArray(roles)) {
            await UserRoleModel.destroy({ where: { userId: user.id } });
            const now = new Date();
            for (const roleId of roles) {
                if (!roleId) continue;
                await PermissionRoleModel.findOrCreate({
                    where: { id: roleId },
                    defaults: { id: roleId, createdAt: now, updatedAt: now },
                });
                await UserRoleModel.create({
                    userId: user.id,
                    roleId,
                    createdAt: now,
                    updatedAt: now,
                } as any);
            }
        }

        return res.json({ ok: true });
    } catch (error) {
        return res.status(500).json({ error: String(error) });
    }
});

router.post("/articles/save", async (req, res) => {
    try {
        const { id, title, bannerUrl, content } = req.body;
        if (!title || !content) {
            return res.status(400).json({ error: "Title and content are required." });
        }

        const cleanBanner = bannerUrl?.trim() || "/assets/reception/backgrounds/default.png";

        if (id) {
            const existing = await WebArticleModel.findByPk(id);
            if (!existing) {
                return res.status(404).json({ error: "Article not found." });
            }
            await existing.update({
                title: String(title).slice(0, 150),
                bannerUrl: cleanBanner,
                content: String(content),
            });
            return res.json({ ok: true, id: existing.id });
        }

        const created = await WebArticleModel.create({
            id: randomUUID(),
            title: String(title).slice(0, 150),
            bannerUrl: cleanBanner,
            content: String(content),
            authorId: (req as any).staffUserId,
        } as any);

        return res.json({ ok: true, id: created.id });
    } catch (error) {
        return res.status(500).json({ error: String(error) });
    }
});

router.post("/articles/delete", async (req, res) => {
    try {
        const { id } = req.body;
        await WebArticleModel.destroy({ where: { id } });
        return res.json({ ok: true });
    } catch (error) {
        return res.status(500).json({ error: String(error) });
    }
});

router.post("/rooms/update", async (req, res) => {
    try {
        const { id, name, type, lock, maxUsers } = req.body;
        const room = await WebRoomModel.findByPk(id);
        if (!room) {
            return res.status(404).json({ error: "Room not found." });
        }

        await room.update({
            ...(typeof name === "string" && name.trim() ? { name: name.trim().slice(0, 32) } : {}),
            ...(typeof type === "string" ? { type } : {}),
            ...(typeof lock === "string" ? { lock } : {}),
            ...(maxUsers !== undefined ? { maxUsers: Number(maxUsers) || 25 } : {}),
        });

        return res.json({ ok: true });
    } catch (error) {
        return res.status(500).json({ error: String(error) });
    }
});

router.post("/rooms/delete", async (req, res) => {
    try {
        const { id } = req.body;
        await WebRoomModel.destroy({ where: { id } });
        return res.json({ ok: true });
    } catch (error) {
        return res.status(500).json({ error: String(error) });
    }
});

router.post("/settings/save", async (req, res) => {
    try {
        const { key, value } = req.body;
        if (!key) {
            return res.status(400).json({ error: "Setting key is required." });
        }

        await WebHotelSettingModel.upsert({
            id: String(key).trim(),
            value: Number(value) || 0,
        } as any);

        return res.json({ ok: true });
    } catch (error) {
        return res.status(500).json({ error: String(error) });
    }
});

export default router;
