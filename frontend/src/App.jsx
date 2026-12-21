import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppBar,
  Avatar,
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Fab,
  IconButton,
  InputAdornment,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Skeleton,
  Snackbar,
  Stack,
  TextField,
  Toolbar,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import AddIcon from '@mui/icons-material/Add';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import CloseIcon from '@mui/icons-material/Close';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import GroupsIcon from '@mui/icons-material/Groups';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import LightModeIcon from '@mui/icons-material/LightMode';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined';
import PublicIcon from '@mui/icons-material/Public';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchIcon from '@mui/icons-material/Search';
import SendIcon from '@mui/icons-material/Send';
import SentimentSatisfiedAltOutlinedIcon from '@mui/icons-material/SentimentSatisfiedAltOutlined';
import StarIcon from '@mui/icons-material/Star';
import { AuthProvider, useAuth } from './context/AuthContext';
import { api } from './services/api';
import AuthPage from './components/AuthPage';
import CreatePostDialog from './components/CreatePostDialog';
import PostCard from './components/PostCard';
import UserAvatar from './components/UserAvatar';

const PAGE_SIZE = 10;

function buildTheme(mode) {
  const dark = mode === 'dark';
  return createTheme({
    palette: {
      mode,
      primary: { main: '#2563eb' },
      secondary: { main: '#7c3aed' },
      background: {
        default: dark ? '#050b18' : '#f4f6fb',
        paper: dark ? '#08111f' : '#ffffff',
      },
      text: {
        primary: dark ? '#f8fafc' : '#0f172a',
        secondary: dark ? '#94a3b8' : '#64748b',
      },
      divider: dark ? 'rgba(148,163,184,.22)' : 'rgba(15,23,42,.12)',
    },
    // MUI multiplies numeric borderRadius values by this base.
    shape: { borderRadius: 4 },
    typography: {
      fontFamily: 'Inter, Roboto, Helvetica, Arial, sans-serif',
      button: { fontWeight: 800 },
    },
    components: {
      MuiButton: { styleOverrides: { root: { textTransform: 'none' } } },
    },
  });
}

