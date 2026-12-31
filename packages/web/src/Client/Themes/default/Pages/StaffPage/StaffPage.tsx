import { useEffect, useState } from 'react';
import '../CommunityPage/CommunityPage.css';
import NewsContainer from '../../Components/NewsContainer/NewsContainer';
import CommunityUser from '../../Components/Community/CommunityUser';

type StaffMember = {
    id: string;
    name: string;
    motto: string;
    online: boolean;
    figureConfiguration: any;
    roles: string[];
};

const StaffPage = () => {
    const [staff, setStaff] = useState<StaffMember[]>([]);

    useEffect(() => {
        fetch('/api/staff')
            .then((r) => r.json())
            .then((list) => {
                if (Array.isArray(list)) {
                    setStaff(list);
                }
            })
            .catch(() => {});
    }, []);

    return (
        <div className='communityPage resize'>
            <div className='grid'>
                <div className='gridRow'>
                    <div className='box randomUsers'>
                        <div className='title'>Hotel Staff &amp; Developers</div>
                        <div className='onlines'>
                            {staff.map((member) => (
                                <CommunityUser
                                    key={member.id}
                                    name={`${member.name} (${member.roles.join(', ')})`}
                                    motto={`${member.online ? '[ONLINE] ' : '[OFFLINE] '}${member.motto ?? ''}`}
                                    figureConfiguration={member.figureConfiguration}
                                />
                            ))}
                            {staff.length === 0 && (
                                <div style={{ padding: '14px', fontSize: '13px', color: '#555' }}>
                                    No staff roles assigned yet. Run <code>npm run setup:tidb</code> to seed the Admin staff founder account.
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className='gridRow'>
                    <NewsContainer />
                </div>
            </div>
        </div>
    );
};

export default StaffPage;
