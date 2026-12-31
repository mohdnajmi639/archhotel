import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import './ArticlePage.css';
import articleIcon from '../../Images/articles/articleIcon.gif';

type WebArticle = {
    id: string;
    title: string;
    content: string;
    bannerUrl: string;
    authorName: string;
    createdAt: string;
};

const ArticlePage = () => {
    const { articleId } = useParams();
    const navigate = useNavigate();
    const [articles, setArticles] = useState<WebArticle[]>([]);

    useEffect(() => {
        fetch('/api/articles')
            .then((r) => r.json())
            .then((list) => {
                if (Array.isArray(list)) {
                    setArticles(list);
                }
            })
            .catch(() => {});
    }, []);

    const activeArticle =
        articles.find((a) => a.id === articleId) ?? articles[0] ?? null;

    return (
        <div className='articlePage resize'>
            <div className='grid first_medium'>
                <div className='grid_row'>
                    <div className='articleList'>
                        <div className='title'>
                            <span>
                                <img src={articleIcon} alt='Article Icon' /> Latest articles
                            </span>
                        </div>

                        {articles.map((item) => (
                            <div
                                key={item.id}
                                className='row'
                                style={{
                                    cursor: 'pointer',
                                    backgroundColor: activeArticle?.id === item.id ? '#eef5fb' : undefined,
                                }}
                                onClick={() => navigate(`/article/${item.id}`)}
                            >
                                <div className='content'>
                                    <div className='articleTitle'>{item.title}</div>

                                    <div className='author'>
                                        <div className='username'>{item.authorName}</div>
                                        <div className='date'>
                                            {new Date(item.createdAt).toLocaleDateString()}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}

                        {articles.length === 0 && (
                            <div className='row'>
                                <div className='content'>
                                    <div className='articleTitle'>No articles published yet.</div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className='grid_row'>
                    <div className='box articleContent'>
                        <div className='title'>
                            {activeArticle ? activeArticle.title : 'Hotel News'}
                        </div>
                        <div className='content' style={{ whiteSpace: 'pre-line', lineHeight: 1.55, padding: '10px' }}>
                            {activeArticle
                                ? activeArticle.content
                                : 'Welcome to the hotel! Staff members can publish news articles directly from Housekeeping.'}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ArticlePage;
