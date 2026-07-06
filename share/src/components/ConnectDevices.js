import React, { useState } from 'react'
import DeviceProgress from './DeviceProgress'
import { useDispatch } from 'react-redux';
import { emptyCart } from '../features/cartSlice';
import { addTofrnd } from '../features/friendSlice';

function ConnectDevices({device, setShowSendSheet}) {
  
    const dispatch = useDispatch()
        
    const handleAddToCart = () => {
        const frnd = {
            id: device?.ip,
            name: device?.name,
            lastMessage: 'New connection',
            time: Date.now().toString(),
            unread: 0,
        };
        dispatch(addTofrnd(frnd));
        setShowSendSheet(false)
    };

  return (
    <div
    className={`device-card`}
    onClick={handleAddToCart}
    >
    <DeviceProgress
        progress={0}
        icon={device.deviceType === "android" ? "📱" : "💻"}
        color={device.deviceType === "android" ? "#007AFF" : "#34C759"}
    />

    <div className="device-name">
        {device.name}
    </div>

    <div className="device-status">
        Available
    </div>
    </div>
  )
}

export default ConnectDevices