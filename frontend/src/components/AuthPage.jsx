import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import AlternateEmailIcon from '@mui/icons-material/AlternateEmail';
import GroupsIcon from '@mui/icons-material/Groups';
import PhotoCameraBackOutlinedIcon from '@mui/icons-material/PhotoCameraBackOutlined';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import { useAuth } from '../context/AuthContext';

const fieldSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: 999,
    color: '#fff',
    backgroundColor: 'rgba(255,255,255,.035)',
    '& fieldset': { borderColor: 'rgba(148,163,184,.38)' },
    '&:hover fieldset': { borderColor: 'rgba(148,163,184,.7)' },
    '&.Mui-focused fieldset': { borderColor: '#2f7bff' },
  },
  '& .MuiInputLabel-root': { color: '#94a3b8' },
  '& .MuiInputLabel-root.Mui-focused': { color: '#7db4ff' },
  '& input:-webkit-autofill': {
    WebkitBoxShadow: '0 0 0 100px #0b1220 inset',
    WebkitTextFillColor: '#fff',
  },
};

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const isRegister = mode === 'register';

  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const minWait = new Promise((resolve) => setTimeout(resolve, 1800));
      if (isRegister) await Promise.all([register(form), minWait]);
      else await Promise.all([login({ email: form.email, password: form.password }), minWait]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Box sx={{ minHeight: '100dvh', bgcolor: '#f2b705', color: '#0f172a' }}>
      {loading && (
        <Box sx={{ position: 'fixed', inset: 0, zIndex: 2000, display: 'grid', placeItems: 'center', bgcolor: 'rgba(5,11,24,.55)', backdropFilter: 'blur(6px)' }}>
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
      <Container maxWidth="sm" sx={{ px: { xs: 0, sm: 2 }, py: { xs: 0, sm: 3 } }}>
        <Paper
          elevation={0}
          sx={{
            overflow: 'hidden',
            minHeight: { xs: '100dvh', sm: 'auto' },
            borderRadius: { xs: 0, sm: 6 },
            bgcolor: '#f2b705',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <Box sx={{ px: 3, pt: { xs: 4, sm: 5 }, pb: 3, textAlign: 'center', position: 'relative' }}>
            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2.5 }}>
              <Box component="img" src="/pipit-logo-charcoal.png" alt="PIPIT logo" sx={{ width: { xs: 240, sm: 280 }, maxWidth: '80%', display: 'block' }} />
            </Box>
            <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: '-.03em', lineHeight: 1.08, color: '#0f172a' }}>
              Post. Like. Earn Points.
            </Typography>
            <Typography sx={{ mt: 1.4, mx: 'auto', maxWidth: 430, fontWeight: 600, color: 'rgba(15,23,42,.78)' }}>
              Create a post, share a photo, and connect with everyone on the public social feed.
            </Typography>
            <Stack direction="row" justifyContent="center" spacing={0.8} sx={{ mt: 2 }}>
              <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: '#2563eb' }} />
              <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.65)' }} />
              <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.65)' }} />
            </Stack>
          </Box>

          <Box
            sx={{
              bgcolor: '#050b18',
              color: '#fff',
              borderRadius: '34px 34px 0 0',
              px: { xs: 2.5, sm: 4 },
              pt: 3.5,
              pb: 4,
              flex: 1,
            }}
          >
            <Typography variant="h5" sx={{ fontWeight: 900 }}>
              {isRegister ? 'Create your account' : 'Login to PIPIT'}
            </Typography>
            <Typography sx={{ mt: 1, color: '#94a3b8', lineHeight: 1.55 }}>
              {isRegister
                ? 'Choose a username, then post text, a photo, or both for everyone to see.'
                : 'Login to create posts, like what you enjoy, and join the conversation.'}
            </Typography>

            {error && (
              <Alert severity="error" sx={{ mt: 2.5, borderRadius: 3 }}>
                {error}
              </Alert>
            )}

            <Box component="form" onSubmit={submit} sx={{ mt: 3 }}>
              <Stack spacing={2}>
                {isRegister && (
                  <>
                    <TextField
                      label="Full name"
                      value={form.name}
                      onChange={update('name')}
                      required
                      fullWidth
                      autoComplete="name"
                      sx={fieldSx}
                      InputProps={{ startAdornment: <InputAdornment position="start"><PersonOutlineIcon sx={{ color: '#94a3b8' }} /></InputAdornment> }}
                    />
                    <TextField
                      label="Username"
                      value={form.username}
                      onChange={update('username')}
                      required
                      fullWidth
                      autoComplete="username"
                      helperText="Letters, numbers, dots and underscores"
                      sx={{ ...fieldSx, '& .MuiFormHelperText-root': { color: '#64748b', ml: 2 } }}
                      InputProps={{ startAdornment: <InputAdornment position="start"><AlternateEmailIcon sx={{ color: '#94a3b8' }} /></InputAdornment> }}
                    />
                  </>
                )}
                <TextField
                  label="Email"
                  type="email"
                  value={form.email}
                  onChange={update('email')}
                  required
                  fullWidth
                  autoComplete="email"
                  sx={fieldSx}
                  InputProps={{ startAdornment: <InputAdornment position="start"><EmailOutlinedIcon sx={{ color: '#94a3b8' }} /></InputAdornment> }}
                />
                <TextField
                  label="Password"
                  type="password"
                  value={form.password}
                  onChange={update('password')}
                  required
                  fullWidth
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  inputProps={{ minLength: 6 }}
                  sx={fieldSx}
                  InputProps={{ startAdornment: <InputAdornment position="start"><LockOutlinedIcon sx={{ color: '#94a3b8' }} /></InputAdornment> }}
                />
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  disabled={loading}
                  sx={{
                    py: 1.65,
                    borderRadius: 999,
                    bgcolor: '#fff',
                    color: '#0f172a',
                    fontWeight: 900,
                    fontSize: '1rem',
                    textTransform: 'none',
                    '&:hover': { bgcolor: '#e2e8f0' },
                  }}
                >
                  {loading ? <CircularProgress size={24} /> : isRegister ? 'Create account' : 'Sign in with Email'}
                </Button>
              </Stack>
            </Box>

            <Stack direction="row" alignItems="center" justifyContent="center" spacing={0.8} sx={{ mt: 2.2, color: '#34d399' }}>
              <VerifiedUserOutlinedIcon fontSize="small" />
              <Typography variant="body2" sx={{ fontWeight: 800 }}>
                Secure password hashing • Fast • Simple
              </Typography>
            </Stack>

            <Typography align="center" sx={{ mt: 2.5, color: '#94a3b8' }}>
              {isRegister ? 'Already have an account?' : 'New here?'}{' '}
              <Button
                onClick={() => {
                  setMode(isRegister ? 'login' : 'register');
                  setError('');
                }}
                sx={{ color: '#60a5fa', fontWeight: 900, textTransform: 'none', p: 0, minWidth: 0 }}
              >
                {isRegister ? 'Login' : 'Create account'}
              </Button>
            </Typography>

            <Stack direction="row" justifyContent="center" spacing={2} sx={{ mt: 2, color: '#64748b' }}>
              <Stack direction="row" spacing={0.5} alignItems="center">
                <FavoriteBorderIcon fontSize="small" />
                <Typography variant="caption">Like</Typography>
              </Stack>
              <Stack direction="row" spacing={0.5} alignItems="center">
                <ChatBubbleOutlineIcon fontSize="small" />
                <Typography variant="caption">Comment</Typography>
              </Stack>
              <Stack direction="row" spacing={0.5} alignItems="center">
                <GroupsIcon fontSize="small" />
                <Typography variant="caption">Connect</Typography>
              </Stack>
            </Stack>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}
