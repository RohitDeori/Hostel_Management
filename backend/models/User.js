import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const USER_PROFESSIONS = [
    'student',
    'warden',
    'caretaker',
    'mess_committee',
    'discipline_committee',
];

export const TEZU_SCHOOLS = [
    'School of Sciences (formerly School of Science & Technology)',
    'School of Engineering',
    'School of Humanities and Social Sciences',
    'School of Management Sciences',
];

const EMAIL_REGEX = /^[a-z0-9._%+-]+@([a-z0-9-]+\.)*tezu\.ac\.in$/i;
const MOBILE_REGEX = /^\+?[1-9]\d{7,14}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,30}$/;

const userSchema = new mongoose.Schema(
    {
        username: {
            type: String,
            required: [true, 'Username is required'],
            trim: true,
            minlength: [3, 'Username must be at least 3 characters'],
            maxlength: [30, 'Username must be at most 30 characters'],
            validate: {
                validator: (value) => USERNAME_REGEX.test(value),
                message:
                    'Username can only contain letters, numbers, dots, underscores, or hyphens',
            },
        },
        name: {
            type: String,
            required: [true, 'Full name is required'],
            trim: true,
            minlength: [2, 'Name must be at least 2 characters'],
            maxlength: [100, 'Name must be at most 100 characters'],
        },
        email: {
            type: String,
            required: [true, 'Email is required'],
            lowercase: true,
            trim: true,
            maxlength: [150, 'Email is too long'],
            validate: {
                validator: (value) => EMAIL_REGEX.test(value),
                message: 'Email must be a valid tezu.ac.in address',
            },
        },
        password: {
            type: String,
            required: [true, 'Password is required'],
            minlength: [8, 'Password must be at least 8 characters'],
            maxlength: [128, 'Password must be at most 128 characters'],
            select: false,
        },
        profession: {
            type: String,
            required: [true, 'Profession is required'],
            enum: {
                values: USER_PROFESSIONS,
                message:
                    'Profession must be one of: student, warden, caretaker, mess_committee, discipline_committee',
            },
            default: 'student',
        },
        mobile: {
            type: String,
            required: [true, 'Mobile number is required'],
            trim: true,
            set: (value) => (typeof value === 'string' ? value.replace(/[\s-]/g, '') : value),
            validate: {
                validator: (value) => MOBILE_REGEX.test(value),
                message: 'Please provide a valid mobile number (8 to 15 digits)',
            },
        },
        school: {
            type: String,
            required: [true, 'School is required'],
            trim: true,
            enum: {
                values: TEZU_SCHOOLS,
                message: 'Please select a valid Tezpur University school',
            },
        },
        department: {
            type: String,
            required: [true, 'Department name is required'],
            trim: true,
            minlength: [2, 'Department name must be at least 2 characters'],
            maxlength: [120, 'Department name must be at most 120 characters'],
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        isEmailVerified: {
            type: Boolean,
            default: false,
        },
        lastLoginAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
        toJSON: {
            transform(_doc, ret) {
                delete ret.password;
                return ret;
            },
        },
        toObject: {
            transform(_doc, ret) {
                delete ret.password;
                return ret;
            },
        },
    }
);

// Indexes for fast unique lookups and filtered hostel/admin queries
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ username: 1 }, { unique: true });
userSchema.index({ mobile: 1 });
userSchema.index({ profession: 1, isActive: 1 });
userSchema.index({ school: 1, department: 1 });

userSchema.pre('save', async function hashPassword() {
    if (!this.isModified('password')) return;
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
    if (!this.password) return false;
    return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', userSchema);
export default User;