import React from 'react'
import MiniSideBar from '../components/MiniSideBar'
import FileSideBar from '../components/FileSideBar'
import Register from './Register'
import Downloads from './Downloads';
import Selected from '../components/Selected';

function FileShare() {
    const Name = localStorage.getItem('name')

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
           <Downloads />
        </div>
    </div>
  )
}

export default FileShare