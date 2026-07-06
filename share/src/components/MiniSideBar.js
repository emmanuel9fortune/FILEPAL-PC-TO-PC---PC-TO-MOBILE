import React from 'react'
import { FaComments, FaFileAlt } from 'react-icons/fa'
import { useNavigate } from 'react-router'

function MiniSideBar({size}) {
  const navigate = useNavigate()

  return (
    <div style={{width: `${size}%`}} className='mini_sidebar' >
        <div title='Send Files' onClick={()=>navigate('/')} >
            <FaFileAlt  size={20} color='#fff' />
        </div>

        <div onClick={()=>navigate('/chat')} title='Send Text'>
            <FaComments size={20} color='#fff' />
        </div>
    </div>
  )
}

export default MiniSideBar