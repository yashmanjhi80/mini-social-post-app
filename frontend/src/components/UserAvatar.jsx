import { Avatar } from '@mui/material';

const COLORS = ['#F7CB45', '#f59e0b', '#d97706', '#facc15', '#eab308', '#b45309', '#fbbf24'];

export function colorForName(name = '') {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return COLORS[hash % COLORS.length];
}

export default function UserAvatar({ username = 'user', size = 52, ring = false }) {
  return (
    <Avatar
      sx={{
        width: size,
        height: size,
        bgcolor: colorForName(username),
        color: '#191919',
        fontWeight: 800,
        fontSize: Math.max(14, size * 0.38),
        border: ring ? '3px solid rgba(255,255,255,.9)' : 'none',
        boxShadow: ring ? '0 0 0 2px rgba(247,203,69,.65)' : 'none',
        flexShrink: 0,
      }}
    >
      {username.slice(0, 1).toUpperCase()}
    </Avatar>
  );
}

export function timeAgo(dateValue) {
  const seconds = Math.max(1, Math.floor((Date.now() - new Date(dateValue).getTime()) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  return new Date(dateValue).toLocaleDateString();
}
