import React from 'react'
import Selected from '../components/Selected'
import MiniSideBar from '../components/MiniSideBar'
import FileSideBar from '../components/FileSideBar'
import Register from './Register'
import { useState } from 'react'
import { useEffect } from 'react'
import Filed from '../components/Filed'

function Desktop() {
  
    const Name = localStorage.getItem('name')

    const [files, setFiles] = useState([]);
    
    useEffect(() => {
        window.electronAPI.getDesktopFiles().then(setFiles);
    }, []);

    if(!Name){
      return(
      <div className='main_container'>
          <Selected/>
          <MiniSideBar/>
          <FileSideBar />
          <div className='main_container_body' >            
            <Register/>
          </div>
      </div>
      )      
    }
    

  return (
    <div className='main_container'>
        <Selected/>
        <MiniSideBar/>
        <FileSideBar />
        <div className='main_container_body' >
            <div className='main_download_container_'>
                <h3 style={{margin:'0px 15px', fontSize:'25px', position:'fixed', top:'0', width:'100%', backgroundColor:'#212121', zIndex:1000}} >Desktop</h3>
                {files.map((file, index) => {

                    if(['.sql', '.html', '.js', '.doc', '.json', '.webp', '.pdf', '.exe', '.apk', '.msi', '.mp3', '.wav', '.webm', '.zip', '.mp4', '.txt', '.lnk'].includes(file.type) || file.content?.startsWith('data:image') || file.isDirectory ){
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

export default Desktop