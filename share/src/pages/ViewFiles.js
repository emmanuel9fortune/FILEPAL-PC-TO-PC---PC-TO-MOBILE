import React, { useEffect, useState } from 'react'
import { FaArrowLeft} from 'react-icons/fa';
import { useParams } from 'react-router';
import MiniSideBar from '../components/MiniSideBar';
import FileSideBar from '../components/FileSideBar';
import Selected from '../components/Selected';
import Filed from '../components/Filed';

function ViewFiles() {

  const {path} = useParams()

  const [files, setfiles] = useState([])

  useEffect(()=>{
    const func=async()=>{
        const file = await window.electronAPI.ipcRenderer.invoke('read-folder', path);
        setfiles(file)
    }
    func()
  },[path])


  
    

  return (
    <div className='main_container'>
        <Selected/>
        <MiniSideBar/>
        <FileSideBar/>
        <div className='main_container_body' >
            
            <div className='main_download_container_'>
                <p style={{margin:'0px 15px', fontSize:'16px', position:'fixed', top:'0', width:'100%', backgroundColor:'#212121', zIndex:1000, display:'flex', alignItems:'center', textDecorationLine:'underline', cursor:'pointer', userSelect:'none'}} onClick={()=> window.history.back()} > 
                <FaArrowLeft style={{margin:'0 10px'}} />
                {path}
                </p>
                {files.map((file, index) => {

                    if(['.sql', '.html', '.js', '.doc', '.json', '.webp', '.pdf', '.exe', '.apk', '.msi', '.mp3', '.wav', '.webm', '.zip', '.mp4', '.txt'].includes(file.type) || file.content?.startsWith('data:image') || file.isDirectory ){
                        return (
                            <Filed key={index} file={file} />
                        )
                    }else{
                        return null;
                    }
                })}
            </div>
        </div>
    </div>
  )
}

export default ViewFiles