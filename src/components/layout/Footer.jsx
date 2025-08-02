import { Link } from 'react-router-dom'
import { FaFacebook, FaTwitter, FaInstagram, FaYoutube, FaMapMarkerAlt, FaEnvelope, FaPhone } from 'react-icons/fa'

const Footer = () => {
  const currentYear = new Date().getFullYear()
  
  return (
    <footer className="bg-gray-900 text-white pt-12 pb-6">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Company Info */}
          <div>
            <h3 className="text-xl font-bold mb-4">ExploreHub</h3>
            <p className="text-gray-400 mb-4">
              Your ultimate tourism platform for discovering destinations, getting real-time updates, and engaging with local communities.
            </p>
            {/* <div className="flex space-x-4">
              <a href="#" className="text-gray-400 hover:text-white transition-colors">
                <FaFacebook size={20} />
              </a>
              <a href="#" className="text-gray-400 hover:text-white transition-colors">
                <FaTwitter size={20} />
              </a>
              <a href="#" className="text-gray-400 hover:text-white transition-colors">
                <FaInstagram size={20} />
              </a>
              <a href="#" className="text-gray-400 hover:text-white transition-colors">
                <FaYoutube size={20} />
              </a>
            </div> */}
          </div>
          
          {/* Quick Links */}
          <div>
            <h3 className="text-xl font-bold mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/" className="text-gray-400 hover:text-white transition-colors">Home</Link>
              </li>
              <li>
                <Link to="/explore" className="text-gray-400 hover:text-white transition-colors">Explore</Link>
              </li>
              <li>
                <Link to="/insights" className="text-gray-400 hover:text-white transition-colors">Insights</Link>
              </li>
              <li>
                <Link to="/community" className="text-gray-400 hover:text-white transition-colors">Community</Link>
              </li>
             
            </ul>
          </div>
          
          {/* Categories */}
          <div>
            <h3 className="text-xl font-bold mb-4">Categories</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/explore?category=Adventure" className="text-gray-400 hover:text-white transition-colors">Adventure</Link>
              </li>
              <li>
                <Link to="/explore?category=Trekking" className="text-gray-400 hover:text-white transition-colors">Trekking</Link>
              </li>
              <li>
                <Link to="/explore?category=Religious" className="text-gray-400 hover:text-white transition-colors">Religious</Link>
              </li>
              <li>
                <Link to="/explore?category=Beach" className="text-gray-400 hover:text-white transition-colors">Beach</Link>
              </li>
              <li>
                <Link to="/explore?category=Cultural" className="text-gray-400 hover:text-white transition-colors">Cultural</Link>
              </li>
            </ul>
          </div>
          
          {/* Contact Info */}
          <div>
            <h3 className="text-xl font-bold mb-4">Contact Us</h3>
            <ul className="space-y-3">
              
              <li className="flex items-center">
                <FaEnvelope className="text-primary-500 mr-3" />
                <a href="mailto:g17project@gmail.com" className="text-gray-400 hover:text-white transition-colors">
                  g17project@gmail.com
                </a>
              </li>
              <li className="flex items-center">
                <FaPhone className="text-primary-500 mr-3" />
                <a href="tel:+918767810894" className="text-gray-400 hover:text-white transition-colors">
                +918767810894
                </a>
              </li>
              <li className="flex items-center">
                <FaPhone className="text-primary-500 mr-3" />
                <a href="tel:+91 7083964246" className="text-gray-400 hover:text-white transition-colors">
                +91 7083964246
                </a>
              </li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-gray-800 mt-10 pt-6">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-gray-400 text-sm">
              &copy; {currentYear} ExploreHub. All rights reserved.
            </p>
            <div className="mt-4 md:mt-0">
              <ul className="flex space-x-6">
                <li>
                  <a href="#" className="text-gray-400 hover:text-white text-sm transition-colors">
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white text-sm transition-colors">
                    Terms of Service
                  </a>
                </li>
                <li>
                  <a href="#" className="text-gray-400 hover:text-white text-sm transition-colors">
                    Cookie Policy
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
