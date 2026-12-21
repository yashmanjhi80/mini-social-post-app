import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Collapse,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import RocketLaunchOutlinedIcon from '@mui/icons-material/RocketLaunchOutlined';
import DiamondOutlinedIcon from '@mui/icons-material/DiamondOutlined';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import ShareOutlinedIcon from '@mui/icons-material/ShareOutlined';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import SendIcon from '@mui/icons-material/Send';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import UserAvatar, { timeAgo } from './UserAvatar';

/**
 * Reusable feed card inspired by the TaskPlanet Social page:
 * dark rounded card, author row with Follow, large media, purple engagement
 * strip, then like / comment / share actions with +5 chips.
 */
const COMMENT_SUGGESTIONS = [
  'How motivated are you today?',
  'How many stars would you give this?',
  "What's your favorite part of this post?",
  'Good morning everyone, have a great day!',
];

export default function PostCard({
  post,
  authorLevel = { label: 'Member', number: 1 },
  currentUser,
  isFollowing,
  engagementCount,
  onLike,
  onComment,
  onFollow,
  onDelete,
  onNotify,
}) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);
  const [likesOpen, setLikesOpen] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState(null);

  const isOwnPost = currentUser?.username === post.username;
  const isBoosted = post.likeCount >= 5 || post.commentCount >= 3;
  const likedByText = useMemo(() => {
    if (!post.likes.length) return '';
    const first = post.likes[post.likes.length - 1].username;
    return post.likes.length === 1 ? `Liked by @${first}` : `Liked by @${first} and ${post.likes.length - 1} others`;
  }, [post.likes]);

  async function submitComment(event) {
    event.preventDefault();
    const text = commentText.trim();
    if (!text) return;
    setCommentLoading(true);
    try {
      await onComment(post, text);
      setCommentText('');
      setCommentsOpen(true);
    } finally {
      setCommentLoading(false);
    }
  }

  async function sharePost() {
    const shareData = {
      title: `Post by @${post.username}`,
      text: post.text || 'Check out this post on Mini Social',
      url: window.location.href,
    };
    try {
      if (navigator.share) await navigator.share(shareData);
      else {
        await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);
        onNotify('Post link copied');
      }
    } catch (error) {
      // Closing the native share sheet is not an error worth showing.
    }
  }

  return (
    <Paper
      component="article"
      elevation={0}
      sx={{
        borderRadius: { xs: 4, sm: 5 },
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        overflow: 'hidden',
        boxShadow: (theme) =>
          theme.palette.mode === 'dark' ? '0 18px 45px rgba(0,0,0,.28)' : '0 16px 40px rgba(15,23,42,.08)',
      }}
    >
      <Box sx={{ px: { xs: 2, sm: 2.5 }, pt: 2 }}>
        <Stack direction="row" spacing={0.8} alignItems="center" sx={{ color: 'text.secondary', mb: 1.6 }}>
          <RocketLaunchOutlinedIcon fontSize="small" />
          <Typography variant="body2" sx={{ fontWeight: 800 }}>
            {isBoosted ? 'Boosted' : 'Community post'}
          </Typography>
        </Stack>

        <Stack direction="row" spacing={1.5} alignItems="flex-start">
          <UserAvatar username={post.username} size={56} ring />
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
              <Typography variant="h6" sx={{ fontWeight: 900, lineHeight: 1.15, maxWidth: 170 }} noWrap>
                {post.authorName || post.username}
              </Typography>
              <Chip
                icon={<DiamondOutlinedIcon sx={{ fontSize: 16 }} />}
                label={`${authorLevel.number} ${authorLevel.label}`}
                size="small"
                sx={{
                  height: 28,
                  borderRadius: 999,
                  bgcolor: 'rgba(37,99,235,.14)',
                  color: '#60a5fa',
                  fontWeight: 900,
                  '& .MuiChip-icon': { color: '#7dd3fc', ml: 0.7 },
                }}
              />
            </Stack>
            <Typography sx={{ color: 'text.secondary', mt: 0.25 }}>@{post.username}</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {timeAgo(post.createdAt)}
            </Typography>
          </Box>

          {!isOwnPost && (
            <Button
              variant={isFollowing ? 'contained' : 'outlined'}
              onClick={() => onFollow(post.username)}
              sx={{
                borderRadius: 999,
                px: { xs: 1.8, sm: 2.6 },
                py: 0.75,
                fontWeight: 900,
                textTransform: 'none',
                borderWidth: 2,
                '&:hover': { borderWidth: 2 },
              }}
            >
              {isFollowing ? 'Following' : 'Follow'}
            </Button>
          )}
          <IconButton aria-label="Post options" onClick={(event) => setMenuAnchor(event.currentTarget)} sx={{ mt: -0.4 }}>
            <MoreHorizIcon />
          </IconButton>
          <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
            <MenuItem
              onClick={() => {
                setMenuAnchor(null);
                sharePost();
              }}
            >
              Share post
            </MenuItem>
            {isOwnPost && (
              <MenuItem
                onClick={() => {
                  setMenuAnchor(null);
                  onDelete(post);
                }}
                sx={{ color: 'error.main' }}
              >
                <DeleteOutlineIcon fontSize="small" sx={{ mr: 1 }} /> Delete post
              </MenuItem>
            )}
          </Menu>
        </Stack>

        {post.category === 'promotion' && (
          <Chip label="Promotion" size="small" sx={{ mt: 1.6, bgcolor: 'rgba(250,204,21,.14)', color: '#facc15', border: '1px solid rgba(250,204,21,.55)', fontWeight: 900 }} />
        )}
        {post.text && (
          <Typography sx={{ mt: 2, fontSize: { xs: '1.08rem', sm: '1.18rem' }, lineHeight: 1.45, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {post.text}
          </Typography>
        )}
      </Box>

      {post.image && (
        <Box sx={{ px: { xs: 2, sm: 2.5 }, mt: 2 }}>
          <Box
            component="img"
            src={post.image}
            alt={post.text ? `Image shared by ${post.username}` : `Post image by ${post.username}`}
            loading="lazy"
            sx={{
              display: 'block',
              width: '100%',
              aspectRatio: '4 / 3',
              maxHeight: 620,
              objectFit: 'cover',
              borderRadius: 3.5,
              bgcolor: 'action.hover',
            }}
          />
        </Box>
      )}

      <Box sx={{ px: { xs: 2, sm: 2.5 }, pt: 2, pb: 1.2 }}>
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{
            px: 1.6,
            py: 1.05,
            borderRadius: 2.5,
            color: '#e9d5ff',
            background: 'linear-gradient(90deg, rgba(88,28,135,.78), rgba(49,46,129,.72))',
            border: '1px solid rgba(192,132,252,.35)',
          }}
        >
          <Stack direction="row" spacing={0.8} alignItems="center" sx={{ minWidth: 0 }}>
            <AutoAwesomeIcon fontSize="small" />
            <Typography variant="body2" sx={{ fontWeight: 900 }} noWrap>
              Like + Comment to earn +5 Pts
            </Typography>
          </Stack>
          <Typography variant="body2" sx={{ fontWeight: 900, ml: 1 }}>
            {Math.min(15, engagementCount)}/15
          </Typography>
        </Stack>

        {likedByText && (
          <Button
            onClick={() => setLikesOpen(true)}
            sx={{ mt: 1, p: 0, minWidth: 0, color: 'text.secondary', textTransform: 'none', fontWeight: 700 }}
          >
            {likedByText}
          </Button>
        )}

        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mt: 0.6 }}>
          <Stack direction="row" alignItems="center" spacing={0.4}>
            <IconButton
              aria-label={post.likedByMe ? 'Unlike post' : 'Like post'}
              onClick={() => onLike(post)}
              sx={{ color: post.likedByMe ? '#f43f5e' : 'text.secondary' }}
            >
              {post.likedByMe ? <FavoriteIcon /> : <FavoriteBorderIcon />}
            </IconButton>
            <Typography sx={{ fontWeight: 900, minWidth: 18 }}>{post.likeCount}</Typography>
            <Chip label="+5" size="small" sx={{ height: 24, bgcolor: 'rgba(219,39,119,.18)', color: '#f472b6', fontWeight: 900 }} />
          </Stack>

          <Stack direction="row" alignItems="center" spacing={0.4}>
            <IconButton aria-label="View comments" onClick={() => setCommentsOpen((open) => !open)} sx={{ color: 'text.secondary' }}>
              <ChatBubbleOutlineIcon />
            </IconButton>
            <Typography sx={{ fontWeight: 900, minWidth: 18 }}>{post.commentCount}</Typography>
            <Chip label="+5" size="small" sx={{ height: 24, bgcolor: 'rgba(124,58,237,.22)', color: '#c4b5fd', fontWeight: 900 }} />
          </Stack>

          <IconButton aria-label="Share post" onClick={sharePost} sx={{ color: 'text.secondary' }}>
            <ShareOutlinedIcon />
          </IconButton>
        </Stack>
      </Box>

      <Collapse in={commentsOpen} timeout="auto" unmountOnExit>
        <Divider />
        <Box sx={{ px: { xs: 2, sm: 2.5 }, py: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 950, mb: 2 }}>
            Comments ({post.commentCount})
          </Typography>
          {post.comments.length === 0 ? (
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              No comments yet. Start the conversation.
            </Typography>
          ) : (
            <Stack spacing={1.7} sx={{ mb: 2 }}>
              {post.comments.map((comment) => (
                <Stack key={comment.id} direction="row" spacing={1.2} alignItems="flex-start">
                  <UserAvatar username={comment.username} size={36} />
                  <Box sx={{ minWidth: 0, bgcolor: 'action.hover', borderRadius: 3, px: 1.5, py: 1, flex: 1 }}>
                    <Stack direction="row" spacing={1} alignItems="baseline" flexWrap="wrap">
                      <Typography variant="body2" sx={{ fontWeight: 900 }}>
                        @{comment.username}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {timeAgo(comment.createdAt)}
                      </Typography>
                    </Stack>
                    <Typography variant="body2" sx={{ mt: 0.3, overflowWrap: 'anywhere' }}>
                      {comment.text}
                    </Typography>
                  </Box>
                </Stack>
              ))}
            </Stack>
          )}

          <Box sx={{ bgcolor: 'action.hover', borderRadius: 3, p: 1.6, mb: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
              <Box>
                <Typography sx={{ fontWeight: 950 }}>Start a conversation</Typography>
                <Typography variant="caption" color="text.secondary">
                  Tap any suggestion to use it
                </Typography>
              </Box>
              <Chip label="+5 Points" size="small" sx={{ bgcolor: 'rgba(124,58,237,.22)', color: '#c4b5fd', fontWeight: 900 }} />
            </Stack>
            <Stack direction="row" flexWrap="wrap" useFlexGap spacing={1} sx={{ mt: 1.4 }}>
              {COMMENT_SUGGESTIONS.map((suggestion) => (
                <Chip key={suggestion} label={suggestion} clickable onClick={() => setCommentText(suggestion)} sx={{ height: 'auto', py: 0.7, '& .MuiChip-label': { whiteSpace: 'normal' } }} />
              ))}
            </Stack>
          </Box>

          <Box component="form" onSubmit={submitComment}>
            <Stack direction="row" spacing={1.2} alignItems="center">
              <UserAvatar username={currentUser?.username || 'you'} size={38} />
              <TextField
                value={commentText}
                onChange={(event) => setCommentText(event.target.value)}
                placeholder="Write a comment..."
                size="small"
                fullWidth
                inputProps={{ maxLength: 500 }}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 999 } }}
              />
              <IconButton
                type="submit"
                color="primary"
                disabled={!commentText.trim() || commentLoading}
                aria-label="Send comment"
                sx={{ bgcolor: 'primary.main', color: '#fff', '&:hover': { bgcolor: 'primary.dark' }, '&.Mui-disabled': { bgcolor: 'action.disabledBackground' } }}
              >
                <SendIcon fontSize="small" />
              </IconButton>
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.2 }}>
              Earn up to 5 Points for every Like + quality comment (5+ words recommended).
            </Typography>
          </Box>
        </Box>
      </Collapse>

      <Dialog open={likesOpen} onClose={() => setLikesOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 900 }}>Liked by</DialogTitle>
        <DialogContent>
          <List disablePadding>
            {post.likes.map((like) => (
              <ListItem key={like.userId} disableGutters>
                <ListItemAvatar>
                  <UserAvatar username={like.username} size={40} />
                </ListItemAvatar>
                <ListItemText primary={`@${like.username}`} secondary={timeAgo(like.createdAt)} />
              </ListItem>
            ))}
          </List>
        </DialogContent>
      </Dialog>
    </Paper>
  );
}
