import React, { useState } from 'react'
import DeviceProgress from './DeviceProgress'
import { useDispatch } from 'react-redux';
import { emptyCart } from '../features/cartSlice';

function Devices({setProgress, device, getPaths, progress, handleSend, setTransferProgress, transferProgress}) {
  
    const dispatch = useDispatch()

    const [sendingTo, setSendingTo] = useState(null);
    
      const sendFiles = async () => {
        setSendingTo(device.ip);
        setProgress(0);
        setTransferProgress(0);

        window.electronAPI.onWsProgress((data) => {
          console.log(data);
          
          setProgress(data.percent);
          setTransferProgress(data.percent);
        });

        window.electronAPI.onWsComplete((data) => {
        });
    
        // 👇 allow React to paint UI first
        await new Promise((r) => setTimeout(r, 50));
    
        try {
          
            await window.electronAPI.sendFiles({
              filePaths: getPaths,
              targetIP: device.ip,
            });
           
            // window.electronAPI.onTcpProgress((data) => {
            //   setProgress(data.percent);
            //   setTransferProgress(data.percent);
            // });
    
            // window.electronAPI.onTcpComplete((data) => {
            //   console.log("Done:", data.fileName);
            // });
        } finally {
          setSendingTo(null);
          setTransferProgress(0);
          setProgress(0);
        }
      };
      

  return (
    <div
    className={`device-card`}

    onClick={() => getPaths?.length > 0 ? device.deviceType === "android" ? sendFiles() : handleSend(device.ip) : {}}
    >
    <DeviceProgress
        progress={transferProgress}
        icon={device.deviceType === "android" ? "📱" : "💻"}
        color={device.deviceType === "android" ? "#007AFF" : "#34C759"}
    />

    <div className="device-name">
        {device.name}
    </div>

    <div className="device-status">
        Available
        {
          progress > 0 && (
            <span style={{margin:'0 10px'}} >{progress}%</span>
          )
        }
    </div>
    </div>
  )
}

export default Devices