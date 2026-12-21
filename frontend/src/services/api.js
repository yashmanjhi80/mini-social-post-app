const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');

async function request(path, options = {}) {
  const token = localStorage.getItem('mini_social_token');
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch (error) {
    throw new Error('Cannot reach the server. Check that the backend is running and VITE_API_URL is correct.');
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong. Please try again.');
  }
  return data;
}

export const api = {
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/auth/me'),
  toggleFollow: (username) => request(`/auth/follow/${encodeURIComponent(username)}`, { method: 'POST' }),
  getProfileStats: (username) => request(`/auth/stats/${encodeURIComponent(username)}`),
  getPosts: ({ page = 1, limit = 10, q = '', sort = 'latest', category = 'all', author = '', likedBy = '', commentedBy = '' } = {}) => {
    const params = new URLSearchParams({ page, limit, sort, category });
    if (q.trim()) params.set('q', q.trim());
    if (author) params.set('author', author);
    if (likedBy) params.set('likedBy', likedBy);
    if (commentedBy) params.set('commentedBy', commentedBy);
    return request(`/posts?${params.toString()}`);
  },
  createPost: (formData) => request('/posts', { method: 'POST', body: formData }),
  toggleLike: (postId) => request(`/posts/${postId}/like`, { method: 'POST' }),
  addComment: (postId, text) =>
    request(`/posts/${postId}/comments`, { method: 'POST', body: JSON.stringify({ text }) }),
  deletePost: (postId) => request(`/posts/${postId}`, { method: 'DELETE' }),
};
