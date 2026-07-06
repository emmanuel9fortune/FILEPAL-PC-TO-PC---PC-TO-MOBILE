import React, { useState } from 'react'
import { FaExclamationTriangle } from 'react-icons/fa'
import { toast } from 'react-toastify'
import { setreloads } from '../features/reloadSlice'
import { useDispatch } from 'react-redux'

function Register() {

    const [name, setname] = useState('') 
    const dispatch = useDispatch()

    const handleRegister =()=>{
        if(name.trim()){
            if (window.electronAPI?.ipcRenderer) {
                window.electronAPI.ipcRenderer.send('set-bonjour-name', name.trim());
                dispatch(setreloads(Date.now()));
                localStorage.setItem('name', name)
                window.location.reload()
            } else {
                console.warn("Not running in Electron — skipping Bonjour setup.");
            }
        }else{
            toast.error('Enter App Name')
        }
    }

  return (
    <div className='register_container'>
        <FaExclamationTriangle color='goldenrod' size={100} />
        <p>Set up your App Name e.g (my_app_name)</p>
        <div className='spacer' ></div>
        <input 
            placeholder="My_App_Name" 
            value={name} 
            onChange={(e) => {
                const filtered = e.target.value.replace(/[^a-zA-Z_]/g, '');
                setname(filtered);
            }}
        />
        <button onClick={handleRegister} >REGISTER</button>
    </div>
  )
}

export default Register