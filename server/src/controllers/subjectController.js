const Subject = require('../models/Subject');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const mongoose = require('mongoose');

function parseSubjectBody(body = {}) {
  const name = String(body.name || '').trim();
  const code = String(body.code || '').trim().toUpperCase();
  const semester = parseInt(body.semester, 10);
  const units = Array.isArray(body.units)
    ? body.units.map((u) => String(u).trim()).filter(Boolean).slice(0, 20)
    : String(body.unitsText || '')
        .split(/[,\n;]/)
        .map((u) => u.trim())
        .filter(Boolean)
        .slice(0, 20);

  if (name.length < 2 || name.length > 100) {
    throw ApiError.badRequest('Subject name must be between 2 and 100 characters.');
  }
  if (code && code.length > 20) {
    throw ApiError.badRequest('Subject code is too long.');
  }
  if (!Number.isInteger(semester) || semester < 1 || semester > 4) {
    throw ApiError.badRequest('Semester must be a number between 1 and 4.');
  }
  return { name, code, semester, units };
}

const listSubjects = asyncHandler(async (req, res) => {
  const filter = {};
  const { semester } = req.query;
  if (semester) {
    const s = parseInt(semester, 10);
    if (!Number.isInteger(s) || s < 1 || s > 4) {
      throw ApiError.badRequest('Invalid semester filter.');
    }
    filter.semester = s;
  }
  const subjects = await Subject.find(filter).sort({ semester: 1, name: 1 });
  res.json({ success: true, data: subjects });
});

const getSubjectUnits = asyncHandler(async (req, res) => {
  const subjects = await Subject.find().sort({ semester: 1, name: 1 }).lean();
  res.json({ success: true, data: subjects });
});

const createSubject = asyncHandler(async (req, res) => {
  const data = parseSubjectBody(req.body);
  const existing = await Subject.findOne({ name: data.name, semester: data.semester });
  if (existing) {
    throw ApiError.conflict('A subject with this name already exists for this semester.');
  }
  const subject = await Subject.create(data);
  res.status(201).json({ success: true, message: 'Subject created.', data: subject });
});

const updateSubject = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.badRequest('Invalid subject id.');
  const data = parseSubjectBody({ ...req.body });
  const duplicate = await Subject.findOne({ _id: { $ne: req.params.id }, name: data.name, semester: data.semester });
  if (duplicate) {
    throw ApiError.conflict('A subject with this name already exists for this semester.');
  }
  const subject = await Subject.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
  if (!subject) throw ApiError.notFound('Subject not found.');
  res.json({ success: true, message: 'Subject updated.', data: subject });
});

const deleteSubject = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.badRequest('Invalid subject id.');
  const subject = await Subject.findByIdAndDelete(req.params.id);
  if (!subject) throw ApiError.notFound('Subject not found.');
  res.json({ success: true, message: 'Subject deleted.' });
});

module.exports = { listSubjects, createSubject, updateSubject, deleteSubject, getSubjectUnits };
