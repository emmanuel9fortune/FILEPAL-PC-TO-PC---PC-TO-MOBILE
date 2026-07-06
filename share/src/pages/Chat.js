import React, { useEffect, useState } from "react";
import MiniSideBar from "../components/MiniSideBar";
import { FaCommentAlt, FaSms, FaUsers } from "react-icons/fa";
import ConnectDevices from "../components/ConnectDevices";
import { useDispatch, useSelector } from "react-redux";
import { addTofrnd } from "../features/friendSlice";

export default function ChatApp() {
  const [message, setMessage] = useState("");

  const [messages, setMessages] = useState([]);
  const [user_name, setUser_name] = useState('')
  const dispatch = useDispatch()

 useEffect(() => {
    async function loadMessages() {
      try {

        const data = await window.electronAPI.getMessagesByUser(user_name);
        setMessages(data);

        const pals = await window.electronAPI.getMessages();
        const users = Object.keys(data);

        
      } catch (err) {

        console.error(err);

      }

    }

    loadMessages();
  }, [user_name]);


  const [showSendSheet, setShowSendSheet] = useState(false);
  const [nearbyDevices, setNearbyDevices] = useState([]);
  const [transferProgress, setTransferProgress] = useState(0);

  async function handleConnect() {
      const foundDevices = await window.electronAPI.scanDevices();
      setNearbyDevices(foundDevices);
      setShowSendSheet(true);
  }

  const friends = useSelector(state => state.frnd.items);
  

  return (
    <>
      <div style={styles.container}>

        {/* LEFT SIDEBAR */}
        <div style={{width:'30%', display:'flex', alignItems:'center'}} >
          <MiniSideBar size={10} />
          <div style={styles.sidebar}>
              <h2 style={styles.title}>Chats</h2>

              {friends?.map((chat, i) => (
                <div key={i} style={styles.chatItem} onClick={()=> setUser_name(chat.name)}>
                    <div style={styles.avatar}>
                      {chat.name.charAt(0)}
                    </div>

                    <div>
                    <div style={styles.name}>{chat.name}</div>
                    <div style={styles.last}>{chat.lastMessage}</div>
                    </div>
                </div>
              ))}

              
              <div style={{backgroundColor:'#fff', width:'100%', position:'sticky', bottom:0, margin:'20px 0', display:'flex', alignItems:'center', padding:'15px', justifyContent:'center', borderRadius:'15px', cursor:'pointer'}} onClick={handleConnect} >
                  <FaUsers color='#000' size={22}/>
                  <p style={{color:'#000', fontWeight:700, margin:'0 10px'}}  >Connect</p>
              </div>
          </div>
        </div>

        {/* CHAT AREA */}
        <div style={styles.chatArea}>

          {/* HEADER */}
          {
            user_name ?
            <div style={styles.header}>
              <div style={styles.avatar}>{user_name.charAt(0)}</div>
              <div style={{ marginLeft: 10, color: "white" }}>
                {user_name}
              </div>
            </div>
            :
            <div style={styles.header}>
              {/* <div style={styles.avatar}></div> */}
              <div style={{ marginLeft: 10, color: "white" }}>
                
              </div>
            </div>
          }

          {/* MESSAGES */}
          <div style={styles.messages}>
            { user_name ?
              // messages?.length > 0 &&
              (messages?.map((msg, i) => (
              <div
                key={i}
                style={{
                  ...styles.bubble,
                  alignSelf:
                    msg.sender === "me" ? "flex-end" : "flex-start",
                  backgroundColor:
                    msg.sender === "me" ? "#3b82f6" : "#1f2937",
                }}
              >
                {msg.text}
              </div>
            )))
            :
            <div style={{width: '100%', height:'100%', display:'flex', alignItems:'center', flexDirection:'column', alignItems:'center', justifyContent:'center'}} >
              <FaCommentAlt size={100} color="grey"/>
              <p style={{marginTop:'20px', color:'grey'}} >Open a Pal message</p>
            </div>
          }
          </div>

          {/* INPUT */}
          {
            user_name ?
              <div style={styles.inputBar}>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Type a message..."
                  style={[styles.input], {resize: "none", backgroundColor:'transparent', outline:'none', color:'#fff', borderRadius:'10px', padding: '5px', flex:1}}
                />

                <button style={styles.button}>Send</button>
              </div>
            :
              <div style={styles.inputBar}>

              </div>
          }

        </div>


      </div>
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
                    <ConnectDevices setShowSendSheet={setShowSendSheet} key={i} device={device}  />
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}
    </>
  );
}

const styles = {
  container: {
    display: "flex",
    height: "100vh",
    fontFamily: "sans-serif",
    backgroundColor: "#16191f",
  },

  sidebar: {
    width: "90%",
    height:'100vh',
    backgroundColor: "#1f2125",
    borderRight: "1px solid #434649",
    padding: "10px",
    overflowY: "auto",
  },

  title: {
    color: "white",
    padding: "10px",
  },

  chatItem: {
    display: "flex",
    alignItems: "center",
    padding: "10px",
    borderBottom: "1px solid #3b3d41",
    cursor: "pointer",
  },

  avatar: {
    width: "40px",
    height: "40px",
    borderRadius: "50%",
    backgroundColor: "#3b82f6",
    color: "white",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    marginRight: "10px",
    fontWeight: "bold",
  },

  name: {
    color: "white",
    fontSize: "14px",
  },

  last: {
    color: "#9ca3af",
    fontSize: "12px",
  },

  chatArea: {
    width: '80%',
    display: "flex",
    flexDirection: "column",
  },

  header: {
    height: "60px",
    display: "flex",
    alignItems: "center",
    padding: "10px",
    borderBottom: "1px solid #363738",
    backgroundColor: "#1f2125",
  },

  messages: {
    flex: 1,
    padding: "20px",
    display: "flex",
    flexDirection: "column",
    overflowY: "auto",
  },

  bubble: {
    maxWidth: "60%",
    padding: "10px",
    borderRadius: "10px",
    marginBottom: "10px",
    color: "white",
  },

  inputBar: {
    display: "flex",
    padding: "10px",
    borderTop: "1px solid #363738",
    backgroundColor: "#1f2125",
  },

  input: {
    flex: 1,
    padding: "10px",
    borderRadius: "20px",
    border: "none",
    outline: "none",
    backgroundColor: "#363738",
    color: "white",
  },

  button: {
    marginLeft: "10px",
    padding: "10px 15px",
    borderRadius: "20px",
    border: "none",
    backgroundColor: "#3b82f6",
    color: "white",
    cursor: "pointer",
  },
};