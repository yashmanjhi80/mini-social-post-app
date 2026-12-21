import { Box } from '@mui/material';

// Sticker-style icon set sliced from the PIPIT icon sheet (public/icons/*.png).
export default function PipitIcon({ name, size = 26, sx }) {
  return (
    <Box
      component="img"
      src={`/icons/${name}.png`}
      alt=""
      aria-hidden="true"
      sx={{ width: size, height: size, display: 'inline-block', objectFit: 'contain', flexShrink: 0, ...sx }}
    />
  );
}
