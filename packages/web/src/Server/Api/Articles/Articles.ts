import { Router } from "express";
import { WebArticleModel } from "../../Models/Web/Article/WebArticleModel";
import { UserModel } from "../../Models/Users/UserModel";

const router = Router();

router.get("/", async (_req, res) => {
    try {
        const articles = await WebArticleModel.findAll({
            include: [
                {
                    model: UserModel,
                    as: "author",
                    attributes: ["id", "name"],
                    required: false,
                },
            ],
            order: [["createdAt", "DESC"]],
            limit: 25,
        });

        return res.json(
            articles.map((a: any) => ({
                id: a.id,
                title: a.title,
                content: a.content,
                bannerUrl: a.bannerUrl,
                authorName: a.author?.name ?? "Hotel Staff",
                createdAt: a.createdAt,
                updatedAt: a.updatedAt,
            }))
        );
    } catch (error) {
        return res.status(500).json({ error: String(error) });
    }
});

router.get("/:id", async (req, res) => {
    try {
        const article: any = await WebArticleModel.findByPk(req.params.id, {
            include: [
                {
                    model: UserModel,
                    as: "author",
                    attributes: ["id", "name"],
                    required: false,
                },
            ],
        });

        if (!article) {
            return res.status(404).json({ error: "Article not found." });
        }

        return res.json({
            id: article.id,
            title: article.title,
            content: article.content,
            bannerUrl: article.bannerUrl,
            authorName: article.author?.name ?? "Hotel Staff",
            createdAt: article.createdAt,
            updatedAt: article.updatedAt,
        });
    } catch (error) {
        return res.status(500).json({ error: String(error) });
    }
});

export default router;
