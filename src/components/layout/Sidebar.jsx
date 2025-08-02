import { Link } from 'react-router-dom'
import { FaHome, FaCompass, FaLightbulb, FaUsers, FaUser, FaBookOpen } from 'react-icons/fa'

const Sidebar = () => {
  const menuItems = [
    { icon: FaHome, label: 'Home', path: '/' },
    { icon: FaCompass, label: 'Explore', path: '/explore' },
    { icon: FaLightbulb, label: 'Insights', path: '/insights' },
    { icon: FaUsers, label: 'Community', path: '/community' },
    { icon: FaBookOpen, label: 'Stories', path: '/stories' },
    { icon: FaUser, label: 'Profile', path: '/profile' }
  ]
  
  return (
    <div className="bg-white shadow-md rounded-lg overflow-hidden">
      <div className="p-4">
        <ul className="space-y-2">
          {menuItems.map((item, index) => (
            <li key={index}>
              <Link
                to={item.path}
                className="flex items-center p-2 rounded-md hover:bg-gray-100 transition-colors"
              >
                <item.icon className="text-primary-600 mr-3" />
                <span>{item.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default Sidebar
