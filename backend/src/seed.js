require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Post = require('./models/Post');

// Optional demo data so a fresh deployment does not open on an empty feed.
// Run once with: npm run seed
async function seed() {
  await connectDB();

  const demoUsers = [
    { name: 'Demo User', username: 'demo', email: 'demo@example.com', password: 'demo123' },
    { name: 'Aarav Sharma', username: 'aarav', email: 'aarav@example.com', password: 'demo123' },
    { name: 'Priya Singh', username: 'priya', email: 'priya@example.com', password: 'demo123' },
  ];

  const users = [];
  for (const item of demoUsers) {
    let user = await User.findOne({ email: item.email });
    if (!user) {
      user = await User.create({
        name: item.name,
        username: item.username,
        email: item.email,
        passwordHash: await bcrypt.hash(item.password, 10),
      });
    }
    users.push(user);
  }

  const existingPosts = await Post.countDocuments();
  if (existingPosts === 0) {
    await Post.create([
      {
        author: users[1]._id,
        username: users[1].username,
        authorName: users[1].name,
        text: 'Welcome to the Mini Social feed. Share a thought, add a photo, and see likes and comments update instantly.',
        image: 'https://picsum.photos/seed/minisocial/1200/900',
        likes: [{ user: users[2]._id, username: users[2].username }],
        comments: [{ user: users[0]._id, username: users[0].username, text: 'Clean and simple. Nice work!' }],
      },
      {
        author: users[2]._id,
        username: users[2].username,
        authorName: users[2].name,
        category: 'promotion',
        text: 'Small daily progress is still progress. What did you learn today? #Promotion',
        likes: [{ user: users[1]._id, username: users[1].username }],
        comments: [],
      },
      {
        author: users[0]._id,
        username: users[0].username,
        authorName: users[0].name,
        text: 'This post has text only. The next one can be image-only, because neither field is mandatory on its own.',
        likes: [],
        comments: [],
      },
    ]);
  }

  console.log('Seed complete. Demo login: demo@example.com / demo123');
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
