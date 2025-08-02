import { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { FaThumbsUp, FaComment, FaShare, FaMapMarkerAlt, FaCalendarAlt, FaUserCircle, FaFilter, FaSort } from 'react-icons/fa'
import ShareStory from '../components/stories/ShareStory'
import { Box, Modal, Button, CircularProgress, Chip, Menu, MenuItem, Tooltip } from '@mui/material'
import { toast } from 'react-toastify'
import {
  addInsight,
  likeInsight,
  selectAllInsights,
  selectInsightsStatus,
  selectInsightsError,
  setupInsightsListener
} from '../redux/slices/insightSlice'

const Insights = () => {
  const [selectedInsight, setSelectedInsight] = useState(null);
  const dispatch = useDispatch()
  const { user } = useSelector(state => state.auth)
  const insights = useSelector(selectAllInsights)
  const status = useSelector(selectInsightsStatus)
  const error = useSelector(selectInsightsError)
  const [openShareModal, setOpenShareModal] = useState(false)
  const [filterAnchorEl, setFilterAnchorEl] = useState(null)
  const [sortAnchorEl, setSortAnchorEl] = useState(null)
  const [activeFilter, setActiveFilter] = useState('all')
  const [activeSort, setActiveSort] = useState('newest')
  const [filteredInsights, setFilteredInsights] = useState([])
  const [isUploading, setIsUploading] = useState(false)


  useEffect(()=>{
    console.log("user",user);
    
  },[])

  // Initialize insights and set up real-time listener
  useEffect(() => {
    const unsubscribe = dispatch(setupInsightsListener())
    return () => {
      if (unsubscribe) unsubscribe()
    }
  }, [dispatch])

  // Apply filters and sorting whenever insights or filters change
  useEffect(() => {
    applyFiltersAndSort()
  }, [insights, activeFilter, activeSort])

  // Upload image to Cloudinary
  const uploadImageToCloudinary = async (file) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('upload_preset', 'dek3sm88a') // Your Cloudinary upload preset
    formData.append('cloud_name', 'dek3sm88a') // Your Cloudinary cloud name
    
    try {
      const response = await fetch(
        'https://api.cloudinary.com/v1_1/dek3sm88a/image/upload',
        {
          method: 'POST',
          body: formData,
        }
      )
      
      if (!response.ok) {
        throw new Error('Failed to upload image')
      }
      
      const data = await response.json()
      return data.secure_url
    } catch (error) {
      console.error('Error uploading image to Cloudinary:', error)
      throw error
    }
  }

  // Filter and sort functions
  const applyFiltersAndSort = () => {
    let results = [...insights]
    
    // Apply filter
    if (activeFilter === 'my-stories' && user) {
      results = results.filter(story => story.userId === user.uid)
    } else if (activeFilter !== 'all') {
      results = results.filter(story => 
        story.tags && story.tags.includes(activeFilter)
      )
    }
    
    // Apply sorting
    switch (activeSort) {
      case 'newest':
        results.sort((a, b) => new Date(b.date) - new Date(a.date))
        break
      case 'oldest':
        results.sort((a, b) => new Date(a.date) - new Date(b.date))
        break
      case 'popular':
        results.sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0))
        break
      case 'commented':
        results.sort((a, b) => (b.comments || 0) - (a.comments || 0))
        break
      default:
        results.sort((a, b) => new Date(b.date) - new Date(a.date))
    }
    
    setFilteredInsights(results)
  }

  // Handle new story submission with image upload
  const handleStorySubmit = async (newStory) => {
    if (!user) {
      toast.error('You must be logged in to share a story')
      return
    }

    setIsUploading(true)
    
    try {
      // Upload images to Cloudinary if they exist
      let uploadedImages = []
      if (newStory.images && newStory.images.length > 0) {
        const uploadPromises = newStory.images.map(file => uploadImageToCloudinary(file))
        uploadedImages = await Promise.all(uploadPromises)
      }

      

      // Prepare the story data with uploaded image URLs
      const storyWithUser = {
        ...newStory,
        userId: user.uid,
        userName: user.name || 'Anonymous',
        userAvatar: user.photoURL || 'https://randomuser.me/api/portraits/lego/1.jpg',
        date: new Date().toISOString().split('T')[0],
        likes: [],
        comments: 0,
        shares: 0,
        images: uploadedImages,
        mediaUrl: uploadedImages[0] || null,
        mediaType: uploadedImages.length > 0 ? 'image' : null
      }

      // Remove the file objects before sending to Firebase
      delete storyWithUser.file
      
      await dispatch(addInsight(storyWithUser)).unwrap()
      toast.success('Your story has been shared successfully!')
      setOpenShareModal(false)
    } catch (error) {
      console.error('Error submitting story:', error)
      toast.error('Failed to share your story. Please try again.')
    } finally {
      setIsUploading(false)
    }
  }

  const handleLike = (insightId) => {
    if (!user) {
      toast.info('Please sign in to like stories')
      return
    }
    dispatch(likeInsight({ insightId, userId: user.uid }))
  }

  // Menu handlers
  const handleFilterClick = (event) => setFilterAnchorEl(event.currentTarget)
  const handleFilterClose = () => setFilterAnchorEl(null)
  const handleSortClick = (event) => setSortAnchorEl(event.currentTarget)
  const handleSortClose = () => setSortAnchorEl(null)

  const handleFilterSelect = (filter) => {
    setActiveFilter(filter)
    handleFilterClose()
  }

  const handleSortSelect = (sort) => {
    setActiveSort(sort)
    handleSortClose()
  }

  return (
    <div className="space-y-8">
      {/* Header and Add Story Button */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">Traveler Insights & Stories</h1>
          <p className="text-gray-600 mt-1">Discover and share travel experiences</p>
        </div>
        
        <button 
          className="btn-primary flex items-center gap-2" 
          onClick={() => user ? setOpenShareModal(true) : toast.info('Please sign in to share your story')}
          disabled={isUploading}
        >
          <FaUserCircle />
          {isUploading ? 'Uploading...' : 'Add Your Story'}
        </button>
      </div>
      
      {/* Share Story Modal */}
      <Modal open={openShareModal} onClose={() => !isUploading && setOpenShareModal(false)}>
        <Box sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: { xs: '90%', sm: '80%', md: '70%', lg: '60%' },
          maxHeight: '90vh',
          overflow: 'auto',
          bgcolor: 'background.paper',
          borderRadius: 2,
          boxShadow: 24,
          p: { xs: 2, sm: 3 }
        }}>
          <ShareStory 
            onStorySubmit={handleStorySubmit} 
            isUploading={isUploading}
          />
        </Box>
      </Modal>
      
      {/* Filter and Sort Bar */}
      <div className="bg-white rounded-lg shadow-md p-4">
        <div className="flex justify-end gap-2">
          {/* Filter Button */}
          <div>
            <Tooltip title="Filter stories">
              <Button 
                variant="outlined" 
                color="primary" 
                onClick={handleFilterClick}
                startIcon={<FaFilter />}
                disabled={isUploading}
              >
                {activeFilter === 'all' ? 'All Stories' : 
                 activeFilter === 'my-stories' ? 'My Stories' : 
                 activeFilter.charAt(0).toUpperCase() + activeFilter.slice(1)}
              </Button>
            </Tooltip>
            
            <Menu
              anchorEl={filterAnchorEl}
              open={Boolean(filterAnchorEl)}
              onClose={handleFilterClose}
            >
              <MenuItem onClick={() => handleFilterSelect('all')}>All Stories</MenuItem>
              {user && <MenuItem onClick={() => handleFilterSelect('my-stories')}>My Stories</MenuItem>}
              <MenuItem onClick={() => handleFilterSelect('adventure')}>Adventure</MenuItem>
              <MenuItem onClick={() => handleFilterSelect('culture')}>Culture</MenuItem>
              <MenuItem onClick={() => handleFilterSelect('beach')}>Beaches</MenuItem>
              <MenuItem onClick={() => handleFilterSelect('mountains')}>Mountains</MenuItem>
              <MenuItem onClick={() => handleFilterSelect('food')}>Food</MenuItem>
            </Menu>
          </div>
          
          {/* Sort Button */}
          <div>
            <Tooltip title="Sort stories">
              <Button 
                variant="outlined" 
                color="primary" 
                onClick={handleSortClick}
                startIcon={<FaSort />}
                disabled={isUploading}
              >
                {activeSort === 'newest' ? 'Newest' : 
                 activeSort === 'oldest' ? 'Oldest' : 
                 activeSort === 'popular' ? 'Most Liked' : 
                 'Most Commented'}
              </Button>
            </Tooltip>
            
            <Menu
              anchorEl={sortAnchorEl}
              open={Boolean(sortAnchorEl)}
              onClose={handleSortClose}
            >
              <MenuItem onClick={() => handleSortSelect('newest')}>Newest First</MenuItem>
              <MenuItem onClick={() => handleSortSelect('oldest')}>Oldest First</MenuItem>
              <MenuItem onClick={() => handleSortSelect('popular')}>Most Liked</MenuItem>
              <MenuItem onClick={() => handleSortSelect('commented')}>Most Commented</MenuItem>
            </Menu>
          </div>
        </div>
      </div>
      
      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>
        </div>
      )}
      
      {/* Insights List */}
      <div className="space-y-6 flex flex-wrap justify-between">
        {status === 'loading' ? (
          <div className="flex justify-center items-center py-20">
            <CircularProgress />
          </div>
        ) : filteredInsights.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <h3 className="text-xl font-semibold mb-2">No stories found</h3>
            <p className="text-gray-600 mb-4">Try adjusting your filters to find more stories.</p>
          </div>
        ) : (
          filteredInsights.map(insight => (
            <div style={{width:'20rem'}} key={insight.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
              <div className="p-6">
                {/* User Info */}
                <div className="flex items-center mb-4">
                  <img 
                    src={insight.userAvatar} 
                    alt={insight.userName} 
                    className="w-10 h-10 rounded-full object-cover mr-3"
                  />
                  <div className="flex-grow">
                    <h3 className="font-medium">{insight.userName}</h3>
                    <div className="flex items-center text-gray-500 text-sm space-x-3">
                      <span className="flex items-center">
                        <FaCalendarAlt className="mr-1" size={12} />
                        {insight.date}
                      </span>
                      {insight.location && (
                        <span className="flex items-center">
                          <FaMapMarkerAlt className="mr-1" size={12} />
                          {insight.location}
                        </span>
                      )}
                    </div>
                  </div>
                  {user?.uid === insight.userId && (
                    <Chip size="small" label="Your Story" color="primary" variant="outlined" />
                  )}
                </div>
                
                {/* Story Content */}
                <h2 className="text-xl font-bold mb-2">{insight.title}</h2>
                
                {/* Tags */}
                {insight.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {insight.tags.map(tag => (
                      <Chip 
                        key={tag} 
                        label={tag} 
                        size="small" 
                        onClick={() => handleFilterSelect(tag)}
                        className="cursor-pointer"
                      />
                    ))}
                  </div>
                )}
                
                {/* Media - Display first image if available */}
                {insight.images?.[0] && (
                  <div className="mb-4">
                    <img 
                      src={insight.images[0]} 
                      alt={insight.title} 
                      className="w-full h-64 object-cover rounded-lg"
                    />
                  </div>
                )}
                
                {/* Actions */}
                <div className="flex justify-between border-t border-gray-200 pt-4 mt-4">
                  <div></div>
                  <button className="text-primary-600 hover:text-primary-700 font-medium" onClick={() => setSelectedInsight(insight)}>
                    Read More
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Story Details Modal */}
      <Modal open={!!selectedInsight} onClose={() => setSelectedInsight(null)}>
        <Box sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: { xs: '95%', sm: '80%', md: '60%', lg: '40%' },
          maxHeight: '90vh',
          overflow: 'auto',
          bgcolor: 'background.paper',
          borderRadius: 2,
          boxShadow: 24,
          p: { xs: 2, sm: 3 }
        }}>
          {selectedInsight && (
            <div>
              <div className="flex items-center mb-4">
                <img 
                  src={selectedInsight.userAvatar} 
                  alt={selectedInsight.userName} 
                  className="w-12 h-12 rounded-full object-cover mr-3"
                />
                <div>
                  <h3 className="font-medium">{selectedInsight.userName}</h3>
                  <div className="flex items-center text-gray-500 text-sm space-x-3">
                    <span className="flex items-center">
                      <FaCalendarAlt className="mr-1" size={12} />
                      {selectedInsight.date}
                    </span>
                    {selectedInsight.location && (
                      <span className="flex items-center">
                        <FaMapMarkerAlt className="mr-1" size={12} />
                        {selectedInsight.location}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <h2 className="text-2xl font-bold mb-2">{selectedInsight.title}</h2>
              <div className="mb-4">
                <h3 className="text-lg font-semibold mb-1">Description</h3>
                <p className="text-gray-700 whitespace-pre-line">{selectedInsight.content}</p>
              </div>
              {selectedInsight.images?.[0] && (
                <div className="mb-4">
                  <img 
                    src={selectedInsight.images[0]} 
                    alt={selectedInsight.title} 
                    className="w-full h-64 object-cover rounded-lg"
                  />
                </div>
              )}
              {selectedInsight.tags?.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {selectedInsight.tags.map(tag => (
                    <Chip 
                      key={tag} 
                      label={tag} 
                      size="small" 
                      className="cursor-pointer"
                    />
                  ))}
                </div>
              )}
              <Button variant="contained" color="primary" onClick={() => setSelectedInsight(null)}>Close</Button>
            </div>
          )}
        </Box>
      </Modal>
    </div>
  )
}

export default Insights