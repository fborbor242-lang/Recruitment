const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const verificationDir = path.join(__dirname, '../../uploads/private/company-verification');
if (!fs.existsSync(verificationDir)) fs.mkdirSync(verificationDir, { recursive: true });
const applicationDir = path.join(__dirname, '../../uploads/private/applications');
if (!fs.existsSync(applicationDir)) fs.mkdirSync(applicationDir, { recursive: true });

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../../uploads/private/cvs');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${Date.now()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();
  const allowedTypes = {
    '.pdf': ['application/pdf'],
    '.doc': ['application/msword', 'application/octet-stream'],
    '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/octet-stream'],
  };
  if (allowedTypes[extension]?.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF, DOC, or DOCX files are allowed for CVs.'), false);
  }
};

const uploadCV = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: Math.min(parseInt(process.env.MAX_FILE_SIZE, 10) || 5 * 1024 * 1024, 5 * 1024 * 1024),
  },
}).single('cv');

// Wrapper for consistent error handling
const handleCVUpload = (req, res, next) => {
  uploadCV(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ success: false, message: 'File is too large. Maximum size is 5MB.' });
      }
      return res.status(400).json({ success: false, message: err.message });
    }
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next();
  });
};

const applicationUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, applicationDir),
    filename: (req, file, cb) => cb(null, `${uuidv4()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  fileFilter: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const allowed = file.fieldname === 'applicationLetter'
      ? {
        '.pdf': ['application/pdf'],
        '.doc': ['application/msword', 'application/octet-stream'],
        '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/octet-stream'],
      }
      : file.fieldname === 'passportPhoto'
        ? { '.jpg': ['image/jpeg'], '.jpeg': ['image/jpeg'], '.png': ['image/png'] }
        : {};
    if (allowed[extension]?.includes(file.mimetype)) return cb(null, true);
    return cb(new Error(file.fieldname === 'applicationLetter'
      ? 'Application letters must be PDF, DOC, or DOCX files.'
      : 'Passport photographs must be JPG, JPEG, or PNG images.'), false);
  },
  limits: { fileSize: 5 * 1024 * 1024, files: 2 },
}).fields([
  { name: 'applicationLetter', maxCount: 1 },
  { name: 'passportPhoto', maxCount: 1 },
]);

const handleApplicationUpload = (req, res, next) => {
  applicationUpload(req, res, (error) => {
    if (error) {
      for (const files of Object.values(req.files || {})) {
        for (const file of files) {
          if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
        }
      }
      const message = error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE'
        ? 'Application documents must be 5MB or smaller.'
        : error.message;
      return res.status(400).json({ success: false, message });
    }
    return next();
  });
};

const verificationStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, verificationDir),
  filename: (req, file, cb) => cb(null, `${uuidv4()}${path.extname(file.originalname).toLowerCase()}`),
});

const verificationUpload = multer({
  storage: verificationStorage,
  fileFilter: (req, file, cb) => {
    const allowed = {
      '.pdf': ['application/pdf'],
      '.png': ['image/png'],
      '.jpg': ['image/jpeg'],
      '.jpeg': ['image/jpeg'],
    };
    const extension = path.extname(file.originalname).toLowerCase();
    if (allowed[extension]?.includes(file.mimetype)) return cb(null, true);
    return cb(new Error('Verification files must be PDF, PNG, or JPEG.'), false);
  },
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
}).single('document');

const logoDir = path.join(__dirname, '../../uploads/private/company-logos');
if (!fs.existsSync(logoDir)) fs.mkdirSync(logoDir, { recursive: true });
const logoUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, logoDir),
    filename: (req, file, cb) => cb(null, `${uuidv4()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  fileFilter: (req, file, cb) => {
    const allowed = {
      '.png': ['image/png'],
      '.jpg': ['image/jpeg'],
      '.jpeg': ['image/jpeg'],
      '.webp': ['image/webp'],
    };
    const extension = path.extname(file.originalname).toLowerCase();
    if (allowed[extension]?.includes(file.mimetype)) return cb(null, true);
    return cb(new Error('Institution logos must be PNG, JPEG, or WebP images.'), false);
  },
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
}).single('logo');

const handleVerificationUpload = (req, res, next) => {
  verificationUpload(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      const message = error.code === 'LIMIT_FILE_SIZE'
        ? 'Verification files must be 5MB or smaller.'
        : error.message;
      return res.status(400).json({ success: false, message });
    }
    if (error) return res.status(400).json({ success: false, message: error.message });
    return next();
  });
};

const handleLogoUpload = (req, res, next) => {
  logoUpload(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      const message = error.code === 'LIMIT_FILE_SIZE' ? 'Logo files must be 2MB or smaller.' : error.message;
      return res.status(400).json({ success: false, message });
    }
    if (error) return res.status(400).json({ success: false, message: error.message });
    return next();
  });
};

module.exports = { handleCVUpload, handleApplicationUpload, handleVerificationUpload, handleLogoUpload };
