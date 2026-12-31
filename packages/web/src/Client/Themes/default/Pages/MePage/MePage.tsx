import { useContext, useEffect, useRef, useState } from 'react';
import './MePage.css';
import { ThemeContext } from '../../ThemeProvider';
import { useLocation, useNavigate } from 'react-router';
import Button from '../../Components/Button';
import creditIcon from '../../Images/me/creditIcon.png'
import ducketsIcon from '../../Images/me/duckets.png';
import keyIcon from '../../Images/me/key.gif'
import clockIcon from '../../Images/me/clock.gif'
import discordIcon from '../../Images/me/discord.png'
import diamondsIcon from '../../Images/me/diamonds.png'
import NewsContainer from '../../Components/NewsContainer/NewsContainer';
import UnknowUserImage from '../../Images/unknow_user.gif';

// TODO: add type declarations
//@ts-expect-error
import { FigureAssets, Figure } from "@pixel63/game";

const MePage = () => {
    const navigate = useNavigate();
    
    const figureCanvasRef = useRef<HTMLCanvasElement>(null);

    const [myAvatar, setMyAvatar] = useState<string>(UnknowUserImage);

    const { state: { currentUser }, dispatch } = useContext(ThemeContext);

    useEffect(() => {
        if (!currentUser) {
            navigate("/");
        } else {
            if(figureCanvasRef.current) {
                FigureAssets.loadAssets().then(() => {
                    const figure = new Figure(currentUser.figureConfiguration, 2);

                    figure.renderToCanvas(0, false).then(({ figure }: any) => {
                        const context = figureCanvasRef.current?.getContext("2d");

                        if(!context) {
                            throw new Error();
                        }

                        context.canvas.width = figure.image.width;
                        context.canvas.height = figure.image.height;

                        context.drawImage(figure.image, 0, 0);
                    });
                });
            }
        }
    }, [figureCanvasRef, currentUser, navigate]);

    return (
        <div className='me_page resize'>
            <div className='grid'>
                <div className='grid_row'>
                    <div className='my_user'>
                        <div className='hotel_view'>
                            <div className='enter_button'>
                                <div className='bg'></div>
                                <Button color='green' size='medium' onClick={() => window.location.href = "/game"}>Enter Hotel <div className='arrow'></div></Button>
                            </div>
                        </div>
                        <div className='my_data'>
                            <div className='my_avatar'>
                                <div className='avatar'>
                                    <div className='avatar_img'>
                                        <canvas ref={figureCanvasRef} style={{
                                            transform: "translate(-84px, -60px)"
                                        }}/>
                                    </div>
                                </div>

                                <div className='motto'><span>{currentUser?.name}: </span> {currentUser?.motto}</div>
                            </div>

                            <div className='bank'>
                                <div className='row'><img src={creditIcon} alt="Credits Icon" /> <span>{currentUser?.credits}</span> Credits</div>
                                <div className='row'><img src={ducketsIcon} alt="Duckets Icon" /> <span>{currentUser?.duckets}</span> Duckets</div>
                                <div className='row'><img src={diamondsIcon} alt="Diamonds Icon" /> <span>{currentUser?.diamonds}</span> Diamonds</div>
                            </div>
                        </div>

                        <div className='row'>
                            <img src={keyIcon} alt="Key Icon" />
                            <div className='description'>
                                <h2>Hey {currentUser?.name}, safety first!</h2>
                                <p>Do not share any of your personal data with anyone on our game, you never know who you might encounter!</p>
                            </div>
                        </div>
                        <div className='row'>
                            <img src={discordIcon} alt="Discord Icon" />
                            <div className='description'>
                                <h2>Join our community!</h2>
                                <p>Be part of the adventure and join us by clicking <a href="/discord" target='_blank'>here</a>!</p>
                            </div>
                        </div>
                        <div className='row small'>
                            <img src={clockIcon} alt="Clock Icon" />
                            <div className='description'>
                                <p>Last signed in: {currentUser?.lastLogin ? (new Date(currentUser.lastLogin).toLocaleString()).replace(" ", " at ") : "Never"}</p>
                            </div>
                        </div>
                    </div>

                    <div className='box'>
                        <div className='title'>Pixel63 Habbo R63B Client</div>
                        <div className='content' style={{ padding: '8px 10px', lineHeight: 1.5, fontSize: '13px' }}>
                            Click <strong>Enter Hotel</strong> above to launch the authentic Habbo R63B client with full SWF furniture, wired triggers, pets, bots, groups, achievements, and dedicated Room Server WebSockets backed by TiDB Cloud.
                        </div>
                    </div>
                </div>

                <div className='grid_row'>
                    <NewsContainer />

                    <div className='box'>
                        <div className='title red'>Hotel Staff &amp; Administration</div>
                        <div className='content' style={{ padding: '8px 10px', lineHeight: 1.5, fontSize: '13px' }}>
                            {currentUser?.isStaff ? (
                                <>
                                    You are signed in with Staff permissions (<strong>{currentUser.roles?.join(', ')}</strong>). Open{' '}
                                    <a href='/housekeeping' onClick={(e) => { e.preventDefault(); navigate('/housekeeping'); }}>
                                        <strong>Web Housekeeping</strong>
                                    </a>{' '}
                                    or use the in-game <strong>Administration</strong> tool inside the R63B client to manage furniture, shop pages, badges, pets, reception, and hotel settings.
                                </>
                            ) : (
                                <>
                                    Meet our moderation and development team on the{' '}
                                    <a href='/staff' onClick={(e) => { e.preventDefault(); navigate('/staff'); }}>
                                        <strong>Staff Directory</strong>
                                    </a>{' '}
                                    page, or report feedback directly inside the R63B client.
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default MePage;