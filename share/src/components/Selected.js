import React, {useEffect, useState} from 'react'
import { useDispatch, useSelector } from 'react-redux';
import { emptyCart } from '../features/cartSlice';
import { FaEye, FaTimes } from 'react-icons/fa';
import { useNavigate } from 'react-router';
import {selectid} from '../features/idSlice'
import { toast } from 'react-toastify';
import DeviceProgress from './DeviceProgress';
import Devices from './Devices';


function Selected() {

  const cartItems = useSelector(state => state.cart.items);

  const dispatch = useDispatch()

  const handleDelete=()=>{
    dispatch(emptyCart())
  } 

  const navigate = useNavigate()
  
  const getPaths = cartItems?.map((res) => res.path || res.uri || res.name);
  const id = useSelector(selectid)

  const handleSends = async (id) => {
    
    const result = await window.electronAPI.ipcRenderer.invoke('send-files-http', {
      filePaths: getPaths,
      targetIP: id,
    });

    
    window.electronAPI.onUploadProgress((data) => {
      console.log(data);
      
      setProgress(data.percent);
      setTransferProgress(data.percent);
    });

    window.electronAPI.onUploadComplete((data) => {
      console.log("Done:", data.fileName);
    });
    // console.log(result);  
  };

  const [showSendSheet, setShowSendSheet] = useState(false);
  const [nearbyDevices, setNearbyDevices] = useState([]);
  const [transferProgress, setTransferProgress] = useState(0);

  async function handleSend() {
      const foundDevices = await window.electronAPI.scanDevices();

      setNearbyDevices(foundDevices);
      setShowSendSheet(true);

  }

  const [progress, setProgress] = useState(0);
  // Listen for progress and result
    useEffect(() => {
      window.electronAPI.onUploadComplete((data) => {
        alert(`✅ Successfully sent ${data?.count || ''} files!`);
      });

      window.electronAPI.onUploadError((msg) => {
        alert(`❌ Upload failed: ${msg}`);
      });

      return () => {
        window.electronAPI.removeAllListeners();
      };
    }, []);

  

  // useEffect(() => {
  //   window.electronAPI.onTcpProgress((data) => {
  //     console.log("Progress:", data.percent);
  //     setProgress(data.percent);
  //   });

  //   window.electronAPI.onTcpComplete((data) => {
  //     console.log("Done:", data.fileName);
  //   });
  // }, []);



  return (
    <> 
      {
        Object.keys(cartItems)?.length > 0 &&
        <div className='changes_count' >
            <div onClick={()=>navigate('/selected')} title='View' style={{marginLeft:'10px', cursor:'pointer'}} >
                <FaEye size={20} color='#fff' />
            </div>
            <p>{Object.keys(cartItems)?.length} {Object.keys(cartItems)?.length > 1 ? 'items' : 'item'} selected. Click to Send</p>
            
            <button onClick={handleSend} >SEND</button>

            <div onClick={handleDelete} title='Clear Selections' style={{marginLeft:'10px', cursor:'pointer'}} >
              <FaTimes size={30} color='#fff' />
            </div>
            
            <progress style={{position:'absolute', bottom:'-5px', width:'100%', left:0, height:'10px'}} value={progress} max={100}></progress>
        </div> 
      }

      {showSendSheet && (
        <div className="sheet-overlay">
          <div className="sheet">

            <div className="sheet-header">
              <h2>Send with FilePal</h2>
              <button
                className="done-btn"
                onClick={() => setShowSendSheet(false)}
              >
                Done
              </button>
            </div>

            <div className="section">
              <h3>Nearby Devices</h3>

              <div 
                className="device-grid"
                style={{padding: '20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px'}}
              >
                {nearbyDevices.map((device, i) => (
                  <Devices key={i} setProgress={setProgress} handleSend={handleSends} transferProgress={transferProgress} setTransferProgress={setTransferProgress} progress={progress} device={device} getPaths={getPaths} />
                ))}
              </div>
            </div>

          </div>
        </div>
      )}
    </>
  )
}

export default Selected