function SocialApp({ mode, onToggleMode }) {
  const { user, checkingSession, logout, updateUser } = useAuth();
  const isMobile = useMediaQuery('(max-width:899px)');
  const [view, setView] = useState('social');
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [totalPosts, setTotalPosts] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [feedSort, setFeedSort] = useState('latest');
  const [feedCategory, setFeedCategory] = useState('all');
  const [dismissedSuggestions, setDismissedSuggestions] = useState([]);
  const [welcomeBird, setWelcomeBird] = useState(false);
  const prevUserRef = useRef(null);
  useEffect(() => {
    if (!prevUserRef.current && user && !checkingSession) {
      setWelcomeBird(false);
      const timer = setTimeout(() => setWelcomeBird(false), 2200);
      prevUserRef.current = user;
      return () => clearTimeout(timer);
    }
    prevUserRef.current = user;
  }, [user, checkingSession]);
  const [profileStats, setProfileStats] = useState(null);
  const [profileTab, setProfileTab] = useState('posts');
  const [profilePosts, setProfilePosts] = useState([]);
  const [profileLoading, setProfileLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [profileAnchor, setProfileAnchor] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const loadMoreRef = useRef(null);

  const loadFirstPage = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const data = await api.getPosts({ page: 1, limit: PAGE_SIZE, q: search, sort: feedSort, category: feedCategory });
      setPosts(data.posts);
      setPage(1);
      setHasMore(data.pagination.hasMore);
      setTotalPosts(data.pagination.total);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [feedCategory, feedSort, search, user]);

  useEffect(() => {
    loadFirstPage();
  }, [loadFirstPage]);

  // Profile header + tabs use real counts from MongoDB, not loaded-feed guesses.
  useEffect(() => {
    if (!user || view !== 'profile') return;
    let cancelled = false;
    setProfileLoading(true);
    const query =
      profileTab === 'liked'
        ? { likedBy: user.username }
        : profileTab === 'commented'
          ? { commentedBy: user.username }
          : { author: user.username };
    Promise.all([api.getProfileStats(user.username), api.getPosts({ page: 1, limit: 20, ...query })])
      .then(([statsData, postsData]) => {
        if (cancelled) return;
        setProfileStats(statsData.profile);
        setProfilePosts(postsData.posts);
      })
      .catch((err) => {
        if (!cancelled) setNotice(err.message);
      })
      .finally(() => {
        if (!cancelled) setProfileLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [profileTab, user, view]);

  // Small debounce keeps search responsive without calling the API per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadMore = useCallback(async () => {
    if (loading || loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const data = await api.getPosts({ page: nextPage, limit: PAGE_SIZE, q: search, sort: feedSort, category: feedCategory });
      setPosts((current) => {
        const known = new Set(current.map((post) => post.id));
        return [...current, ...data.posts.filter((post) => !known.has(post.id))];
      });
      setPage(nextPage);
      setHasMore(data.pagination.hasMore);
      setTotalPosts(data.pagination.total);
    } catch (err) {
      setNotice(err.message);
    } finally {
      setLoadingMore(false);
    }
  }, [feedCategory, feedSort, hasMore, loading, loadingMore, page, search]);

  // Infinite-scroll trigger; the visible button below is a reliable fallback.
  useEffect(() => {
    const node = loadMoreRef.current;
    if (!node || view !== 'social') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMore();
      },
      { rootMargin: '240px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [loadMore, view]);

  const engagementCount = useMemo(() => {
    if (!user) return 0;
    return posts.reduce(
      (count, post) =>
        count +
        post.likes.filter((like) => like.username === user.username).length +
        post.comments.filter((comment) => comment.username === user.username).length,
      0
    );
  }, [posts, user]);

  const ownPosts = useMemo(
    () => posts.filter((post) => post.username === user?.username),
    [posts, user]
  );
  const points = 50 + ownPosts.length * 10 + engagementCount * 5;

  const leaders = useMemo(() => {
    const score = new Map();
    posts.forEach((post) => {
      const current = score.get(post.username) || { username: post.username, name: post.authorName || post.username, posts: 0, likes: 0, comments: 0 };
      current.posts += 1;
      current.likes += post.likeCount;
      current.comments += post.commentCount;
      score.set(post.username, current);
    });
    return [...score.values()]
      .map((item) => ({ ...item, points: item.posts * 10 + item.likes * 5 + item.comments * 5 }))
      .sort((a, b) => b.points - a.points)
      .slice(0, 5);
  }, [posts]);

  const visiblePosts = view === 'profile' ? profilePosts : posts;
  const suggestedUsers = leaders
    .filter((leader) => leader.username !== user?.username)
    .filter((leader) => !(user?.following || []).includes(leader.username))
    .filter((leader) => !dismissedSuggestions.includes(leader.username))
    .slice(0, 4);

  function levelForUsername(username) {
    const leader = leaders.find((item) => item.username === username);
    const score = leader?.points || 0;
    if (score >= 120) return { number: 5, label: 'Diamond' };
    if (score >= 80) return { number: 4, label: 'Platinum' };
    if (score >= 45) return { number: 3, label: 'Gold' };
    if (score >= 20) return { number: 2, label: 'Silver' };
    return { number: 1, label: 'Member' };
  }

  function replacePost(updatedPost) {
    setPosts((current) => current.map((post) => (post.id === updatedPost.id ? updatedPost : post)));
    setProfilePosts((current) => current.map((post) => (post.id === updatedPost.id ? updatedPost : post)));
  }

  async function handleLike(post) {
    if (!user) return;
    const previous = post;
    const optimistic = post.likedByMe
      ? {
          ...post,
          likedByMe: false,
          likes: post.likes.filter((like) => like.username !== user.username),
          likeCount: Math.max(0, post.likeCount - 1),
        }
      : {
          ...post,
          likedByMe: true,
          likes: [...post.likes, { userId: user.id, username: user.username, createdAt: new Date().toISOString() }],
          likeCount: post.likeCount + 1,
        };
    replacePost(optimistic); // instant UI update
    try {
      const data = await api.toggleLike(post.id);
      replacePost(data.post);
    } catch (err) {
      replacePost(previous);
      setNotice(err.message);
    }
  }

  async function handleComment(post, text) {
    const previous = post;
    const optimistic = {
      ...post,
      comments: [
        ...post.comments,
        {
          id: `temp-${Date.now()}`,
          userId: user.id,
          username: user.username,
          text,
          createdAt: new Date().toISOString(),
        },
      ],
      commentCount: post.commentCount + 1,
    };
    replacePost(optimistic); // instant UI update
    try {
      const data = await api.addComment(post.id, text);
      replacePost(data.post);
    } catch (err) {
      replacePost(previous);
      setNotice(err.message);
      throw err;
    }
  }

  async function handleFollow(username) {
    const previousUser = user;
    const following = user.following || [];
    const nextFollowing = following.includes(username)
      ? following.filter((name) => name !== username)
      : [...following, username];
    updateUser({ ...user, following: nextFollowing });
    try {
      const data = await api.toggleFollow(username);
      updateUser(data.user);
      setNotice(data.following ? `Following @${username}` : `Unfollowed @${username}`);
    } catch (err) {
      updateUser(previousUser);
      setNotice(err.message);
    }
  }

  async function handleCreate(formData) {
    const data = await api.createPost(formData);
    if (!search && feedSort === 'latest' && (feedCategory === 'all' || feedCategory === data.post.category)) {
      setPosts((current) => [data.post, ...current]);
      setTotalPosts((count) => count + 1);
    } else {
      setSearchInput('');
      setSearch('');
      setFeedSort('latest');
      setFeedCategory('all');
    }
    setView('social');
    setNotice('Your post is live');
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await api.deletePost(deleteTarget.id);
      setPosts((current) => current.filter((post) => post.id !== deleteTarget.id));
      setProfilePosts((current) => current.filter((post) => post.id !== deleteTarget.id));
      setTotalPosts((count) => Math.max(0, count - 1));
      setNotice('Post deleted');
    } catch (err) {
      setNotice(err.message);
    } finally {
      setDeleteTarget(null);
    }
  }

  if (checkingSession) {
    return (
      <Box sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', bgcolor: mode === 'dark' ? 'rgba(5,11,24,.55)' : 'rgba(255,255,255,.55)', backdropFilter: 'blur(6px)' }}>
        <Stack spacing={1.6} alignItems="center">
          <Box className="pipit-bird-wrap">
            <Box component="img" src="/pipit-body.png" alt="" />
            <Box component="img" src="/pipit-wing.png" alt="" className="pipit-bird-wing" />
          </Box>
          <Box className="pipit-loading-shadow" />
          <Stack direction="row" spacing={0.9} sx={{ pt: 1 }}>
            <Box className="pipit-loading-dot" sx={{ animationDelay: '0s' }} />
            <Box className="pipit-loading-dot" sx={{ animationDelay: '.15s' }} />
            <Box className="pipit-loading-dot" sx={{ animationDelay: '.3s' }} />
          </Stack>
        </Stack>
      </Box>
    );
  }

  if (!user) return <AuthPage />;

  const navItems = [
    { value: 'home', label: 'Home', icon: <HomeOutlinedIcon /> },
    { value: 'create', label: 'Tasks', icon: <AssignmentOutlinedIcon /> },
    { value: 'social', label: 'Social', icon: <PublicIcon /> },
    { value: 'leaders', label: 'Leader Board', icon: <EmojiEventsOutlinedIcon /> },
    { value: 'profile', label: 'Profile', icon: <ChatBubbleOutlineIcon /> },
  ];

  function handleNav(value) {
    if (value === 'create') {
      setCreateOpen(true);
      return;
    }
    setView(value === 'home' ? 'social' : value);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const leadersCard = (
    <Paper elevation={0} sx={{ borderRadius: 4, p: 2, border: '1px solid', borderColor: 'divider' }}>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
        <EmojiEventsOutlinedIcon sx={{ color: '#facc15' }} />
        <Typography variant="h6" sx={{ fontWeight: 900 }}>
          Leader Board
        </Typography>
      </Stack>
      {leaders.length === 0 ? (
        <Typography color="text.secondary" variant="body2">
          Leaders will appear after the first posts.
        </Typography>
      ) : (
        <List disablePadding>
          {leaders.map((leader, index) => (
            <ListItem key={leader.username} disableGutters secondaryAction={<Chip label={`${leader.points} pts`} size="small" color={index === 0 ? 'warning' : 'default'} />}>
              <ListItemAvatar>
                <UserAvatar username={leader.username} size={40} />
              </ListItemAvatar>
              <ListItemText
                primary={`#${index + 1} @${leader.username}`}
                secondary={`${leader.posts} posts • ${leader.likes} likes • ${leader.comments} comments`}
                primaryTypographyProps={{ fontWeight: 900 }}
              />
            </ListItem>
          ))}
        </List>
      )}
      <Typography variant="caption" color="text.secondary">
        Based on posts loaded in this feed.
      </Typography>
    </Paper>
  );

  return (
    <Box sx={{ minHeight: '100dvh', bgcolor: 'background.default', pb: { xs: 11, md: 5 } }}>
      {welcomeBird && (
        <Box sx={{ position: 'fixed', inset: 0, zIndex: 2000, display: 'grid', placeItems: 'center', bgcolor: mode === 'dark' ? 'rgba(5,11,24,.55)' : 'rgba(255,255,255,.55)', backdropFilter: 'blur(6px)' }}>
          <Stack spacing={1.6} alignItems="center">
            <Box className="pipit-bird-wrap">
              <Box component="img" src="/pipit-body.png" alt="" />
              <Box component="img" src="/pipit-wing.png" alt="" className="pipit-bird-wing" />
            </Box>
            <Box className="pipit-loading-shadow" />
            <Stack direction="row" spacing={0.9} sx={{ pt: 1 }}>
              <Box className="pipit-loading-dot" sx={{ animationDelay: '0s' }} />
              <Box className="pipit-loading-dot" sx={{ animationDelay: '.15s' }} />
              <Box className="pipit-loading-dot" sx={{ animationDelay: '.3s' }} />
            </Stack>
          </Stack>
        </Box>
      )}
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(5,11,24,.92)' : 'rgba(255,255,255,.92)'),
          color: 'text.primary',
          backdropFilter: 'blur(16px)',
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Toolbar sx={{ maxWidth: 1180, width: '100%', mx: 'auto', px: { xs: 2, sm: 3 }, minHeight: { xs: 68, sm: 76 } }}>
          <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center' }}>
            <Box component="img" src={mode === 'dark' ? '/pipit-logo-light.png' : '/pipit-logo-dark.png'} alt="PIPIT" sx={{ height: { xs: 40, sm: 46 }, width: 'auto', display: 'block' }} />
          </Box>
          <Stack direction="row" spacing={{ xs: 0.7, sm: 1.2 }} alignItems="center">
            <Chip
              icon={<StarIcon sx={{ color: '#facc15 !important' }} />}
              label={points}
              sx={{ fontWeight: 950, bgcolor: 'action.hover', '& .MuiChip-label': { color: '#ef4444', fontSize: '1rem' } }}
            />
            <Chip
              icon={<GroupsIcon />}
              label={`${user.following?.length || 0} following`}
              sx={{ display: { xs: 'none', sm: 'inline-flex' }, fontWeight: 900, bgcolor: 'action.hover' }}
            />
            <IconButton aria-label="Toggle theme" onClick={onToggleMode} sx={{ color: '#facc15' }}>
              {mode === 'dark' ? <DarkModeIcon /> : <LightModeIcon />}
            </IconButton>
            <IconButton aria-label="Open profile menu" onClick={(event) => setProfileAnchor(event.currentTarget)} sx={{ p: 0.3 }}>
              <UserAvatar username={user.username} size={44} ring />
            </IconButton>
          </Stack>
          <Menu anchorEl={profileAnchor} open={Boolean(profileAnchor)} onClose={() => setProfileAnchor(null)}>
            <MenuItem disabled>
              <Stack>
                <Typography sx={{ fontWeight: 900 }}>{user.name}</Typography>
                <Typography variant="body2" color="text.secondary">
                  @{user.username}
                </Typography>
              </Stack>
            </MenuItem>
            <MenuItem
              onClick={() => {
                setProfileAnchor(null);
                setView('profile');
              }}
            >
              <PersonOutlineIcon sx={{ mr: 1 }} /> My posts
            </MenuItem>
            <MenuItem
              onClick={() => {
                setProfileAnchor(null);
                logout();
              }}
            >
              <LogoutIcon sx={{ mr: 1 }} /> Logout
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      <Container maxWidth={false} sx={{ maxWidth: 1180, px: { xs: 1.5, sm: 3 }, pt: { xs: 2, md: 3 } }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'minmax(0,680px) 300px', lg: '220px minmax(0,680px) 300px' },
            justifyContent: 'center',
            gap: 3,
            alignItems: 'start',
          }}
        >
          <Paper
            elevation={0}
            sx={{
              display: { xs: 'none', lg: 'block' },
              position: 'sticky',
              top: 100,
              borderRadius: 4,
              p: 1.5,
              border: '1px solid',
              borderColor: 'divider',
            }}
          >
            <Stack spacing={0.5}>
              {navItems.map((item) => (
                <Button
                  key={item.value}
                  startIcon={item.icon}
                  onClick={() => handleNav(item.value)}
                  sx={{
                    justifyContent: 'flex-start',
                    px: 2,
                    py: 1.3,
                    borderRadius: 3,
                    color: view === item.value || (item.value === 'home' && view === 'social') ? 'primary.main' : 'text.secondary',
                    bgcolor: view === item.value ? 'action.hover' : 'transparent',
                    fontWeight: 900,
                  }}
                >
                  {item.label}
                </Button>
              ))}
              <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreateOpen(true)} sx={{ mt: 1.5, py: 1.3, borderRadius: 999, fontWeight: 950 }}>
                Create post
              </Button>
            </Stack>
          </Paper>

          <Box component="main" sx={{ minWidth: 0 }}>
            {view === 'leaders' ? (
              <Stack spacing={2.5}>
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 950 }}>
                    Community leaders
                  </Typography>
                  <Typography color="text.secondary">Posts, likes and comments from the loaded feed.</Typography>
                </Box>
                {leadersCard}
                <Button variant="outlined" onClick={() => setView('social')} sx={{ alignSelf: 'flex-start', borderRadius: 999 }}>
                  Back to Social feed
                </Button>
              </Stack>
            ) : (
              <>
                {view === 'profile' && (
                  <Paper elevation={0} sx={{ borderRadius: 4, mb: 2.5, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
                    <Box sx={{ height: 110, background: 'linear-gradient(120deg,#f8fafc 0%,#dbeafe 45%,#facc15 100%)' }} />
                    <Box sx={{ px: 2.5, pb: 2.5 }}>
                      <Box sx={{ mt: -7, mb: 1.5 }}>
                        <UserAvatar username={user.username} size={112} ring />
                      </Box>
                      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1}>
                        <Box>
                          <Typography variant="h5" sx={{ fontWeight: 950 }}>
                            {user.name}
                          </Typography>
                          <Chip label={`${levelForUsername(user.username).number} ${levelForUsername(user.username).label}`} size="small" sx={{ mt: 0.8, bgcolor: 'rgba(37,99,235,.14)', color: '#60a5fa', fontWeight: 900 }} />
                          <Typography color="text.secondary" sx={{ mt: 0.8 }}>
                            @{user.username}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Joined {profileStats?.joinedAt ? new Date(profileStats.joinedAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : 'recently'}
                          </Typography>
                        </Box>
                        <Box sx={{ textAlign: { xs: 'left', sm: 'right' } }}>
                          <Typography color="text.secondary">Earned Points</Typography>
                          <Typography variant="h5" sx={{ fontWeight: 950, color: '#2f7bff' }}>
                            {(profileStats?.points ?? points).toLocaleString()}
                          </Typography>
                        </Box>
                      </Stack>
                      <Stack direction="row" spacing={4} sx={{ mt: 2.5 }} alignItems="center">
                        <Box>
                          <Typography variant="h6" sx={{ fontWeight: 950 }}>{profileStats?.following ?? user.following?.length ?? 0}</Typography>
                          <Typography color="text.secondary">Following</Typography>
                        </Box>
                        <Box>
                          <Typography variant="h6" sx={{ fontWeight: 950 }}>{profileStats?.followers ?? 0}</Typography>
                          <Typography color="text.secondary">Followers</Typography>
                        </Box>
                        <Paper elevation={0} sx={{ ml: 'auto', px: 2, py: 1.2, borderRadius: 3, bgcolor: 'action.hover', textAlign: 'center' }}>
                          <StarIcon sx={{ color: '#facc15' }} />
                          <Typography variant="body2" sx={{ fontWeight: 900 }}>
                            Rank: {Math.max(1, leaders.findIndex((item) => item.username === user.username) + 1 || leaders.length + 1)}
                          </Typography>
                        </Paper>
                      </Stack>
                      <Stack direction="row" spacing={1} sx={{ mt: 2.5, overflowX: 'auto', pb: 0.5 }}>
                        {[
                          ['posts', `Posts (${profileStats?.posts ?? 0})`],
                          ['liked', 'Liked'],
                          ['commented', 'Commented'],
                        ].map(([value, label]) => (
                          <Button
                            key={value}
                            onClick={() => setProfileTab(value)}
                            sx={{
                              flexShrink: 0,
                              borderRadius: 999,
                              fontWeight: 950,
                              color: profileTab === value ? '#2f7bff' : 'text.secondary',
                              borderBottom: profileTab === value ? '3px solid #2f7bff' : '3px solid transparent',
                            }}
                          >
                            {label}
                          </Button>
                        ))}
                      </Stack>
                    </Box>
                  </Paper>
                )}

                {view === 'social' && (
                  <>
                    <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 2 }}>
                      <TextField
                        value={searchInput}
                        onChange={(event) => setSearchInput(event.target.value)}
                        placeholder="Search promotions, users, posts..."
                        size="small"
                        fullWidth
                        sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3, py: 0.4 } }}
                      />
                      <IconButton aria-label="Search" sx={{ border: '2px solid #2f7bff', color: '#2f7bff', width: 48, height: 48 }}>
                        <SearchIcon />
                      </IconButton>
                      <UserAvatar username={user.username} size={48} ring />
                    </Stack>

                    <Paper elevation={0} sx={{ borderRadius: 4, p: 2.2, mb: 2.2, border: '1px solid', borderColor: 'divider' }}>
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', sm: 'center' }} justifyContent="space-between">
                        <Typography variant="h5" sx={{ fontWeight: 950 }}>
                          Create Post
                        </Typography>
                        <Stack direction="row" sx={{ bgcolor: 'action.hover', borderRadius: 999, p: 0.4 }}>
                          <Button
                            onClick={() => setFeedCategory('all')}
                            sx={{ borderRadius: 999, px: 2.2, fontWeight: 950, color: feedCategory === 'all' ? '#2f7bff' : 'text.secondary', border: feedCategory === 'all' ? '2px solid #2f7bff' : '2px solid transparent' }}
                          >
                            All Posts
                          </Button>
                          <Button
                            onClick={() => setFeedCategory('promotion')}
                            sx={{ borderRadius: 999, px: 2.2, fontWeight: 950, color: feedCategory === 'promotion' ? '#2f7bff' : 'text.secondary', border: feedCategory === 'promotion' ? '2px solid #2f7bff' : '2px solid transparent' }}
                          >
                            Promotions
                          </Button>
                        </Stack>
                      </Stack>
                      <Button
                        fullWidth
                        onClick={() => setCreateOpen(true)}
                        sx={{ justifyContent: 'flex-start', px: 0.5, py: 2.4, color: 'text.secondary', fontSize: '1.08rem', fontWeight: 600 }}
                      >
                        What's on your mind?
                      </Button>
                      <Box sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 1.4 }}>
                        <Stack direction="row" alignItems="center" spacing={0.6}>
                          <IconButton aria-label="Add photo" onClick={() => setCreateOpen(true)} sx={{ color: '#2f7bff' }}>
                            <PhotoCameraOutlinedIcon />
                          </IconButton>
                          <IconButton aria-label="Add feeling" onClick={() => setCreateOpen(true)} sx={{ color: '#2f7bff' }}>
                            <SentimentSatisfiedAltOutlinedIcon />
                          </IconButton>
                          <Button startIcon={<CampaignOutlinedIcon />} onClick={() => { setFeedCategory('promotion'); setCreateOpen(true); }} sx={{ color: '#2f7bff', fontWeight: 950 }}>
                            Promote
                          </Button>
                          <Box sx={{ flex: 1 }} />
                          <Button variant="outlined" startIcon={<SendIcon />} onClick={() => setCreateOpen(true)} sx={{ borderRadius: 999, px: 3, py: 1, fontWeight: 950, color: 'text.primary', borderColor: 'text.secondary' }}>
                            Post
                          </Button>
                        </Stack>
                      </Box>
                    </Paper>

                    <Stack direction="row" spacing={1.2} sx={{ mb: 2.2, overflowX: 'auto', pb: 0.5 }}>
                      {[
                        ['latest', 'All Post'],
                        ['foryou', 'For You'],
                        ['liked', 'Most Liked'],
                        ['commented', 'Most Commented'],
                      ].map(([value, label]) => (
                        <Chip
                          key={value}
                          label={label}
                          clickable
                          onClick={() => setFeedSort(value)}
                          sx={{
                            flexShrink: 0,
                            px: 1,
                            py: 2.2,
                            fontWeight: 950,
                            bgcolor: feedSort === value ? '#0b84ff' : 'transparent',
                            color: feedSort === value ? '#fff' : 'text.secondary',
                            border: '1px solid',
                            borderColor: feedSort === value ? '#0b84ff' : 'divider',
                          }}
                        />
                      ))}
                    </Stack>

                    {suggestedUsers.length > 0 && (
                      <Paper elevation={0} sx={{ borderRadius: 4, p: 2, mb: 2.5, border: '1px solid', borderColor: 'divider' }}>
                        <Typography variant="h6" sx={{ fontWeight: 950, mb: 1.6 }}>
                          Suggested for you
                        </Typography>
                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4,1fr)' }, gap: 1.4 }}>
                          {suggestedUsers.map((suggestion) => (
                            <Paper key={suggestion.username} elevation={0} sx={{ position: 'relative', borderRadius: 3, p: 1.6, textAlign: 'center', bgcolor: 'action.hover' }}>
                              <IconButton
                                size="small"
                                aria-label={`Dismiss ${suggestion.username}`}
                                onClick={() => setDismissedSuggestions((current) => [...current, suggestion.username])}
                                sx={{ position: 'absolute', top: 6, right: 6, bgcolor: '#fff', color: '#111827', width: 28, height: 28 }}
                              >
                                <CloseIcon fontSize="small" />
                              </IconButton>
                              <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                                <UserAvatar username={suggestion.username} size={68} ring />
                              </Box>
                              <Typography sx={{ fontWeight: 950, mt: 1 }} noWrap>
                                {suggestion.name}
                              </Typography>
                              <Typography variant="body2" color="text.secondary" noWrap>
                                @{suggestion.username}
                              </Typography>
                              <Button fullWidth variant="contained" onClick={() => handleFollow(suggestion.username)} sx={{ mt: 1.4, borderRadius: 999, fontWeight: 950 }}>
                                Follow
                              </Button>
                            </Paper>
                          ))}
                        </Box>
                      </Paper>
                    )}
                  </>
                )}

                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5, px: 0.5 }}>
                  <Typography sx={{ fontWeight: 950 }}>
                    {view === 'profile' ? (profileTab === 'liked' ? 'Liked posts' : profileTab === 'commented' ? 'Commented posts' : 'My posts') : search ? `Results for "${search}"` : feedCategory === 'promotion' ? 'Promotions' : 'Public feed'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {totalPosts} total post{totalPosts === 1 ? '' : 's'}
                  </Typography>
                </Stack>

                {error && (
                  <Alert
                    severity="error"
                    sx={{ mb: 2, borderRadius: 3 }}
                    action={
                      <Button color="inherit" size="small" startIcon={<RefreshIcon />} onClick={loadFirstPage}>
                        Retry
                      </Button>
                    }
                  >
                    {error}
                  </Alert>
                )}

                {(view === 'profile' ? profileLoading : loading) ? (
                  <Stack spacing={2.5}>
                    {[1, 2].map((item) => (
                      <Paper key={item} elevation={0} sx={{ borderRadius: 5, p: 2.5, border: '1px solid', borderColor: 'divider' }}>
                        <Stack direction="row" spacing={1.5} alignItems="center">
                          <Skeleton variant="circular" width={56} height={56} />
                          <Box sx={{ flex: 1 }}>
                            <Skeleton width="42%" height={28} />
                            <Skeleton width="28%" />
                          </Box>
                        </Stack>
                        <Skeleton sx={{ mt: 2 }} height={24} />
                        <Skeleton variant="rounded" height={280} sx={{ mt: 2, borderRadius: 4 }} />
                      </Paper>
                    ))}
                  </Stack>
                ) : visiblePosts.length === 0 ? (
                  <Paper elevation={0} sx={{ borderRadius: 5, p: 4, textAlign: 'center', border: '1px dashed', borderColor: 'divider' }}>
                    <Avatar sx={{ width: 72, height: 72, mx: 'auto', bgcolor: 'primary.main' }}>
                      <GroupsIcon sx={{ fontSize: 38 }} />
                    </Avatar>
                    <Typography variant="h6" sx={{ fontWeight: 950, mt: 2 }}>
                      {view === 'profile' ? (profileTab === 'posts' ? 'You have not posted yet' : 'Nothing here yet') : search ? 'No matching posts' : 'The feed is waiting for its first post'}
                    </Typography>
                    <Typography color="text.secondary" sx={{ mt: 0.8, mb: 2.5 }}>
                      Add text, a photo, or both. Neither one is mandatory on its own.
                    </Typography>
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreateOpen(true)} sx={{ borderRadius: 999, px: 3 }}>
                      Create post
                    </Button>
                  </Paper>
                ) : (
                  <Stack spacing={2.5}>
                    {visiblePosts.map((post) => (
                      <PostCard
                        key={post.id}
                        post={post}
                        authorLevel={levelForUsername(post.username)}
                        currentUser={user}
                        isFollowing={(user.following || []).includes(post.username)}
                        engagementCount={engagementCount}
                        onLike={handleLike}
                        onComment={handleComment}
                        onFollow={handleFollow}
                        onDelete={setDeleteTarget}
                        onNotify={setNotice}
                      />
                    ))}
                  </Stack>
                )}

                {view === 'social' && !loading && posts.length > 0 && (
                  <Box ref={loadMoreRef} sx={{ textAlign: 'center', py: 3 }}>
                    {hasMore ? (
                      <Button variant="outlined" onClick={loadMore} disabled={loadingMore} sx={{ borderRadius: 999, px: 3 }}>
                        {loadingMore ? <CircularProgress size={20} sx={{ mr: 1 }} /> : null}
                        {loadingMore ? 'Loading more...' : 'Load more posts'}
                      </Button>
                    ) : (
                      <Typography color="text.secondary">You are all caught up</Typography>
                    )}
                  </Box>
                )}
              </>
            )}
          </Box>

          <Box sx={{ display: { xs: 'none', md: 'block' }, position: 'sticky', top: 100 }}>
            <Stack spacing={2.5}>
              {leadersCard}
              <Paper elevation={0} sx={{ borderRadius: 4, p: 2, border: '1px solid', borderColor: 'divider' }}>
                <Typography sx={{ fontWeight: 950, mb: 0.8 }}>How it works</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.65 }}>
                  Every post is public. Likes and comments save the username and update on screen instantly.
                </Typography>
              </Paper>
            </Stack>
          </Box>
        </Box>
      </Container>

      <Fab
        color="primary"
        aria-label="Create post"
        onClick={() => setCreateOpen(true)}
        sx={{
          position: 'fixed',
          right: { xs: 18, md: 32 },
          bottom: { xs: 92, md: 32 },
          width: 64,
          height: 64,
          bgcolor: 'transparent',
          color: '#2f7bff',
          border: '2px solid #2f7bff',
          boxShadow: '0 12px 30px rgba(37,99,235,.28)',
          '&:hover': { bgcolor: 'rgba(37,99,235,.12)' },
        }}
      >
        <AddIcon sx={{ fontSize: 36 }} />
      </Fab>

      {isMobile && (
        <Paper
          elevation={8}
          sx={{
            position: 'fixed',
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 1200,
            borderTop: '1px solid',
            borderColor: 'divider',
            bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#050b18' : '#ffffff'),
          }}
        >
          <BottomNavigation
            showLabels
            value={view}
            onChange={(_event, value) => handleNav(value)}
            sx={{ bgcolor: 'transparent', height: 72, '& .MuiBottomNavigationAction-label': { fontSize: '.72rem', fontWeight: 800 } }}
          >
            {navItems.map((item) => (
              <BottomNavigationAction key={item.value} value={item.value} label={item.label} icon={item.icon} sx={{ minWidth: 0, px: 0.2 }} />
            ))}
          </BottomNavigation>
        </Paper>
      )}

      <CreatePostDialog open={createOpen} user={user} onClose={() => setCreateOpen(false)} onCreate={handleCreate} />

      <Dialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)}>
        <DialogTitle sx={{ fontWeight: 900 }}>Delete this post?</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">This will remove the post, its likes and its comments.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={confirmDelete}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={Boolean(notice)} autoHideDuration={3200} onClose={() => setNotice('')} message={notice} />
    </Box>
  );
}

export default function App() {
  const [mode, setMode] = useState(() => localStorage.getItem('mini_social_theme') || 'dark');
  const theme = useMemo(() => buildTheme(mode), [mode]);

  function toggleMode() {
    setMode((current) => {
      const next = current === 'dark' ? 'light' : 'dark';
      localStorage.setItem('mini_social_theme', next);
      return next;
    });
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <SocialApp mode={mode} onToggleMode={toggleMode} />
      </AuthProvider>
    </ThemeProvider>
  );
}
