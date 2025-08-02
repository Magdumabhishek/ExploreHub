import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Container, 
  Typography, 
  Grid, 
  Card, 
  CardContent, 
  CardMedia, 
  Avatar, 
  Chip,
  Button,
  CircularProgress,
  Divider,
  Tab,
  Tabs,
  useMediaQuery,
  styled
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import CommentIcon from '@mui/icons-material/Comment';
import ShareIcon from '@mui/icons-material/Share';
import TravelExploreIcon from '@mui/icons-material/TravelExplore';
import ShareStory from '../components/stories/ShareStory';
import { useSelector } from 'react-redux';

// Styled components
const PageContainer = styled(Box)(({ theme }) => ({
  padding: theme.spacing(4),
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(2),
  },
}));

const StoryCard = styled(Card)(({ theme }) => ({
  marginBottom: theme.spacing(4),
  borderRadius: theme.shape.borderRadius,
  overflow: 'hidden',
  boxShadow: theme.shadows[3],
  transition: 'all 0.3s ease',
  '&:hover': {
    boxShadow: theme.shadows[6],
    transform: 'translateY(-4px)',
  },
}));

const StoryCardMedia = styled(CardMedia)(({ theme }) => ({
  height: 320,
  [theme.breakpoints.down('sm')]: {
    height: 200,
  },
}));

const StoryCardContent = styled(CardContent)(({ theme }) => ({
  padding: theme.spacing(3),
}));

const StoryHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  marginBottom: theme.spacing(2),
}));

const StoryActions = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  marginTop: theme.spacing(2),
  justifyContent: 'space-between',
}));

const ActionButton = styled(Button)(({ theme }) => ({
  textTransform: 'none',
}));

const LocationChip = styled(Chip)(({ theme }) => ({
  marginBottom: theme.spacing(2),
  backgroundColor: theme.palette.primary.light,
  color: theme.palette.primary.contrastText,
}));

