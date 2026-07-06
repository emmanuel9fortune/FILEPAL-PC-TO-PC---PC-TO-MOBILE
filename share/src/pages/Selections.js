import React from 'react'
import MiniSideBar from '../components/MiniSideBar';
import FileSideBar from '../components/FileSideBar';
import { removeFromCart } from '../features/cartSlice';
import { useDispatch, useSelector } from 'react-redux';
import { FaArrowLeft, FaFileAlt, FaFileArchive, FaFilePdf, FaFolderOpen, FaMusic, FaRegFileVideo, FaToolbox } from 'react-icons/fa';
import Selected from '../components/Selected';

function Selections() {

     const renderFile = (file) => {
        const { content, type, name } = file;

        //   if (!content) return <FaTools size={100} color='skyblue' />

        if (type?.startsWith('.mp4') || content?.startsWith('data:video')) {
            return <FaRegFileVideo size={80} color='skyblue' />
        }

        if (type?.startsWith('.zip') || content?.startsWith('data:video')) {
            return <FaFileArchive size={80} color='#9c85039c'/>;
        }

        if (['.exe', '.apk', '.msi'].includes(type)) {
            return <FaToolbox size={80} color='#96A8A1'/>;
        }

        if (['.mp3', '.wav', '.webm',].includes(type) && content) {
            return <FaMusic size={80} color='purple'/>;
        }

        if (type?.startsWith('.pdf')) {
            return <div style={{position:'relative'}}>
                <FaFilePdf color='red' size={70} />
            </div>;
        }

        if (content?.startsWith('data:image')) {
            return <img src={content} alt={name} width="300" />;
        }

        if (typeof content === 'string' || ['.sql', '.html', '.js', '.doc', '.json', '.webp', '.txt'].includes(type)) {
            return <FaFileAlt size={80} color='white'/>;
        }

        if (file.isDirectory) return <FaFolderOpen size={70} color='goldenrod' />;

        return ;
    };
    
    const dispatch = useDispatch()

    const cartItems = useSelector(state => state.cart.items);
    
    const handleRemove = (path) => {        
        const id = path
        dispatch(removeFromCart(id));
    };

  return (
    <div className='main_container'>
        <Selected/>
        <MiniSideBar/>
        <FileSideBar/>
        <div className='main_container_body' >
            
            <div className='main_download_container_'>
                <h3 style={{margin:'0px 15px', fontSize:'25px', position:'fixed', top:'0', width:'100%', backgroundColor:'#212121', zIndex:1000, display:'flex', alignItems:'center', textDecorationLine:'underline', cursor:'pointer', userSelect:'none'}} onClick={()=> window.history.back()} > 
                    <FaArrowLeft style={{margin:'0 10px'}} />
                    SELECTED FILES
                </h3>
                {cartItems.map((file, index) => {
                    const text = file.name;
                    const limited = text.length > 15 ? text.slice(0, 15) + '...' : text;

                    if(['.sql', '.html', '.js', '.doc', '.json', '.webp', '.pdf', '.exe', '.apk', '.msi', '.mp3', '.wav', '.webm', '.zip', '.mp4', '.txt'].includes(file.type) || file.content?.startsWith('data:image') || file.isDirectory ){
                        if(file.isDirectory){
                        return (
                            <div 
                                key={index} 
                                style={{ margin: '.5rem', padding: '.5rem', backgroundColor:'#3451f757' }}
                                onClick={()=> handleRemove(file.name)}
                            >
                                {renderFile(file)}
                                <p style={{margin:'15px 0'}} title={file.name} className='truncate'>{limited}</p>
                            </div>
                        )
                    }else{
                        return (
                            <div 
                                key={index} 
                                style={{ margin: '.5rem', padding: '.5rem', backgroundColor: '#3451f757' }}
                                onClick={()=> handleRemove(file.name)}
                            >
                                {renderFile(file)}
                                <p style={{margin:'15px 0'}} title={file.name} className='truncate'>{limited}</p>
                            </div>
                        )
                      }
                    }else{
                        return null;
                    }
                })}
            </div>
        </div>
    </div>
  )
}

export default Selections