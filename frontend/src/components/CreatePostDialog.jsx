import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import LinkOutlinedIcon from '@mui/icons-material/LinkOutlined';
import UserAvatar from './UserAvatar';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

/** Create-post sheet. Text and image are each optional, but one is required. */
export default function CreatePostDialog({ open, user, onClose, onCreate }) {
  const [text, setText] = useState('');
  const [category, setCategory] = useState('general');
  const [imageFile, setImageFile] = useState(null);
  const [imageUrl, setImageUrl] = useState('');
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!open) {
      setText('');
      setCategory('general');
      setImageFile(null);
      setImageUrl('');
      setPreview('');
      setError('');
    }
  }, [open]);

  useEffect(() => () => {
    if (preview.startsWith('blob:')) URL.revokeObjectURL(preview);
  }, [preview]);

  function chooseImage(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Image must be 2 MB or smaller');
      return;
    }
    setError('');
    setImageFile(file);
    setImageUrl('');
    setPreview(URL.createObjectURL(file));
  }

  async function submit(event) {
    event.preventDefault();
    if (!text.trim() && !imageFile && !imageUrl.trim()) {
      setError('Add text, an image, or both');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('text', text.trim());
      formData.append('category', category);
      if (imageFile) formData.append('image', imageFile);
      else if (imageUrl.trim()) formData.append('imageUrl', imageUrl.trim());
      await onCreate(formData);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: 4 } }}>
      <DialogTitle sx={{ fontWeight: 900, pr: 7 }}>
        Create post
        <IconButton aria-label="Close" onClick={onClose} disabled={loading} sx={{ position: 'absolute', right: 12, top: 12 }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <Box component="form" onSubmit={submit}>
        <DialogContent sx={{ pt: 0 }}>
          <Stack direction="row" spacing={1.4} alignItems="center" sx={{ mb: 2 }}>
            <UserAvatar username={user?.username || 'you'} size={46} ring />
            <Box>
              <Typography sx={{ fontWeight: 900 }}>{user?.name}</Typography>
              <Typography variant="body2" color="text.secondary">
                @{user?.username} • Public feed
              </Typography>
            </Box>
          </Stack>

          {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 3 }}>{error}</Alert>}

          <ToggleButtonGroup
            exclusive
            fullWidth
            value={category}
            onChange={(_event, value) => value && setCategory(value)}
            sx={{ mb: 2, '& .MuiToggleButton-root': { borderRadius: 999, textTransform: 'none', fontWeight: 900 } }}
          >
            <ToggleButton value="general">All Posts</ToggleButton>
            <ToggleButton value="promotion">Promotions</ToggleButton>
          </ToggleButtonGroup>

          <TextField
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="What do you want to share?"
            multiline
            minRows={4}
            fullWidth
            inputProps={{ maxLength: 1000 }}
            helperText={`${text.length}/1000 • Text is optional if you add an image`}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
          />

          <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={chooseImage} />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2} sx={{ mt: 1.5 }}>
            <Button variant="outlined" startIcon={<ImageOutlinedIcon />} onClick={() => fileInputRef.current?.click()} sx={{ borderRadius: 999, textTransform: 'none', fontWeight: 800 }}>
              Upload image
            </Button>
            <Typography variant="body2" color="text.secondary" sx={{ alignSelf: 'center' }}>
              JPG, PNG, GIF or WebP • Max 2 MB
            </Typography>
          </Stack>

          <TextField
            value={imageUrl}
            onChange={(event) => {
              setImageUrl(event.target.value);
              setImageFile(null);
              setPreview(event.target.value.trim());
            }}
            placeholder="Or paste an image URL"
            fullWidth
            sx={{ mt: 2, '& .MuiOutlinedInput-root': { borderRadius: 999 } }}
            InputProps={{ startAdornment: <LinkOutlinedIcon sx={{ color: 'text.secondary', mr: 1 }} /> }}
          />

          {preview && (
            <Box sx={{ position: 'relative', mt: 2 }}>
              <Box component="img" src={preview} alt="Selected post preview" sx={{ width: '100%', maxHeight: 360, objectFit: 'cover', borderRadius: 3, display: 'block' }} />
              <IconButton
                aria-label="Remove image"
                onClick={() => {
                  setImageFile(null);
                  setImageUrl('');
                  setPreview('');
                }}
                sx={{ position: 'absolute', top: 10, right: 10, bgcolor: 'rgba(0,0,0,.65)', color: '#fff', '&:hover': { bgcolor: 'rgba(0,0,0,.8)' } }}
              >
                <CloseIcon />
              </IconButton>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={onClose} disabled={loading} sx={{ textTransform: 'none', fontWeight: 800 }}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={loading} sx={{ borderRadius: 999, px: 3.5, textTransform: 'none', fontWeight: 900 }}>
            {loading ? <CircularProgress size={22} color="inherit" /> : 'Post'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
