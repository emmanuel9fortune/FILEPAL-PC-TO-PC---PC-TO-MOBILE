import React from 'react'
import { FaFileAlt, FaFileArchive, FaFilePdf, FaFolderOpen, FaMusic, FaRegFileVideo, FaToolbox } from 'react-icons/fa';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router';
import { addToCart, removeFromCart } from '../features/cartSlice';

function Filed({file}) {

    const renderFile = () => {
        const { content, type, name } = file;

        //   if (!content) return <FaTools size={100} color='skyblue' />

        if (type?.startsWith('.mp4') || content?.startsWith('data:video')) {
            return <FaRegFileVideo size={80} color='skyblue' />
        }

        if (type?.startsWith('.zip') || content?.startsWith('data:video')) {
            return <FaFileArchive size={80} color='#9c85039c'/>;
        }

        if (['.exe', '.apk', '.msi', '.lnk'].includes(type)) {
            return <FaToolbox size={80} color='#96A8A1'/>;
        }

        if (['.mp3', '.wav', '.webm'].includes(type)) {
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

    

    const navigate = useNavigate()
    const dispatch = useDispatch()
    
    const handleAddToCart = (path, type, content) => {
        const cartItem = {
            id: path,
            name: path,
            quantity: 1,
            type,
            content
        };
        dispatch(addToCart(cartItem));
    };

    const cartItems = useSelector(state => state.cart.items);
    
    const handleRemove = (path) => {
        dispatch(removeFromCart(path));
    };

    
    const text = file.name;
    const limited = text.length > 15 ? text.slice(0, 15) + '...' : text;

    const geetItem = cartItems?.find((item)=> item?.name === file.path)
    
    function formatBytes(bytes) {
        if (bytes === 0) return '0 Bytes';

        const units = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        const k = 1024;
        const i = Math.floor(Math.log(bytes) / Math.log(k));

        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + units[i];
    }

    const sizeInBytes = file.size;
    const formatted = formatBytes(sizeInBytes);

  return (
    <>  
    {
        file.isDirectory ?
            <div 
                onDoubleClick={()=>navigate(`/view/${file.path}`)} 
                style={{ margin: '.5rem', padding: '.5rem', backgroundColor: geetItem ? '#3451f757' : '' }}
                onClick={()=> !geetItem ? handleAddToCart(file.path, file.type, file.content) : handleRemove(file.path, file.type, file.content)}
            >
                {renderFile(file)}
                <p style={{margin:'15px 0'}} title={file.name + " " + file.modified + " " + formatted} className='truncate'>{limited}</p>
            </div>
        :
            <div 
                style={{ margin: '.5rem', padding: '.5rem', backgroundColor: geetItem ? '#3451f757' : ''  }}
                onClick={()=> !geetItem ? handleAddToCart(file.path, file.type, file.content) : handleRemove(file.path, file.type, file.content)}
            >
                {renderFile(file)}
                <p style={{margin:'15px 0'}} title={file.name + " " + file.modified + " " + formatted} className='truncate'>{limited}</p>
            </div>
    }
    </>
  )
}

export default Filed