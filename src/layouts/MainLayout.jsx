import { Outlet } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'

const MainLayout = ({ onLoginClick }) => {
  const { user } = useSelector(state => state.auth)
  
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar onLoginClick={onLoginClick} />
      
      <main className="flex-grow">
        <div className="container mx-auto px-4 py-6">
          <Outlet />
        </div>
      </main>
      
      <Footer />
    </div>
  )
}

export default MainLayout
