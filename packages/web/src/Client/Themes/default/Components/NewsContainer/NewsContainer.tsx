import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import './NewsContainer.css';

type WebArticle = {
    id: string;
    title: string;
    content: string;
    bannerUrl: string;
    authorName: string;
    createdAt: string;
};

const NewsContainer = () => {
    const navigate = useNavigate();
    const [articles, setArticles] = useState<WebArticle[]>([]);
    const [featuredIndex, setFeaturedIndex] = useState(0);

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

    const featured = articles[featuredIndex] ?? articles[0];

    const formatDate = (iso?: string) => {
        if (!iso) return '';
        const d = new Date(iso);
        return `${d.toLocaleDateString()} at ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    };

    return (
        <div>
            <div className='newsContainer'>
                <div
                    className='show_banner'
                    style={
                        featured?.bannerUrl
                            ? {
                                  backgroundImage: `linear-gradient(rgba(0,0,0,0.45), rgba(0,0,0,0.68)), url(${featured.bannerUrl})`,
                                  backgroundSize: 'cover',
                                  backgroundPosition: 'center',
                              }
                            : undefined
                    }
                >
                    <h4>LATEST NEWS</h4>
                    <h2>{featured ? featured.title : 'Welcome to Pixel63 R63B!'}</h2>
                    <p>
                        {featured
                            ? featured.content.slice(0, 220) + (featured.content.length > 220 ? '...' : '')
                            : 'Click Enter Hotel to jump straight into the Habbo R63B client powered by Pixel63 and TiDB Cloud.'}
                    </p>
                    <button onClick={() => navigate(featured ? `/article/${featured.id}` : '/article')}>
                        Read more &raquo;
                    </button>
                </div>

                {articles.slice(0, 5).map((article, idx) => (
                    <div
                        key={article.id}
                        className='row'
                        style={{ cursor: 'pointer' }}
                        onMouseEnter={() => setFeaturedIndex(idx)}
                        onClick={() => navigate(`/article/${article.id}`)}
                    >
                        <div className='title'>{article.title}</div>
                        <span>{formatDate(article.createdAt)}</span>
                    </div>
                ))}

                {articles.length === 0 && (
                    <div className='row'>
                        <div className='title'>No articles published yet</div>
                        <span>Staff can post news in Housekeeping</span>
                    </div>
                )}

                <button onClick={() => navigate('/article')}>More news &raquo;</button>
            </div>
        </div>
    );
};

export default NewsContainer;
