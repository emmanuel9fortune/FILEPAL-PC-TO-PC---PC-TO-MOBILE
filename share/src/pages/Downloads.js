import React, { useEffect, useState } from 'react'
import Filed from '../components/Filed';

function Downloads() {    
    const [files, setFiles] = useState([]);

    useEffect(() => {
        window.electronAPI.getDownloadFiles().then(setFiles);
    }, []);




  return (
     <div className='main_download_container_'>
        <h3 style={{margin:'0px 15px', fontSize:'25px', position:'fixed', top:'0', width:'100%', backgroundColor:'#212121', zIndex:1000}} >Downloads</h3>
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
  )
}

export default Downloads