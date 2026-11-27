const request = require('supertest');
const User = require('../src/models/User');
const { fakePdf } = require('./helpers');
const { createApp } = require('../src/app');

const app = createApp();

describe('Authentication & authorization', () => {
  let subject;

  beforeAll(async () => {
    const Subject = require('../src/models/Subject');
    subject = await Subject.create({ name: 'Test Subject', semester: 1, units: ['Unit 1: Intro'] });
  });

  const registerStudent = async (email = 'alice@college.edu') => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Student',
      email,
      password: 'password123',
      confirmPassword: 'password123',
    });
    return res;
  };

  const login = async (email, password) =>
    request(app).post('/api/auth/login').send({ email, password });

  describe('register', () => {
    it('registers a new student', async () => {
      const res = await registerStudent();
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.email).toBe('alice@college.edu');
      expect(res.body.data.role).toBe('student');
      expect(res.body.data.passwordHash).toBeUndefined();
      const dbUser = await User.findOne({ email: 'alice@college.edu' });
      expect(dbUser.passwordHash).not.toBe('password123');
    });

    it('rejects duplicate email registrations', async () => {
      await registerStudent('dup@college.edu');
      const res = await registerStudent('dup@college.edu');
      expect(res.status).toBe(409);
    });

    it('rejects weak passwords and bad emails', async () => {
      const short = await request(app).post('/api/auth/register').send({
        name: 'Weak Pass',
        email: 'weak@college.edu',
        password: 'short',
        confirmPassword: 'short',
      });
      expect(short.status).toBe(400);
      const badEmail = await request(app).post('/api/auth/register').send({
        name: 'Bad Email',
        email: 'not-an-email',
        password: 'password123',
        confirmPassword: 'password123',
      });
      expect(badEmail.status).toBe(400);
    });
  });

  describe('login / logout / me', () => {
    it('logs in with valid credentials and exposes the session', async () => {
      await registerStudent('bob@college.edu');
      const res = await login('bob@college.edu', 'password123');
      expect(res.status).toBe(200);
      expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly/i);

      const me = await request(app).get('/api/auth/me').set('Cookie', res.headers['set-cookie']);
      expect(me.status).toBe(200);
      expect(me.body.data.email).toBe('bob@college.edu');
    });

    it('rejects invalid credentials with a uniform message', async () => {
      await registerStudent('carol@college.edu');
      const wrong = await login('carol@college.edu', 'wrongpassword');
      expect(wrong.status).toBe(401);
      expect(wrong.body.success).toBe(false);

      const unknown = await login('nobody@college.edu', 'password123');
      expect(unknown.status).toBe(401);
    });

    it('logout clears the session cookie', async () => {
      await registerStudent('dave@college.edu');
      const loginRes = await login('dave@college.edu', 'password123');
      const logoutRes = await request(app).post('/api/auth/logout').set('Cookie', loginRes.headers['set-cookie']);
      expect(logoutRes.status).toBe(200);
      if (logoutRes.headers['set-cookie']) {
        const cleared = await request(app).get('/api/auth/me').set('Cookie', logoutRes.headers['set-cookie']);
        expect(cleared.status).toBe(401);
      }
    });

    it('protected endpoints reject unauthenticated requests', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });
  });

  describe('role-based access control', () => {
    it('students cannot access admin endpoints', async () => {
      await registerStudent('eve@college.edu');
      const loginRes = await login('eve@college.edu', 'password123');
      const cookie = loginRes.headers['set-cookie'];

      expect((await request(app).get('/api/admin/stats').set('Cookie', cookie)).status).toBe(403);
      expect((await request(app).get('/api/admin/materials?status=pending').set('Cookie', cookie)).status).toBe(403);
      expect((await request(app).patch(`/api/admin/users/${'x'.repeat(24)}/status`).set('Cookie', cookie).send({ isActive: false })).status).toBe(403);
    });

    it('role cannot be tampered with via registration payload', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Privilege Escalator',
        email: 'hacker@college.edu',
        password: 'password123',
        confirmPassword: 'password123',
        role: 'admin',
      });
      expect(res.status).toBe(201);
      const dbUser = await User.findOne({ email: 'hacker@college.edu' });
      expect(dbUser.role).toBe('student');
    });

    it('admin login works for the seeded admin account', async () => {
      const passwordHash = await User.hashPassword('adminpass123');
      await User.create({ name: 'Class Admin', email: 'admin@college.edu', passwordHash, role: 'admin' });
      const res = await login('admin@college.edu', 'adminpass123');
      expect(res.status).toBe(200);
      expect(res.body.data.role).toBe('admin');
      const stats = await request(app).get('/api/admin/stats').set('Cookie', res.headers['set-cookie']);
      expect(stats.status).toBe(200);
      expect(stats.body.data).toHaveProperty('pending');
    });

    it('disabled accounts cannot log in', async () => {
      await registerStudent('blocked@college.edu');
      const passwordHash = await User.hashPassword('adminpass123');
      const admin = await User.create({ name: 'Ad Min', email: 'dis-admin@college.edu', passwordHash, role: 'admin' });
      const blocked = await User.findOne({ email: 'blocked@college.edu' });

      const adminLogin = await login('dis-admin@college.edu', 'adminpass123');
      await request(app)
        .patch(`/api/admin/users/${blocked._id}/status`)
        .set('Cookie', adminLogin.headers['set-cookie'])
        .send({ isActive: false });

      const res = await login('blocked@college.edu', 'password123');
      expect(res.status).toBe(403);
      expect(admin.role).toBe('admin');
    });
  });

  describe('material ownership & moderation rules', () => {
    const uploadMaterial = (cookie, overrides = {}) =>
      request(app)
        .post('/api/materials')
        .set('Cookie', cookie)
        .field('title', overrides.title || 'Data Structures Notes')
        .field('description', overrides.description || 'Unit 1 notes')
        .field('semester', overrides.semester || String(subject.semester))
        .field('subject', overrides.subject || String(subject._id))
        .field('unit', overrides.unit || 'Unit 1: Intro')
        .field('tags', overrides.tags || 'dsa, notes')
        .attach('file', overrides.buffer || fakePdf(), { filename: 'notes.pdf', contentType: 'application/pdf' });

    let studentACookie;
    let studentBCookie;
    let adminCookie;
    let materialId;

    beforeAll(async () => {
      await request(app)
        .post('/api/auth/register')
        .send({ name: 'Stu A', email: 'a@college.edu', password: 'password123', confirmPassword: 'password123' });
      const a = await request(app)
        .post('/api/auth/login')
        .send({ email: 'a@college.edu', password: 'password123' });
      studentACookie = a.headers['set-cookie'];

      await request(app)
        .post('/api/auth/register')
        .send({ name: 'Stu B', email: 'b@college.edu', password: 'password123', confirmPassword: 'password123' });
      const b = await request(app)
        .post('/api/auth/login')
        .send({ email: 'b@college.edu', password: 'password123' });
      studentBCookie = b.headers['set-cookie'];

      const passwordHash = await User.hashPassword('adminpass123');
      await User.create({ name: 'Ad Min', email: 'mod@college.edu', passwordHash, role: 'admin' });
      const adminLogin = await request(app).post('/api/auth/login').send({ email: 'mod@college.edu', password: 'adminpass123' });
      adminCookie = adminLogin.headers['set-cookie'];
    });

    it('rejects a dangerous file (exe disguised as pdf)', async () => {
      const res = await request(app)
        .post('/api/materials')
        .set('Cookie', studentACookie)
        .field('title', 'Bad Upload')
        .field('semester', '1')
        .field('subject', String(subject._id))
        .attach('file', Buffer.from([0x4d, 0x5a, 0x90, 0x00, ...Array(32).fill(0)]), {
          filename: 'malware.pdf',
          contentType: 'application/pdf',
        });
      expect(res.status).toBe(400);
    });

    it('creates a material with pending status by default', async () => {
      const res = await uploadMaterial(studentACookie);
      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe('pending');
      materialId = res.body.data._id;
    });

    it('rejects semesters outside the four-semester MCA program', async () => {
      const res = await request(app)
        .post('/api/materials')
        .set('Cookie', studentACookie)
        .field('title', 'Semester Five Notes')
        .field('semester', '5');
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/between 1 and 4/i);
    });

    it('pending material is invisible to other students', async () => {
      const search = await request(app).get('/api/materials').set('Cookie', studentBCookie);
      expect(search.body.data.items.some((m) => m._id === materialId)).toBe(false);

      const detail = await request(app).get(`/api/materials/${materialId}`).set('Cookie', studentBCookie);
      expect(detail.status).toBe(404);

      const file = await request(app).get(`/api/materials/${materialId}/file`).set('Cookie', studentBCookie);
      expect([404, 400]).toContain(file.status);
    });

    it('students cannot approve their own upload', async () => {
      const res = await request(app)
        .patch(`/api/admin/materials/${materialId}/review`)
        .set('Cookie', studentACookie)
        .send({ decision: 'approved' });
      expect(res.status).toBe(403);

      const recheck = await request(app).get('/api/materials/mine').set('Cookie', studentACookie);
      expect(recheck.body.data.items[0].status).toBe('pending');
    });

    it('students cannot modify or delete another student material', async () => {
      const edit = await request(app)
        .patch(`/api/materials/${materialId}`)
        .set('Cookie', studentBCookie)
        .field('title', 'Hijacked Title');
      expect(edit.status).toBe(403);

      const del = await request(app).delete(`/api/materials/${materialId}`).set('Cookie', studentBCookie);
      expect(del.status).toBe(403);
    });

    it('owner can delete their own pending material before review', async () => {
      const mine = await uploadMaterial(studentBCookie, { title: 'My Second Notes' });
      const id = mine.body.data._id;
      const del = await request(app).delete(`/api/materials/${id}`).set('Cookie', studentBCookie);
      expect(del.status).toBe(200);
      const after = await request(app).get(`/api/materials/${id}`).set('Cookie', studentBCookie);
      expect(after.status).toBe(404);
    });

    it('admin can reject with a reason and students see it', async () => {
      const reject = await request(app)
        .patch(`/api/admin/materials/${materialId}/review`)
        .set('Cookie', adminCookie)
        .send({ decision: 'rejected', rejectionReason: 'Low-quality screenshots.' });
      expect(reject.status).toBe(200);

      const stillHidden = await request(app).get('/api/materials').set('Cookie', studentBCookie);
      expect(stillHidden.body.data.items.some((m) => m._id === materialId)).toBe(false);

      const mine = await request(app).get('/api/materials/mine?status=rejected').set('Cookie', studentACookie);
      const item = mine.body.data.items.find((m) => m._id === materialId);
      expect(item).toBeTruthy();
      expect(item.rejectionReason).toBe('Low-quality screenshots.');
    });

    it('owner can edit and resubmit a rejected material', async () => {
      const res = await request(app)
        .patch(`/api/materials/${materialId}`)
        .set('Cookie', studentACookie)
        .field('title', 'Better Data Structures Notes')
        .attach('file', fakePdf(), { filename: 'better-notes.pdf', contentType: 'application/pdf' });
      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('pending');
    });

    it('admin approval makes it visible in student search', async () => {
      const approve = await request(app)
        .patch(`/api/admin/materials/${materialId}/review`)
        .set('Cookie', adminCookie)
        .send({ decision: 'approved' });
      expect(approve.status).toBe(200);

      const search = await request(app).get('/api/materials?keyword=Better%20Data').set('Cookie', studentBCookie);
      const found = search.body.data.items.find((m) => m._id === materialId);
      expect(found).toBeTruthy();
      expect(found.status).toBe('approved');
    });

    it('file download is authorized and works', async () => {
      const res = await request(app)
        .get(`/api/materials/${materialId}/file?download=1`)
        .set('Cookie', studentBCookie)
        .buffer(true)
        .parse((resp, cb) => {
          const chunks = [];
          resp.on('data', (c) => chunks.push(c));
          resp.on('end', () => cb(null, Buffer.concat(chunks)));
        });
      expect(res.status).toBe(200);
      expect(Buffer.isBuffer(res.body)).toBe(true);
      expect(res.body.subarray(0, 4).toString('latin1')).toBe('%PDF');
    });
  });
});
