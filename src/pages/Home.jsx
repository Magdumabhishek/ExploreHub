import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchPlaces } from '../redux/slices/placesSlice'
import { fetchCategories } from '../redux/slices/categorySlice'
import { fetchPopularDestinations } from '../redux/slices/popularDestinationsSlice'
import { FaMapMarkerAlt, FaStar, FaArrowRight, FaHeart } from 'react-icons/fa'

// Import Swiper
import { Swiper, SwiperSlide } from 'swiper/react'
import { Navigation, Pagination, Autoplay } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'

const Home = () => {
  const dispatch = useDispatch()
  
  // Redux state selectors
  const { 
    places, 
    isLoading: placesLoading,
    error: placesError 
  } = useSelector(state => state.places)
  
  const { 
    categories, 
    isLoading: categoriesLoading,
    error: categoriesError 
  } = useSelector(state => state.categories)
  
  const { 
    destinations: popularDestinations,
    isLoading: popularLoading,
    error: popularError
  } = useSelector(state => state.popularDestinations)

  // Fetch data on component mount
  useEffect(() => {
    dispatch(fetchPlaces())
    dispatch(fetchCategories())
    dispatch(fetchPopularDestinations(6))
  }, [dispatch])

  // Filter featured places
  const featuredPlaces = places.filter(place => place.featured)

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="relative rounded-xl overflow-hidden h-[500px]">
        <Swiper
          modules={[Navigation, Pagination, Autoplay]}
          navigation
          pagination={{ clickable: true }}
          autoplay={{ delay: 5000 }}
          loop={true}
          className="h-full"
        >
          <SwiperSlide>
            <div className="relative h-full">
              <img 
                src="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b" 
                alt="Mountain landscape" 
                className="w-full h-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-black bg-opacity-40 flex flex-col justify-center px-8 md:px-16">
                <h1 className="text-4xl md:text-5xl lg:text-6xl text-white font-bold mb-4">
                  Discover Amazing Places
                </h1>
                <p className="text-xl text-white mb-8 max-w-2xl">
                  Explore breathtaking destinations, connect with fellow travelers, and create unforgettable memories.
                </p>
                <Link to="/explore" className="btn-primary text-lg w-fit">
                  Start Exploring
                </Link>
              </div>
            </div>
          </SwiperSlide>
          <SwiperSlide>
            <div className="relative h-full">
              <img 
                src="https://images.unsplash.com/photo-1520454974749-611b7248ffdb" 
                alt="Beach paradise" 
                className="w-full h-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-black bg-opacity-40 flex flex-col justify-center px-8 md:px-16">
                <h1 className="text-4xl md:text-5xl lg:text-6xl text-white font-bold mb-4">
                  Tropical Paradise Awaits
                </h1>
                <p className="text-xl text-white mb-8 max-w-2xl">
                  Relax on pristine beaches and enjoy the crystal-clear waters of tropical destinations.
                </p>
                <Link to="/explore?category=Beach" className="btn-primary text-lg w-fit">
                  Find Beaches
                </Link>
              </div>
            </div>
          </SwiperSlide>
          <SwiperSlide>
            <div className="relative h-full">
              <img 
                src="https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e" 
                alt="Ancient temple" 
                className="w-full h-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-black bg-opacity-40 flex flex-col justify-center px-8 md:px-16">
                <h1 className="text-4xl md:text-5xl lg:text-6xl text-white font-bold mb-4">
                  Cultural Experiences
                </h1>
                <p className="text-xl text-white mb-8 max-w-2xl">
                  Immerse yourself in rich cultural heritage and spiritual journeys around the world.
                </p>
                <Link to="/explore?category=Cultural" className="btn-primary text-lg w-fit">
                  Explore Culture
                </Link>
              </div>
            </div>
          </SwiperSlide>
        </Swiper>
      </section>
      
      {/* Categories Section */}
    {/* Categories Section */}
<section>
  <div className="flex justify-between items-center mb-6">
    <h2 className="text-2xl font-bold">Explore by Category</h2>
    <Link to="/explore" className="text-primary-600 hover:text-primary-700 flex items-center">
      View All <FaArrowRight className="ml-1" />
    </Link>
  </div>
  
  {categoriesError ? (
    <div className="bg-red-50 text-red-600 p-4 rounded-lg">
      Failed to load categories: {categoriesError}
    </div>
  ) : categoriesLoading ? (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="bg-gray-200 rounded-xl p-4 h-20 animate-pulse"></div>
      ))}
    </div>
  ) : categories.length > 0 ? (
    <div className="flex gap-4 overflow-x-auto whitespace-nowrap py-2 scrollbar-thin scrollbar-thumb-blue-200 scrollbar-track-blue-50">
      {categories.map(category => (
        <Link 
          key={category.id}
          to={`/explore?categoryId=${category.id}`}
          className="relative rounded-2xl shadow-lg group overflow-hidden hover:scale-105 transition-transform duration-200 border border-gray-200 bg-gradient-to-br from-blue-50 to-blue-100 flex-shrink-0 w-40 md:w-48"
          style={{ minHeight: 140 }}
        >
          {/* Hover overlay only */}
          <div className="absolute inset-0 bg-white bg-opacity-0 group-hover:bg-opacity-60 transition duration-200 pointer-events-none" />
          <div className="flex flex-col justify-center items-center h-full relative z-10">
            <div className="mb-2">
              {category.icon ? (
                <span className="text-3xl">{category.icon}</span>
              ) : (
                <FaMapMarkerAlt className="text-3xl text-primary-600" />
              )}
            </div>
            <h3 className="font-semibold text-lg text-gray-800 group-hover:text-primary-700 drop-shadow-sm">
              {category.name}
            </h3>
          </div>
        </Link>
      ))}
    </div>
  ) : (
    <div className="text-center py-4 text-gray-500">
      No categories available
    </div>
  )}
