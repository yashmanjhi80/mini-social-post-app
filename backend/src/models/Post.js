const mongoose = require('mongoose');

const likeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    username: { type: String, required: true, trim: true, lowercase: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const commentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    username: { type: String, required: true, trim: true, lowercase: true },
    text: {
      type: String,
      required: [true, 'Comment text is required'],
      trim: true,
      maxlength: [500, 'Comment cannot exceed 500 characters'],
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const postSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Username is copied onto the post so the public feed stays fast and simple.
    username: { type: String, required: true, trim: true, lowercase: true },
    authorName: { type: String, default: '', trim: true, maxlength: 50 },
    category: { type: String, enum: ['general', 'promotion'], default: 'general', index: true },
    text: { type: String, default: '', trim: true, maxlength: [1000, 'Post text cannot exceed 1000 characters'] },
    // Either a public image URL or a data URI created from an uploaded image.
    // Storing it in MongoDB keeps this assignment to exactly two collections
    // and avoids losing uploads on Render's temporary filesystem.
    image: { type: String, default: '' },
    likes: { type: [likeSchema], default: [] },
    comments: { type: [commentSchema], default: [] },
  },
  { timestamps: true }
);

// The feed is always newest-first, so this index keeps pagination fast as posts grow.
postSchema.index({ createdAt: -1 });

postSchema.pre('validate', function validateContent(next) {
  if (!this.text?.trim() && !this.image?.trim()) {
    return next(new Error('A post must contain text, an image, or both'));
  }
  return next();
});

postSchema.methods.toFeedJSON = function toFeedJSON(currentUserId) {
  const likes = this.likes.map((like) => ({
    userId: like.user.toString(),
    username: like.username,
    createdAt: like.createdAt,
  }));
  const comments = this.comments.map((comment) => ({
    id: comment._id.toString(),
    userId: comment.user.toString(),
    username: comment.username,
    text: comment.text,
    createdAt: comment.createdAt,
  }));

  return {
    id: this._id.toString(),
    authorId: this.author.toString(),
    username: this.username,
    authorName: this.authorName || this.username,
    category: this.category || 'general',
    text: this.text,
    image: this.image,
    likes,
    likeCount: likes.length,
    likedByMe: currentUserId ? likes.some((like) => like.userId === currentUserId.toString()) : false,
    comments,
    commentCount: comments.length,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

// Collection 2 of 2: posts (likes and comments live inside each post)
module.exports = mongoose.models.Post || mongoose.model('Post', postSchema, 'posts');
