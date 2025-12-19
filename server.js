const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/studentDB', {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
.then(() => console.log('✅ MongoDB Connected Successfully'))
.catch(err => console.log('❌ MongoDB Connection Error:', err));

// Student Schema
const studentSchema = new mongoose.Schema({
    rollNo: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    password: { type: String, required: true },
    subjects: {
        mathematics: { type: Number, default: 0, min: 0, max: 100 },
        physics: { type: Number, default: 0, min: 0, max: 100 },
        chemistry: { type: Number, default: 0, min: 0, max: 100 },
        english: { type: Number, default: 0, min: 0, max: 100 },
        computer: { type: Number, default: 0, min: 0, max: 100 }
    },
    total: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now }
});

// Hash password before saving
studentSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    this.password = await bcrypt.hash(this.password, 10);
    next();
});

// Calculate total and percentage before saving
studentSchema.pre('save', function(next) {
    const marks = Object.values(this.subjects);
    this.total = marks.reduce((sum, mark) => sum + mark, 0);
    this.percentage = (this.total / 500) * 100;
    next();
});

// Compare password method
studentSchema.methods.comparePassword = async function(password) {
    return await bcrypt.compare(password, this.password);
};

const Student = mongoose.model('Student', studentSchema);

// Routes
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/index.html');
});

// Get all students
app.get('/api/students', async (req, res) => {
    try {
        const students = await Student.find().select('-password');
        res.json(students);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch students' });
    }
});

// Add new student
app.post('/api/students', async (req, res) => {
    try {
        const { rollNo, name, password, subjects } = req.body;
        
        // Check if student already exists
        const existingStudent = await Student.findOne({ rollNo });
        if (existingStudent) {
            return res.status(400).json({ error: 'Roll number already exists' });
        }
        
        const student = new Student({
            rollNo,
            name,
            password,
            subjects: subjects || {
                mathematics: 0,
                physics: 0,
                chemistry: 0,
                english: 0,
                computer: 0
            }
        });
        
        await student.save();
        
        // Remove password from response
        const studentResponse = student.toObject();
        delete studentResponse.password;
        
        res.status(201).json(studentResponse);
    } catch (error) {
        res.status(500).json({ error: 'Failed to add student' });
    }
});

// Update student
app.put('/api/students/:id', async (req, res) => {
    try {
        const { name, subjects, password } = req.body;
        const updateData = {};
        
        if (name) updateData.name = name;
        if (subjects) updateData.subjects = subjects;
        if (password) updateData.password = password;
        
        const student = await Student.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true }
        ).select('-password');
        
        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }
        
        res.json(student);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update student' });
    }
});

// Delete student
app.delete('/api/students/:id', async (req, res) => {
    try {
        const student = await Student.findByIdAndDelete(req.params.id);
        
        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }
        
        res.json({ message: 'Student deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete student' });
    }
});

// Login
app.post('/api/login', async (req, res) => {
    try {
        const { rollNo, password } = req.body;
        
        const student = await Student.findOne({ rollNo });
        if (!student) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        const isMatch = await student.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        // Remove password from response
        const studentResponse = student.toObject();
        delete studentResponse.password;
        
        res.json(studentResponse);
    } catch (error) {
        res.status(500).json({ error: 'Login failed' });
    }
});

// Start server
app.listen(PORT, () => {
    console.log('=================================');
    console.log('🎓 STUDENT MANAGEMENT SYSTEM 🎓');
    console.log('=================================');
    console.log(`✅ Server running on port ${PORT}`);
    console.log(`🌐 Open: http://localhost:${PORT}`);
    console.log('📊 MongoDB: Connected');
    console.log('=================================');
});