</section>
      
      {/* Popular Destinations Section */}
      <section>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">Popular Destinations</h2>
          <Link to="/explore" className="text-primary-600 hover:text-primary-700 flex items-center">
            View All <FaArrowRight className="ml-1" />
          </Link>
        </div>
        
        {popularError ? (
          <div className="bg-red-50 text-red-600 p-4 rounded-lg">
            Failed to load popular destinations: {popularError}
          </div>
        ) : popularLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-gray-200 rounded-xl overflow-hidden animate-pulse h-64"></div>
            ))}
          </div>
        ) : popularDestinations.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {popularDestinations.map(destination => (
              <div 
                key={destination.id}
                className="relative rounded-xl overflow-hidden shadow-md hover:shadow-lg transition-shadow cursor-pointer group"
                onClick={() => window.location.href = `/myplace/${destination.id}`}
              >
                <div className="relative h-48">
                  <img 
                    src={destination.imageUrl} 
                    alt={destination.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    loading="lazy"
                  />
                  <button 
                    className="absolute top-3 right-3 p-2 bg-white rounded-full text-gray-700 hover:bg-red-500 hover:text-white transition-colors"
                    onClick={(e) => {
                      e.stopPropagation()
                      // Handle favorite logic here
                    }}
                  >
                    <FaHeart />
                  </button>
                </div>
                
                <div className="p-4">
                  <h3 className="text-lg font-bold mb-1">{destination.name}</h3>
                  <p className="text-gray-600 text-sm mb-2 flex items-center">
                    <FaMapMarkerAlt className="mr-1 text-gray-400" />
                    {destination.location}
                  </p>
                  
                  {destination.rating && (
                    <div className="flex items-center">
                      <div className="flex text-yellow-400 mr-1">
                        <FaStar />
                      </div>
                      <span className="font-medium">{destination.rating}</span>
                      <span className="text-gray-500 ml-1">({destination.reviews || 0} reviews)</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            No popular destinations available
          </div>
        )}
      </section>
      
      {/* Featured Destinations Section
      <section>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">Featured Destinations</h2>
          <Link to="/explore" className="text-primary-600 hover:text-primary-700 flex items-center">
            View All <FaArrowRight className="ml-1" />
          </Link>
        </div>
        
        {placesError ? (
          <div className="bg-red-50 text-red-600 p-4 rounded-lg">
            Failed to load places: {placesError}
          </div>
        ) : placesLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-gray-200 rounded-xl overflow-hidden animate-pulse">
                <div className="h-48 bg-gray-300"></div>
                <div className="p-4 space-y-3">
                  <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                  <div className="h-4 bg-gray-300 rounded w-1/2"></div>
                  <div className="h-4 bg-gray-300 rounded w-2/3"></div>
                </div>
              </div>
            ))}
          </div>
        ) : featuredPlaces.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredPlaces.map(place => (
              <Link 
                key={place.id}
                to={`/explore/${place.id}`}
                className="card hover:shadow-lg transition-shadow"
              >
                <div className="relative h-48">
                  <img 
                    src={place.imageUrl} 
                    alt={place.name} 
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  {place.price && (
                    <div className="absolute top-3 right-3 bg-white px-2 py-1 rounded text-sm font-medium">
                      {place.price}
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-center text-sm text-gray-500 mb-1">
                    <FaMapMarkerAlt className="mr-1" />
                    {place.location}
                  </div>
                  <h3 className="text-lg font-bold mb-2">{place.name}</h3>
                  <div className="flex items-center mb-3">
                    <div className="flex text-yellow-400 mr-1">
                      <FaStar />
                    </div>
                    <span className="font-medium">{place.rating}</span>
                    <span className="text-gray-500 ml-1">({place.reviews} reviews)</span>
                  </div>
                  <p className="text-gray-600 text-sm line-clamp-2">{place.description}</p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            No featured destinations available
          </div>
        )}
      </section> */}
      
      
      
      {/* CTA Section */}
      <section className="bg-primary-600 rounded-xl p-8 text-white text-center">
        <h2 className="text-3xl font-bold mb-4">Ready for Your Next Adventure?</h2>
        <p className="text-lg mb-6 max-w-2xl mx-auto">
          Join our community of travelers and start sharing your experiences with the world.
        </p>
        <Link 
          
          className="inline-block bg-white text-primary-600 hover:bg-gray-100 font-bold py-3 px-6 rounded-lg transition-colors"
        >
          Join ExploreHub Today
        </Link>
      </section>
    </div>
  )
}

export default Home