const TabPanel = ({ children, value, index, ...other }) => {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`story-tabpanel-${index}`}
      aria-labelledby={`story-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ pt: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
};

/**
 * Stories Page Component
 * Displays user stories and allows users to share their own stories
 */
const Stories = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user } = useSelector(state => state.auth);
  const [tabValue, setTabValue] = useState(0);
  const [stories, setStories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [likedStories, setLikedStories] = useState([]);
  
  // Fetch stories on component mount
  useEffect(() => {
    const fetchStories = async () => {
      setIsLoading(true);
      
      try {
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 1200));
        
        // Sample data
        const sampleStories = [
          {
            id: 'story1',
            title: 'My Himalayan Adventure',
            location: 'Manali, Himachal Pradesh',
            description: 'Spent a week trekking through the beautiful Himalayan mountains. The views were breathtaking and the local people were incredibly friendly. Would definitely recommend this experience to anyone who loves nature and adventure!',
            image: 'https://res.cloudinary.com/dahdggk0q/image/upload/v1648951234/explorehub/story1.jpg',
            user: {
              id: 'user1',
              name: 'Rahul Sharma',
              avatar: 'https://res.cloudinary.com/dahdggk0q/image/upload/v1648951234/explorehub/user1.jpg',
            },
            likes: 42,
            comments: 8,
            createdAt: '2024-04-01T10:30:00Z'
          },
          {
            id: 'story2',
            title: 'Beach Paradise in Goa',
            location: 'Palolem Beach, Goa',
            description: 'Just returned from an amazing weekend in Goa. The beaches are pristine and the seafood is out of this world. Spent most of my time relaxing on the beach and exploring the local markets. Perfect getaway from the city hustle!',
            image: 'https://res.cloudinary.com/dahdggk0q/image/upload/v1648951234/explorehub/story2.jpg',
            user: {
              id: 'user2',
              name: 'Priya Patel',
              avatar: 'https://res.cloudinary.com/dahdggk0q/image/upload/v1648951234/explorehub/user2.jpg',
            },
            likes: 78,
            comments: 15,
            createdAt: '2024-04-02T14:45:00Z'
          },
          {
            id: 'story3',
            title: 'Cultural Heritage of Rajasthan',
            location: 'Jaipur, Rajasthan',
            description: 'Explored the Pink City and its magnificent forts and palaces. The architecture is simply stunning, and the local cuisine is a must-try. Visited Amber Fort, City Palace, and Hawa Mahal - each more impressive than the last. The rich cultural heritage of Rajasthan is truly captivating.',
            image: 'https://res.cloudinary.com/dahdggk0q/image/upload/v1648951234/explorehub/story3.jpg',
            user: {
              id: 'user3',
              name: 'Amit Singh',
              avatar: 'https://res.cloudinary.com/dahdggk0q/image/upload/v1648951234/explorehub/user3.jpg',
            },
            likes: 56,
            comments: 12,
            createdAt: '2024-04-03T09:15:00Z'
          },
          {
            id: 'story4',
            title: 'Backwaters of Kerala',
            location: 'Alleppey, Kerala',
            description: 'Spent a day cruising through the serene backwaters of Kerala on a traditional houseboat. The lush greenery, peaceful surroundings, and delicious Kerala cuisine made for an unforgettable experience. The perfect way to unwind and connect with nature.',
            image: 'https://res.cloudinary.com/dahdggk0q/image/upload/v1648951234/explorehub/story4.jpg',
            user: {
              id: 'user4',
              name: 'Maya Thomas',
              avatar: 'https://res.cloudinary.com/dahdggk0q/image/upload/v1648951234/explorehub/user4.jpg',
            },
            likes: 92,
            comments: 21,
            createdAt: '2024-04-02T18:30:00Z'
          }
        ];
        
        setStories(sampleStories);
      } catch (error) {
        console.error('Error fetching stories:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchStories();
  }, []);
  
  // Handle tab change
  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };
  
  // Handle like/unlike story
  const handleLikeStory = (storyId) => {
    if (likedStories.includes(storyId)) {
      setLikedStories(likedStories.filter(id => id !== storyId));
      setStories(stories.map(story => 
        story.id === storyId ? { ...story, likes: story.likes - 1 } : story
      ));
    } else {
      setLikedStories([...likedStories, storyId]);
      setStories(stories.map(story => 
        story.id === storyId ? { ...story, likes: story.likes + 1 } : story
      ));
    }
  };
  
  // Format date
  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };
  
  return (
    <PageContainer>
      <Container maxWidth="lg">
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
          <TravelExploreIcon color="primary" sx={{ fontSize: 40, mr: 2 }} />
          <Typography variant="h4" component="h1" fontWeight={700}>
            Travel Stories
          </Typography>
        </Box>
        
        <Tabs 
          value={tabValue} 
          onChange={handleTabChange}
          variant={isMobile ? "fullWidth" : "standard"}
          centered={!isMobile}
          sx={{ mb: 2 }}
        >
          <Tab label="Explore Stories" />
          <Tab label="Share Your Story" />
          {user && <Tab label="My Stories" />}
        </Tabs>
        
        <Divider sx={{ mb: 4 }} />
        
        <TabPanel value={tabValue} index={0}>
          {isLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Grid container spacing={4}>
              {stories.map((story) => (
                <Grid item xs={12} key={story.id}>
                  <StoryCard>
                    <StoryCardMedia
                      image={story.image}
                      title={story.title}
                    />
                    <StoryCardContent>
                      <StoryHeader>
                        <Avatar 
                          src={story.user.avatar} 
                          alt={story.user.name}
                          sx={{ width: 48, height: 48, mr: 2 }}
                        />
                        <Box>
                          <Typography variant="subtitle1" fontWeight={600}>
                            {story.user.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {formatDate(story.createdAt)}
                          </Typography>
                        </Box>
                      </StoryHeader>
                      
                      <Typography variant="h5" component="h2" gutterBottom>
                        {story.title}
                      </Typography>
                      
                      <LocationChip
                        icon={<LocationOnIcon />}
                        label={story.location}
                        size="small"
                      />
                      
                      <Typography variant="body1" color="text.secondary" paragraph>
                        {story.description}
                      </Typography>
                      
                      <Divider sx={{ my: 2 }} />
                      
                      <StoryActions>
                        <Box>
                          <ActionButton 
                            startIcon={likedStories.includes(story.id) ? <FavoriteIcon color="error" /> : <FavoriteBorderIcon />}
                            onClick={() => handleLikeStory(story.id)}
                          >
                            {story.likes} Likes
                          </ActionButton>
                          <ActionButton startIcon={<CommentIcon />}>
                            {story.comments} Comments
                          </ActionButton>
                        </Box>
                        <ActionButton startIcon={<ShareIcon />}>
                          Share
                        </ActionButton>
                      </StoryActions>
                    </StoryCardContent>
                  </StoryCard>
                </Grid>
              ))}
            </Grid>
          )}
        </TabPanel>
        
        <TabPanel value={tabValue} index={1}>
          <ShareStory />
        </TabPanel>
        
        <TabPanel value={tabValue} index={2}>
          {user ? (
            isLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                <CircularProgress />
              </Box>
            ) : (
              <Box>
                <Typography variant="h6" gutterBottom>
                  Your Stories
                </Typography>
                {stories.filter(story => story.user.id === 'user1').length > 0 ? (
                  <Grid container spacing={4}>
                    {stories
                      .filter(story => story.user.id === 'user1')
                      .map((story) => (
                        <Grid item xs={12} key={story.id}>
                          <StoryCard>
                            <StoryCardMedia
                              image={story.image}
                              title={story.title}
                            />
                            <StoryCardContent>
                              <Typography variant="h5" component="h2" gutterBottom>
                                {story.title}
                              </Typography>
                              
                              <LocationChip
                                icon={<LocationOnIcon />}
                                label={story.location}
                                size="small"
                              />
                              
                              <Typography variant="body1" color="text.secondary" paragraph>
                                {story.description}
                              </Typography>
                              
                              <Typography variant="caption" color="text.secondary">
                                Posted on {formatDate(story.createdAt)}
                              </Typography>
                              
                              <Divider sx={{ my: 2 }} />
                              
                              <StoryActions>
                                <Box>
                                  <ActionButton startIcon={<FavoriteIcon />}>
                                    {story.likes} Likes
                                  </ActionButton>
                                  <ActionButton startIcon={<CommentIcon />}>
                                    {story.comments} Comments
                                  </ActionButton>
                                </Box>
                                <Box>
                                  <Button variant="outlined" color="primary" sx={{ mr: 1 }}>
                                    Edit
                                  </Button>
                                  <Button variant="outlined" color="error">
                                    Delete
                                  </Button>
                                </Box>
                              </StoryActions>
                            </StoryCardContent>
                          </StoryCard>
                        </Grid>
                      ))}
                  </Grid>
                ) : (
                  <Box sx={{ textAlign: 'center', py: 4 }}>
                    <Typography variant="body1" color="text.secondary" gutterBottom>
                      You haven't shared any stories yet
                    </Typography>
                    <Button 
                      variant="contained" 
                      color="primary"
                      onClick={() => setTabValue(1)}
                      sx={{ mt: 2 }}
                    >
                      Share Your First Story
                    </Button>
                  </Box>
                )}
              </Box>
            )
          ) : (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="body1" color="text.secondary" gutterBottom>
                Please sign in to view your stories
              </Typography>
              <Button 
                variant="contained" 
                color="primary"
                sx={{ mt: 2 }}
              >
                Sign In
              </Button>
            </Box>
          )}
        </TabPanel>
      </Container>
    </PageContainer>
  );
};

export default Stories;
