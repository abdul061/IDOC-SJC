const multer = require("multer");
const path = require("path");
const fs = require("fs");

const uploadDir = path.resolve(
    __dirname,
    "../../uploads/teaching"
);

console.log("MULTER UPLOAD DIR:", uploadDir);

fs.mkdirSync(uploadDir, {
    recursive: true,
});

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        console.log("MULTER DESTINATION");
        console.log(uploadDir);

        cb(null, uploadDir);
    },

    filename: (req, file, cb) => {
        console.log("MULTER RECEIVED FILE:");
        console.log({
            originalname: file.originalname,
            mimetype: file.mimetype,
            size: file.size,
        });

        const ext = path.extname(
            file.originalname
        );

        const filename =
            `${Date.now()}-${Math.round(
                Math.random() * 1e9
            )}${ext}`;

        console.log(
            "MULTER GENERATED FILENAME:",
            filename
        );

        cb(null, filename);
    },
});

const uploadTeachingPDF = multer({
    storage,

    fileFilter: (req, file, cb) => {
        console.log(
            "MULTER FILE FILTER:",
            file.mimetype
        );

        if (
            file.mimetype !==
            "application/pdf"
        ) {
            return cb(
                new Error(
                    "Only PDF files are allowed"
                )
            );
        }

        cb(null, true);
    },

    limits: {
        fileSize:
            20 * 1024 * 1024,
    },
});

module.exports = {
    uploadTeachingPDF,
};