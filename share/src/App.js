import React from 'react'
import './App.css'
import {HashRouter as Router, Routes, Route} from 'react-router-dom'
import FileShare from './pages/FileShare'
import { ToastContainer } from 'react-toastify'
import Documents from './pages/Documents'
import Pictures from './pages/Pictures'
import Music from './pages/Music'
import Videos from './pages/Videos'
import ViewFiles from './pages/ViewFiles'
import Selections from './pages/Selections'
import Desktop from './pages/Desktop'
import ChatApp from './pages/Chat'

function App() {

  return (
    <>
      <ToastContainer theme='dark' />
      <Router>
        <Routes>
          <Route path='/' element={<FileShare/>}/>
          <Route path='/chat' element={<ChatApp/>}/>
          <Route path='/desktop' element={<Desktop/>}/>
          <Route path='/documents' element={<Documents/>}/>
          <Route path='/pictures' element={<Pictures/>}/>
          <Route path='/music' element={<Music/>}/>
          <Route path='/videos' element={<Videos/>}/>
          <Route path='/selected' element={<Selections/>}/>
          <Route path='/view/:path' element={<ViewFiles/>}/>
        </Routes>
      </Router>
    </>
  )
}

export default App