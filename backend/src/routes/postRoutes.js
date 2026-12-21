const express = require('express');
const multer = require('multer');
const mongoose = require('mongoose');
const Post = require('../models/Post');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router();
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only image files are allowed'));
    }
    return cb(null, true);
  },
});

function isValidImageUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch (error) {
    return false;
  }
}

async function findPost(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(404).json({ message: 'Post not found' });
    return null;
  }
  const post = await Post.findById(req.params.id);
  if (!post) res.status(404).json({ message: 'Post not found' });
  return post;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Public feed: every post from every user, newest first.
// Pagination keeps the first load fast: GET /api/posts?page=1&limit=10&q=hello
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(20, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const query = String(req.query.q || '').trim();
    const sort = String(req.query.sort || 'latest');
    const category = String(req.query.category || 'all');
    const author = String(req.query.author || '').trim().toLowerCase();
    const likedBy = String(req.query.likedBy || '').trim().toLowerCase();
    const commentedBy = String(req.query.commentedBy || '').trim().toLowerCase();

    const filter = {};
    if (query) {
      filter.$or = [
        { text: { $regex: escapeRegex(query), $options: 'i' } },
        { username: { $regex: escapeRegex(query), $options: 'i' } },
        { authorName: { $regex: escapeRegex(query), $options: 'i' } },
      ];
    }
    if (category === 'promotion' || category === 'general') filter.category = category;
    if (author) filter.username = author;
    if (likedBy) filter['likes.username'] = likedBy;
    if (commentedBy) filter['comments.username'] = commentedBy;
    if (sort === 'foryou' && req.user) {
      const names = [...(req.user.following || []).map((item) => item.username), req.user.username];
      filter.username = { $in: names };
    }

    const sortStage =
      sort === 'liked'
        ? { likeCount: -1, createdAt: -1 }
        : sort === 'commented'
          ? { commentCount: -1, createdAt: -1 }
          : { createdAt: -1 };

    // Aggregation lets MongoDB sort by embedded like/comment counts before
    // skip/limit, so pagination stays efficient instead of sorting in Node.
    const [postDocs, total] = await Promise.all([
      Post.aggregate([
        { $match: filter },
        {
          $addFields: {
            likeCount: { $size: '$likes' },
            commentCount: { $size: '$comments' },
          },
        },
        { $sort: sortStage },
        { $skip: (page - 1) * limit },
        { $limit: limit },
      ]),
      Post.countDocuments(filter),
    ]);
    const posts = postDocs.map((doc) => new Post(doc));

    return res.json({
      posts: posts.map((post) => post.toFeedJSON(req.user?._id)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        hasMore: page * limit < total,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// Create a post with text, an uploaded image, an image URL, or any combination.
router.post('/', requireAuth, upload.single('image'), async (req, res, next) => {
  try {
    const text = String(req.body.text || '').trim();
    const imageUrl = String(req.body.imageUrl || '').trim();
    let image = '';

    if (req.file) {
      image = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
    } else if (imageUrl) {
      if (!isValidImageUrl(imageUrl)) {
        return res.status(400).json({ message: 'Image URL must start with http:// or https://' });
      }
      image = imageUrl;
    }

    if (!text && !image) {
      return res.status(400).json({ message: 'Add text, an image, or both' });
    }

    const category = req.body.category === 'promotion' ? 'promotion' : 'general';
    const post = await Post.create({
      author: req.user._id,
      username: req.user.username,
      authorName: req.user.name,
      category,
      text,
      image,
    });
    return res.status(201).json({ post: post.toFeedJSON(req.user._id) });
  } catch (error) {
    return next(error);
  }
});

// Toggle like. The liker's user id + username are saved inside the post.
router.post('/:id/like', requireAuth, async (req, res, next) => {
  try {
    const post = await findPost(req, res);
    if (!post) return undefined;

    const existingIndex = post.likes.findIndex(
      (like) => like.user.toString() === req.user._id.toString()
    );
    if (existingIndex >= 0) {
      post.likes.splice(existingIndex, 1);
    } else {
      post.likes.push({ user: req.user._id, username: req.user.username });
    }

    await post.save();
    return res.json({ post: post.toFeedJSON(req.user._id) });
  } catch (error) {
    return next(error);
  }
});

// Add a comment. The commenter's user id + username are saved inside the post.
router.post('/:id/comments', requireAuth, async (req, res, next) => {
  try {
    const text = String(req.body.text || '').trim();
    if (!text) return res.status(400).json({ message: 'Comment cannot be empty' });

    const post = await findPost(req, res);
    if (!post) return undefined;

    post.comments.push({ user: req.user._id, username: req.user.username, text });
    await post.save();
    return res.status(201).json({ post: post.toFeedJSON(req.user._id) });
  } catch (error) {
    return next(error);
  }
});

// Bonus: authors can delete their own post.
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const post = await findPost(req, res);
    if (!post) return undefined;
    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can delete only your own posts' });
    }
    await post.deleteOne();
    return res.json({ message: 'Post deleted' });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
