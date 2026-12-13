import Sidebar from './Sidebar.jsx'
import Topbar from './Topbar.jsx'
import './workspace.css'

function TaskLayout({ children }) {
  return (
    <div className="workspace-layout">
      <Sidebar />
      <div className="workspace-main">
        <Topbar />
        <main className="workspace-content">{children}</main>
      </div>
    </div>
  )
}

export default TaskLayout
