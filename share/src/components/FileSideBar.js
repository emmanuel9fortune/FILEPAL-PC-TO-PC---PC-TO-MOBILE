import axios from 'axios';
import React, { useEffect, useState } from 'react'
import { FaDesktop, FaDownload, FaFileAlt, FaFileVideo, FaImage, FaLink, FaMusic, FaTimes, FaUserAlt, FaUsers } from 'react-icons/fa'
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router';
import { toast } from 'react-toastify';
import {selectid, setids} from '../features/idSlice'
import { setreloads } from '../features/reloadSlice';
import logo from '../img/logo.png'

function FileSideBar() {
    const [bonjourName, setBonjourName] = useState('');
    const reload = useSelector((state) => state.reload.reload);

    useEffect(() => {
        async function fetchBonjourName() {
            if (window.electronAPI?.ipcRenderer) {
            const name = await window.electronAPI.ipcRenderer.invoke('get-bonjour-name');
            setBonjourName(name || '');
            } else {
            console.warn("Not running in Electron. ipcRenderer is not available.");
            }
        }

        fetchBonjourName();
    }, [reload]);

    const navigate = useNavigate()

    
    const [name, setname] = useState('')

    const handlePing =async(ip)=>{
        try {
            await axios.post(`http://${ip}:4000/ping`).then()
        } catch (error) {
            console.log(error);
            
        }
    }

    const dispatch = useDispatch()

    const handleConnect =async()=>{
        try {
            await axios.post('http://localhost:4000/check-device', {name}).then(async(res)=>{
            console.log(res);
            
            if(res.data.success){
                dispatch(
                    setids({
                        name: res.data.ip,
                        user: name
                    })
                )
                toast.success('CONNECTED')
                handlePing(res.data.ip)
            }else{
                toast.error('NOT CONNECTED')
            }
        })
        } catch (error) {
            console.log(error);
            
        }
    }

    const [connect, setconnect] = useState(false) 
    const [cname, setcname] = useState(false) 
    const id = useSelector(selectid)
    
    const location = useLocation();
    const getname = localStorage.getItem('name')

    const [name1, setname1] = useState(getname || '') 

    const handleRegister =()=>{
        if(name1.trim()){
            if (window.electronAPI?.ipcRenderer) {
                window.electronAPI.ipcRenderer.send('set-bonjour-name', name1.trim());
                dispatch(setreloads(Date.now()));
                localStorage.setItem('name', name1.trim());
                setcname(false);
                toast.success('App Name Saved');
            } else {
                console.warn("Not running in Electron — skipping Bonjour setup.");
            }
        }else{
            toast.error('Enter App Name')
        }
    }

    const [recentFiles, setRecentFiles] = useState([]);

    useEffect(() => {
        async function fetchRecent() {
        try {
            const files = await window.electronAPI.getRecentFilePalFiles();
            setRecentFiles(files);
        } catch (err) {
            console.error('Failed to fetch recent files:', err);
        }
        }

        fetchRecent();
    }, []);

  return (
    <>
        {
            !connect ?
                !cname ?
                    <div className='fileSideBar' >
                        <img src={logo} style={{width:'100px', borderRadius:'20px', margin:'20px 0'}} alt='' />
                        {
                            recentFiles?.length > 0 &&
                            <p>Recently added {recentFiles?.length}</p>
                        }

                        <div style={location.pathname === '/' ? {backgroundColor:'#aaaaaa33', color:'#000'} : {}} onClick={()=>navigate('/')} >
                            <FaDownload color={location.pathname === '/' ? '#fff' :'#fff'}/>
                            <p style={{color: location.pathname === '/' ? '#fff' :'#fff'}}>Downloads</p>
                        </div>
                        <div style={location.pathname === '/desktop' ? {backgroundColor:'#aaaaaa33', color:'#000'} : {}} onClick={()=>navigate('/desktop')} >
                            <FaDesktop color={location.pathname === '/desktop' ? '#fff' :'#fff'}/>
                            <p style={{color: location.pathname === '/desktop' ? '#fff' :'#fff'}}>Desktop</p>
                        </div>
                        <div style={location.pathname === '/documents' ? {backgroundColor:'#aaaaaa33', color:'#fff'} : {}} onClick={()=>navigate('/documents')}>
                            <FaFileAlt color={location.pathname === '/documents' ? '#fff' :'#fff'}/>
                            <p style={{color: location.pathname === '/documents' ? '#fff' :'#fff'}}>Documents</p>
                        </div>
                        <div style={location.pathname === '/pictures' ? {backgroundColor:'#aaaaaa33', color:'#fff'} : {}} onClick={()=>navigate('/pictures')}>
                            <FaImage color={location.pathname === '/pictures' ? '#fff' :'#fff'}/>
                            <p style={{color: location.pathname === '/pictures' ? '#fff' :'#fff'}}>Pictures</p>
                        </div>
                        <div style={location.pathname === '/music' ? {backgroundColor:'#aaaaaa33', color:'#fff'} : {}} onClick={()=>navigate('/music')}>
                            <FaMusic color={location.pathname === '/music' ? '#fff' :'#fff'}/>
                            <p style={{color: location.pathname === '/music' ? '#fff' :'#fff'}}>Music</p>
                        </div>
                        <div style={location.pathname === '/videos' ? {backgroundColor:'#aaaaaa33', color:'#fff'} : {}} onClick={()=>navigate('/videos')}>
                            <FaFileVideo color={location.pathname === '/videos' ? '#fff' :'#fff'}/>
                            <p style={{color: location.pathname === '/videos' ? '#fff' :'#fff'}}>Videos</p>
                        </div>
                        
                        
                        <div style={{width:'90%', border:'none', backgroundColor:'transparent'}} onClick={()=>setcname(true)} className='user_info' >
                            <FaUserAlt color='#fff' />
                            <h4 style={{margin:' 0 10px', textTransform:'none'}} >{bonjourName}</h4>
                        </div>


                    </div>
                :
                <div className='fileSideBar' style={{padding: 0}} >
                    <div className='register_container1'>
                        <div style={{width:'100%'}}>
                            <div onClick={()=>setcname(false)} title='Close' >
                                <FaTimes size={25} color='#fff'/>
                            </div>
                        </div>
                        <div className='spacer'></div>
                        <div className='spacer'></div>
                        <FaUserAlt color='goldenrod' size={100} />
                        <p style={{margin:'20px 0'}} >Enter New App Name e.g (my_app_name)</p>
                        <div className='spacer' ></div>
                        <input 
                            placeholder="My_App_Name" 
                            value={name1} 
                            onChange={(e) => {
                                const filtered = e.target.value.replace(/[^a-zA-Z_]/g, '');
                                setname1(filtered);
                            }}
                        />
                        <button onClick={handleRegister} >SAVE</button>

                        <p>{id?.user ? `Connected to ${id?.user}` : ''}</p>
                    </div>
                </div>
            :
            <div className='fileSideBar' style={{padding: 0}} >
                <div className='register_container1'>
                    <div style={{width:'100%'}}>
                        <div onClick={()=>setconnect(false)} title='Close' >
                            <FaTimes size={25} color='#fff'/>
                        </div>
                    </div>
                    <div className='spacer'></div>
                    <div className='spacer'></div>
                    <FaLink color='goldenrod' size={100} />
                    <p style={{margin:'20px 0'}} >Enter your Friend Name e.g (my_app_name)</p>
                    <div className='spacer' ></div>
                    <input 
                        placeholder="My_App_Name" 
                        value={name} 
                        onChange={(e) => {
                            const filtered = e.target.value.replace(/[^a-zA-Z_]/g, '');
                            setname(filtered);
                        }}
                    />
                    <button onClick={handleConnect} >CONNECT</button>

                    <p>{id?.user ? `Connected to ${id?.user}` : ''}</p>
                </div>
            </div>
        }
    </>
    
  )
}

export default FileSideBar