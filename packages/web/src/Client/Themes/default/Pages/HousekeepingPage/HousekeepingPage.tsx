import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { ThemeContext } from '../../ThemeProvider';
import './HousekeepingPage.css';

type OverviewData = {
    stats: {
        totalUsers: number;
        onlineUsers: number;
        totalRooms: number;
        totalArticles: number;
        totalFeedback: number;
    };
    roles: string[];
    users: Array<{
        id: string;
        name: string;
        email: string | null;
        motto: string | null;
        credits: number;
        duckets: number;
        diamonds: number;
        online: boolean;
        roles: string[];
    }>;
    rooms: Array<{
        id: string;
        name: string;
        description: string | null;
        type: string;
        lock: string;
        maxUsers: number;
    }>;
    articles: Array<{
        id: string;
        title: string;
        bannerUrl: string;
        content: string;
        createdAt: string;
    }>;
    settings: Array<{
        key: string;
        value: string | null;
    }>;
    feedback: Array<{
        id: string;
        userId: string | null;
        area: string;
        description: string;
        createdAt: string;
    }>;
};

const HousekeepingPage = () => {
    const navigate = useNavigate();
    const { state: { currentUser } } = useContext(ThemeContext);

    const [tab, setTab] = useState<'users' | 'articles' | 'rooms' | 'settings' | 'feedback'>('users');
    const [data, setData] = useState<OverviewData | null>(null);
    const [search, setSearch] = useState('');
    const [notice, setNotice] = useState('');
    const [error, setError] = useState('');

    // Selected User state
    const [editUser, setEditUser] = useState<any | null>(null);
    const [newPassword, setNewPassword] = useState('');
    const [roleInput, setRoleInput] = useState('');

    // Article editor state
    const [articleId, setArticleId] = useState<string>('');
    const [articleTitle, setArticleTitle] = useState('');
    const [articleBanner, setArticleBanner] = useState('/assets/reception/backgrounds/default.png');
    const [articleContent, setArticleContent] = useState('');

    // Setting editor state
    const [settingKey, setSettingKey] = useState('');
    const [settingValue, setSettingValue] = useState('');

    const loadOverview = (q = search) => {
        fetch(`/api/housekeeping/overview?search=${encodeURIComponent(q)}`)
            .then(async (r) => {
                const body = await r.json();
                if (!r.ok || body.error) {
                    setError(body.error || 'Access denied.');
                    return;
                }
                setError('');
                setData(body);
            })
            .catch((e) => setError(String(e)));
    };

    useEffect(() => {
        loadOverview('');
    }, []);

    const saveUser = async () => {
        if (!editUser) return;
        const roles = roleInput
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);

        const res = await fetch('/api/housekeeping/users/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: editUser.id,
                motto: editUser.motto,
                credits: Number(editUser.credits),
                duckets: Number(editUser.duckets),
                diamonds: Number(editUser.diamonds),
                newPassword,
                roles,
            }),
        });
        const body = await res.json();
        if (body.error) {
            setError(body.error);
            return;
        }
        setNotice(`Saved citizen ${editUser.name}.`);
        setNewPassword('');
        setEditUser(null);
        loadOverview();
    };

    const saveArticle = async () => {
        const res = await fetch('/api/housekeeping/articles/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: articleId || undefined,
                title: articleTitle,
                bannerUrl: articleBanner,
                content: articleContent,
            }),
        });
        const body = await res.json();
        if (body.error) {
            setError(body.error);
            return;
        }
        setNotice(articleId ? 'Updated news article.' : 'Published news article.');
        setArticleId('');
        setArticleTitle('');
        setArticleContent('');
        loadOverview();
    };

    const deleteArticle = async (id: string) => {
        await fetch('/api/housekeeping/articles/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id }),
        });
        setNotice('Deleted article.');
        loadOverview();
    };

    const toggleRoomType = async (room: { id: string; type: string; name: string }) => {
        const nextType = room.type === 'public' ? 'private' : 'public';
        await fetch('/api/housekeeping/rooms/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: room.id, type: nextType }),
        });
        setNotice(`Set room "${room.name}" to ${nextType}.`);
        loadOverview();
    };

    const deleteRoom = async (id: string) => {
        await fetch('/api/housekeeping/rooms/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id }),
        });
        setNotice('Deleted room.');
        loadOverview();
    };

    const saveSetting = async () => {
        if (!settingKey.trim()) return;
        await fetch('/api/housekeeping/settings/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key: settingKey, value: settingValue }),
        });
        setNotice(`Updated hotel setting "${settingKey}".`);
        setSettingKey('');
        setSettingValue('');
        loadOverview();
    };

    if (error) {
        return (
            <div className='hkPage resize'>
                <div className='box'>
                    <div className='title red'>Staff Housekeeping Restricted</div>
                    <div className='hkBody'>
                        <p>{error}</p>
                        <button className='hkBtn' onClick={() => navigate('/me')}>
                            Return to Hotel Portal
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className='hkPage resize'>
            {data && (
                <div className='hkStats'>
                    <div className='hkStatCard'>
                        <div className='hkStatLabel'>Citizens</div>
                        <div className='hkStatValue'>{data.stats.totalUsers}</div>
                    </div>
                    <div className='hkStatCard'>
                        <div className='hkStatLabel'>Online Now</div>
                        <div className='hkStatValue'>{data.stats.onlineUsers}</div>
                    </div>
                    <div className='hkStatCard'>
                        <div className='hkStatLabel'>Rooms</div>
                        <div className='hkStatValue'>{data.stats.totalRooms}</div>
                    </div>
                    <div className='hkStatCard'>
                        <div className='hkStatLabel'>Articles</div>
                        <div className='hkStatValue'>{data.stats.totalArticles}</div>
                    </div>
                    <div className='hkStatCard'>
                        <div className='hkStatLabel'>Feedback</div>
                        <div className='hkStatValue'>{data.stats.totalFeedback}</div>
                    </div>
                </div>
            )}

            <div className='hkTabs'>
                <button className={`hkTabBtn ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>
                    Users &amp; Staff Roles
                </button>
                <button className={`hkTabBtn ${tab === 'articles' ? 'active' : ''}`} onClick={() => setTab('articles')}>
                    News Articles
                </button>
                <button className={`hkTabBtn ${tab === 'rooms' ? 'active' : ''}`} onClick={() => setTab('rooms')}>
                    Rooms Manager
                </button>
                <button className={`hkTabBtn ${tab === 'settings' ? 'active' : ''}`} onClick={() => setTab('settings')}>
                    Hotel Settings
                </button>
                <button className={`hkTabBtn ${tab === 'feedback' ? 'active' : ''}`} onClick={() => setTab('feedback')}>
                    Player Feedback
                </button>
                <button className='hkBtn green' style={{ marginLeft: 'auto' }} onClick={() => (window.location.href = '/game')}>
                    Open R63B Client (In-Game Admin)
                </button>
            </div>

            {notice && <div className='hkNotice'>{notice}</div>}

            {tab === 'users' && (
                <div className='box'>
                    <div className='title'>Citizens, Currencies &amp; Permission Roles (Signed in as {currentUser?.name})</div>
                    <div className='hkBody'>
                        <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                            <input
                                type='text'
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder='Search username...'
                                style={{ flex: 1, padding: '6px 8px', border: '1px solid #94a3b8', borderRadius: '4px' }}
                            />
                            <button className='hkBtn' onClick={() => loadOverview(search)}>
                                Search
                            </button>
                        </div>

                        {editUser && (
                            <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '12px', marginBottom: '14px' }}>
                                <strong style={{ display: 'block', marginBottom: '8px' }}>Editing User: {editUser.name}</strong>
                                <div className='hkFormGrid'>
                                    <div className='hkField'>
                                        <label>Motto</label>
                                        <input
                                            value={editUser.motto ?? ''}
                                            onChange={(e) => setEditUser({ ...editUser, motto: e.target.value })}
                                        />
                                    </div>
                                    <div className='hkField'>
                                        <label>Roles (comma-separated, e.g. developer)</label>
                                        <input
                                            value={roleInput}
                                            onChange={(e) => setRoleInput(e.target.value)}
                                            placeholder='developer'
                                        />
                                    </div>
                                    <div className='hkField'>
                                        <label>Credits</label>
                                        <input
                                            type='number'
                                            value={editUser.credits}
                                            onChange={(e) => setEditUser({ ...editUser, credits: e.target.value })}
                                        />
                                    </div>
                                    <div className='hkField'>
                                        <label>Duckets</label>
                                        <input
                                            type='number'
                                            value={editUser.duckets}
                                            onChange={(e) => setEditUser({ ...editUser, duckets: e.target.value })}
                                        />
                                    </div>
                                    <div className='hkField'>
                                        <label>Diamonds</label>
                                        <input
                                            type='number'
                                            value={editUser.diamonds}
                                            onChange={(e) => setEditUser({ ...editUser, diamonds: e.target.value })}
                                        />
                                    </div>
                                    <div className='hkField'>
                                        <label>Reset Password (leave blank to keep)</label>
                                        <input
                                            type='password'
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            placeholder='Optional new password'
                                        />
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                    <button className='hkBtn green' onClick={saveUser}>
                                        Save Changes
                                    </button>
                                    <button className='hkBtn' onClick={() => setEditUser(null)}>
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        )}

                        <table className='hkTable'>
                            <thead>
                                <tr>
                                    <th>User</th>
                                    <th>Roles</th>
                                    <th>Credits</th>
                                    <th>Duckets</th>
                                    <th>Diamonds</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(data?.users ?? []).map((u) => (
                                    <tr key={u.id}>
                                        <td>
                                            <strong>{u.name}</strong>
                                            <div style={{ color: '#64748b', fontSize: '11px' }}>{u.motto}</div>
                                        </td>
                                        <td>
                                            {u.roles.length > 0
                                                ? u.roles.map((r) => (
                                                      <span key={r} className='hkBadge'>
                                                          {r}
                                                      </span>
                                                  ))
                                                : 'Citizen'}
                                        </td>
                                        <td>{u.credits}</td>
                                        <td>{u.duckets}</td>
                                        <td>{u.diamonds}</td>
                                        <td>{u.online ? 'Online' : 'Offline'}</td>
                                        <td>
                                            <button
                                                className='hkBtn'
                                                onClick={() => {
                                                    setEditUser({ ...u });
                                                    setRoleInput(u.roles.join(', '));
                                                }}
                                            >
                                                Edit
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {tab === 'articles' && (
                <div className='box'>
                    <div className='title lightBlue'>Publish &amp; Manage Frontpage News Articles</div>
                    <div className='hkBody'>
                        <div className='hkFormGrid'>
                            <div className='hkField'>
                                <label>Article Title</label>
                                <input
                                    value={articleTitle}
                                    onChange={(e) => setArticleTitle(e.target.value)}
                                    placeholder='Welcome to Pixel63 R63B!'
                                />
                            </div>
                            <div className='hkField'>
                                <label>Banner Image URL</label>
                                <input
                                    value={articleBanner}
                                    onChange={(e) => setArticleBanner(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className='hkField' style={{ marginBottom: '10px' }}>
                            <label>Article Content</label>
                            <textarea
                                rows={4}
                                value={articleContent}
                                onChange={(e) => setArticleContent(e.target.value)}
                                placeholder='Write hotel announcement...'
                            />
                        </div>
                        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                            <button className='hkBtn green' onClick={saveArticle}>
                                {articleId ? 'Update Article' : 'Publish Article'}
                            </button>
                            {articleId && (
                                <button
                                    className='hkBtn'
                                    onClick={() => {
                                        setArticleId('');
                                        setArticleTitle('');
                                        setArticleContent('');
                                    }}
                                >
                                    Clear
                                </button>
                            )}
                        </div>

                        <table className='hkTable'>
                            <thead>
                                <tr>
                                    <th>Title</th>
                                    <th>Published</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(data?.articles ?? []).map((a) => (
                                    <tr key={a.id}>
                                        <td>{a.title}</td>
                                        <td>{new Date(a.createdAt).toLocaleString()}</td>
                                        <td style={{ display: 'flex', gap: '6px' }}>
                                            <button
                                                className='hkBtn'
                                                onClick={() => {
                                                    setArticleId(a.id);
                                                    setArticleTitle(a.title);
                                                    setArticleBanner(a.bannerUrl);
                                                    setArticleContent(a.content);
                                                }}
                                            >
                                                Edit
                                            </button>
                                            <button className='hkBtn red' onClick={() => deleteArticle(a.id)}>
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {tab === 'rooms' && (
                <div className='box'>
                    <div className='title'>Hotel Rooms (Public &amp; Guest Rooms)</div>
                    <div className='hkBody'>
                        <table className='hkTable'>
                            <thead>
                                <tr>
                                    <th>Room Name</th>
                                    <th>Type</th>
                                    <th>Access</th>
                                    <th>Max Users</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(data?.rooms ?? []).map((r) => (
                                    <tr key={r.id}>
                                        <td>
                                            <strong>{r.name}</strong>
                                            <div style={{ color: '#64748b', fontSize: '11px' }}>{r.description}</div>
                                        </td>
                                        <td>{r.type}</td>
                                        <td>{r.lock}</td>
                                        <td>{r.maxUsers}</td>
                                        <td style={{ display: 'flex', gap: '6px' }}>
                                            <button className='hkBtn' onClick={() => toggleRoomType(r)}>
                                                Set {r.type === 'public' ? 'Private' : 'Public'}
                                            </button>
                                            <button className='hkBtn red' onClick={() => deleteRoom(r.id)}>
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {tab === 'settings' && (
                <div className='box'>
                    <div className='title'>Hotel Settings (TiDB Cloud `hotel_settings`)</div>
                    <div className='hkBody'>
                        <div className='hkFormGrid'>
                            <div className='hkField'>
                                <label>Setting Variable</label>
                                <input
                                    value={settingKey}
                                    onChange={(e) => setSettingKey(e.target.value)}
                                    placeholder='e.g. hotel.reception.room'
                                />
                            </div>
                            <div className='hkField'>
                                <label>Value</label>
                                <input
                                    value={settingValue}
                                    onChange={(e) => setSettingValue(e.target.value)}
                                    placeholder='Value'
                                />
                            </div>
                        </div>
                        <button className='hkBtn green' style={{ marginBottom: '14px' }} onClick={saveSetting}>
                            Save Setting
                        </button>

                        <table className='hkTable'>
                            <thead>
                                <tr>
                                    <th>Variable</th>
                                    <th>Value</th>
                                    <th>Edit</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(data?.settings ?? []).map((s) => (
                                    <tr key={s.key}>
                                        <td>
                                            <code>{s.key}</code>
                                        </td>
                                        <td>{String(s.value ?? '')}</td>
                                        <td>
                                            <button
                                                className='hkBtn'
                                                onClick={() => {
                                                    setSettingKey(s.key);
                                                    setSettingValue(String(s.value ?? ''));
                                                }}
                                            >
                                                Select
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {tab === 'feedback' && (
                <div className='box'>
                    <div className='title'>In-Game Citizen Feedback Reports</div>
                    <div className='hkBody'>
                        <table className='hkTable'>
                            <thead>
                                <tr>
                                    <th>Area</th>
                                    <th>Description</th>
                                    <th>Submitted</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(data?.feedback ?? []).map((f) => (
                                    <tr key={f.id}>
                                        <td>{f.area}</td>
                                        <td>{f.description}</td>
                                        <td>{new Date(f.createdAt).toLocaleString()}</td>
                                    </tr>
                                ))}
                                {(data?.feedback ?? []).length === 0 && (
                                    <tr>
                                        <td colSpan={3}>No feedback tickets submitted yet.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default HousekeepingPage;
