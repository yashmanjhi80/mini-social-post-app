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
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import GroupsIcon from '@mui/icons-material/Groups';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import LightModeIcon from '@mui/icons-material/LightMode';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import PublicIcon from '@mui/icons-material/Public';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchIcon from '@mui/icons-material/Search';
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
      const data = await api.getPosts({ page: 1, limit: PAGE_SIZE, q: search });
      setPosts(data.posts);
      setPage(1);
      setHasMore(data.pagination.hasMore);
      setTotalPosts(data.pagination.total);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, user]);

  useEffect(() => {
    loadFirstPage();
  }, [loadFirstPage]);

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
      const data = await api.getPosts({ page: nextPage, limit: PAGE_SIZE, q: search });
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
  }, [hasMore, loading, loadingMore, page, search]);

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
      const current = score.get(post.username) || { username: post.username, posts: 0, likes: 0, comments: 0 };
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

  const visiblePosts = view === 'profile' ? ownPosts : posts;

  function replacePost(updatedPost) {
    setPosts((current) => current.map((post) => (post.id === updatedPost.id ? updatedPost : post)));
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
    if (!search) {
      setPosts((current) => [data.post, ...current]);
      setTotalPosts((count) => count + 1);
    } else {
      setSearchInput('');
      setSearch('');
    }
    setView('social');
    setNotice('Your post is live');
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await api.deletePost(deleteTarget.id);
      setPosts((current) => current.filter((post) => post.id !== deleteTarget.id));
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
      <Box sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', bgcolor: 'background.default' }}>
        <Stack spacing={2} alignItems="center">
          <CircularProgress />
          <Typography color="text.secondary">Opening Mini Social...</Typography>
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
          <Typography variant="h4" sx={{ fontWeight: 950, letterSpacing: '-.04em', flexGrow: 1 }}>
            Social
          </Typography>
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
                  <Paper elevation={0} sx={{ borderRadius: 4, p: 2.5, mb: 2.5, border: '1px solid', borderColor: 'divider' }}>
                    <Stack direction="row" spacing={2} alignItems="center">
                      <UserAvatar username={user.username} size={72} ring />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="h5" sx={{ fontWeight: 950 }}>
                          {user.name}
                        </Typography>
                        <Typography color="text.secondary">@{user.username}</Typography>
                        <Stack direction="row" spacing={1} sx={{ mt: 1 }} flexWrap="wrap" useFlexGap>
                          <Chip label={`${ownPosts.length} loaded posts`} size="small" />
                          <Chip label={`${points} points`} size="small" color="warning" />
                          <Chip label={`${user.following?.length || 0} following`} size="small" />
                        </Stack>
                      </Box>
                    </Stack>
                  </Paper>
                )}

                {view === 'social' && (
                  <Paper elevation={0} sx={{ borderRadius: 4, p: 2, mb: 2.5, border: '1px solid', borderColor: 'divider' }}>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <UserAvatar username={user.username} size={46} ring />
                      <Button
                        fullWidth
                        onClick={() => setCreateOpen(true)}
                        sx={{
                          justifyContent: 'flex-start',
                          borderRadius: 999,
                          px: 2,
                          py: 1.35,
                          color: 'text.secondary',
                          bgcolor: 'action.hover',
                          fontWeight: 700,
                        }}
                      >
                        Share something with everyone...
                      </Button>
                    </Stack>
                    <TextField
                      value={searchInput}
                      onChange={(event) => setSearchInput(event.target.value)}
                      placeholder="Search posts or usernames"
                      size="small"
                      fullWidth
                      sx={{ mt: 2, '& .MuiOutlinedInput-root': { borderRadius: 999 } }}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <SearchIcon color="action" />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Paper>
                )}

                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5, px: 0.5 }}>
                  <Typography sx={{ fontWeight: 950 }}>
                    {view === 'profile' ? 'My posts' : search ? `Results for "${search}"` : 'Public feed'}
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

                {loading ? (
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
                      {view === 'profile' ? 'You have not posted yet' : search ? 'No matching posts' : 'The feed is waiting for its first post'}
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
