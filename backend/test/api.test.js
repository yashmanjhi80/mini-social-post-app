const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');

process.env.JWT_SECRET = 'test-secret-that-is-long-enough';
process.env.CLIENT_URL = 'http://localhost:5173';

const app = require('../src/app');
const User = require('../src/models/User');
const Post = require('../src/models/Post');

let mongo;

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

test.after(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

test('auth, post, pagination, like, comment and follow flow', async () => {
  const first = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Yash Manjhi', username: 'yash', email: 'yash@example.com', password: 'secret123' })
    .expect(201);
  assert.ok(first.body.token);
  assert.equal(first.body.user.username, 'yash');

  const second = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Priya Singh', username: 'priya', email: 'priya@example.com', password: 'secret123' })
    .expect(201);

  await request(app)
    .post('/api/auth/login')
    .send({ email: 'yash@example.com', password: 'wrong-password' })
    .expect(401);

  // Text-only post.
  const textPost = await request(app)
    .post('/api/posts')
    .set('Authorization', `Bearer ${first.body.token}`)
    .field('text', 'Hello from the public feed')
    .expect(201);
  assert.equal(textPost.body.post.username, 'yash');

  // Image-only post (neither text nor image is individually mandatory).
  const imagePost = await request(app)
    .post('/api/posts')
    .set('Authorization', `Bearer ${second.body.token}`)
    .field('imageUrl', 'https://example.com/photo.jpg')
    .expect(201);
  assert.equal(imagePost.body.post.text, '');

  // Empty post is rejected.
  await request(app)
    .post('/api/posts')
    .set('Authorization', `Bearer ${first.body.token}`)
    .field('text', '   ')
    .expect(400);

  // Pagination returns one post per page and reports hasMore correctly.
  const pageOne = await request(app).get('/api/posts?page=1&limit=1').expect(200);
  assert.equal(pageOne.body.posts.length, 1);
  assert.equal(pageOne.body.pagination.total, 2);
  assert.equal(pageOne.body.pagination.hasMore, true);

  const liked = await request(app)
    .post(`/api/posts/${textPost.body.post.id}/like`)
    .set('Authorization', `Bearer ${second.body.token}`)
    .expect(200);
  assert.equal(liked.body.post.likeCount, 1);
  assert.equal(liked.body.post.likes[0].username, 'priya');
  assert.equal(liked.body.post.likedByMe, true);

  const commented = await request(app)
    .post(`/api/posts/${textPost.body.post.id}/comments`)
    .set('Authorization', `Bearer ${second.body.token}`)
    .send({ text: 'Nice first post!' })
    .expect(201);
  assert.equal(commented.body.post.commentCount, 1);
  assert.equal(commented.body.post.comments[0].username, 'priya');

  // Category filter + Most Liked sorting use the same paginated endpoint.
  const promotions = await request(app).get('/api/posts?category=promotion').expect(200);
  assert.equal(promotions.body.pagination.total, 0);
  const mostLiked = await request(app).get('/api/posts?sort=liked&limit=1').expect(200);
  assert.equal(mostLiked.body.posts[0].id, textPost.body.post.id);

  const stats = await request(app)
    .get('/api/auth/stats/yash')
    .set('Authorization', `Bearer ${first.body.token}`)
    .expect(200);
  assert.equal(stats.body.profile.posts, 1);
  assert.equal(stats.body.profile.likesReceived, 1);
  assert.equal(stats.body.profile.commentsReceived, 1);

  const followed = await request(app)
    .post('/api/auth/follow/yash')
    .set('Authorization', `Bearer ${second.body.token}`)
    .expect(200);
  assert.deepEqual(followed.body.user.following, ['yash']);

  // The assignment allows exactly two collections.
  const collections = (await mongoose.connection.db.listCollections().toArray())
    .map((item) => item.name)
    .sort();
  assert.deepEqual(collections, ['posts', 'users']);
  assert.equal(await User.countDocuments(), 2);
  assert.equal(await Post.countDocuments(), 2);
});
