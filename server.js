const express = require("express");
const session = require("express-session");
const multer = require("multer");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;

const DATA_DIR = path.join(ROOT, "data");
const DATA = path.join(DATA_DIR, "profiles.json");
const UPLOADS = path.join(ROOT, "uploads");

if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

if (!fs.existsSync(UPLOADS)) {
    fs.mkdirSync(UPLOADS, { recursive: true });
}

if (!fs.existsSync(DATA)) {
    fs.writeFileSync(DATA, "{}");
}

const storage = multer.diskStorage({
    destination: (_, __, cb) => {
        cb(null, UPLOADS);
    },

    filename: (_, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();

        cb(
            null,
            Date.now() +
            "-" +
            Math.random().toString(36).slice(2) +
            ext
        );
    }
});

const upload = multer({
    storage,

    limits: {
        fileSize: 12 * 1024 * 1024
    },

    fileFilter: (_, file, cb) => {

        const allowed = [
            "image/png",
            "image/jpeg",
            "image/webp",
            "image/gif",
            "audio/mpeg",
            "audio/mp3",
            "audio/wav",
            "audio/ogg"
        ];

        if (!allowed.includes(file.mimetype)) {
            return cb(new Error("نوع الملف غير مدعوم."));
        }

        cb(null, true);
    }
});

app.set("view engine", "ejs");
app.set("views", path.join(ROOT, "views"));

app.use(express.urlencoded({
    extended: true
}));

app.use(express.json());

app.use(express.static(
    path.join(ROOT, "public")
));

app.use(
    "/uploads",
    express.static(UPLOADS)
);

app.use(session({
  secret: 'AbuLinks_2026_X7k92LmPq8Z',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 1000 * 60 * 60 * 24 * 30, // 30 يوم
    httpOnly: true,
    secure: false
  }
}));

app.use((req, res, next) => {
  res.locals.currentUser =
    req.session.user ||
    req.session.username ||
    null;

  next();
});


/* =========================
   DATABASE
========================= */

function readProfiles() {

    try {

        return JSON.parse(
            fs.readFileSync(DATA, "utf8")
        );

    } catch {

        return {};
    }
}


function saveProfiles(data) {

    fs.writeFileSync(
        DATA,
        JSON.stringify(data, null, 2)
    );
}


/* =========================
   HELPERS
========================= */

function safeUser(value) {

    return String(value || "")
        .trim()
        .toLowerCase();
}


function validUser(value) {

    return /^[a-z0-9_-]{3,24}$/.test(value);
}


function validAccent(value) {

    return /^#[0-9a-fA-F]{6}$/.test(
        String(value || "")
    );
}


function currentUser(req) {

    if (!req.session.username) {
        return null;
    }

    const profiles = readProfiles();

    return profiles[req.session.username] || null;
}


function requireAuth(req, res, next) {

    if (!req.session.username) {
        return res.redirect("/login");
    }

    const profiles = readProfiles();

    if (!profiles[req.session.username]) {

        req.session.destroy(() => {
            res.redirect("/login");
        });

        return;
    }

    next();
}


function deleteUpload(fileUrl) {

    if (
        !fileUrl ||
        !fileUrl.startsWith("/uploads/")
    ) {
        return;
    }

    const filename = path.basename(fileUrl);

    const filePath =
        path.join(UPLOADS, filename);

    if (fs.existsSync(filePath)) {

        try {
            fs.unlinkSync(filePath);
        } catch {}
    }
}


/* =========================
   RGB
========================= */

function hexToRgb(hex) {

    hex = hex.replace("#", "");

    return [
        parseInt(hex.substring(0, 2), 16),
        parseInt(hex.substring(2, 4), 16),
        parseInt(hex.substring(4, 6), 16)
    ].join(",");
}


/* =========================
   HOME
========================= */

app.get("/", (req, res) => {

    res.render("home", {
        user: currentUser(req)
    });
});


/* =========================
   REGISTER
========================= */

app.get("/register", (req, res) => {

    res.render("auth", {
        mode: "register",
        error: null,
        user: currentUser(req)
    });
});


app.post("/register", async (req, res) => {

    const username =
        safeUser(req.body.username);

    const password =
        String(req.body.password || "");

    const displayName =
        String(
            req.body.displayName ||
            username
        ).trim();

    const profiles = readProfiles();


    if (!validUser(username)) {

        return res.render("auth", {
            mode: "register",
            error:
                "اسم الرابط يجب أن يكون بين 3 و24 حرف ويقبل الإنجليزي والأرقام و _ و - فقط.",
            user: null
        });
    }


    if (password.length < 6) {

        return res.render("auth", {
            mode: "register",
            error:
                "كلمة المرور يجب أن تكون 6 أحرف على الأقل.",
            user: null
        });
    }


    if (profiles[username]) {

        return res.render("auth", {
            mode: "register",
            error:
                "اسم الرابط مستخدم بالفعل.",
            user: null
        });
    }


    profiles[username] = {

        username,

        password:
            await bcrypt.hash(
                password,
                10
            ),

        displayName:
            displayName || username,

        bio:
            "Welcome to my profile.",

        avatar: "",

        banner: "",

        music: "",

        musicTitle: "",

        autoplay: false,

        /*
         * اللون الافتراضي فقط.
         * المستخدم يستطيع تغييره من لوحة التحكم.
         */
        accent: "#1687ff",

        blur: 18,

        showViews: true,

        background: "animated",

        links: [
            {
                title: "Discord",
                url: "https://discord.com"
            },

            {
                title: "TikTok",
                url: "https://tiktok.com"
            }
        ],

        views: 0,

        createdAt:
            new Date().toISOString()
    };


    saveProfiles(profiles);

    req.session.username = username;

    res.redirect("/dashboard");
});


/* =========================
   LOGIN
========================= */

app.get("/login", (req, res) => {

    res.render("auth", {
        mode: "login",
        error: null,
        user: currentUser(req)
    });
});


app.post("/login", async (req, res) => {

    const username =
        safeUser(req.body.username);

    const password =
        String(req.body.password || "");

    const profiles = readProfiles();

    const profile =
        profiles[username];


    if (
        !profile ||
        !(
            await bcrypt.compare(
                password,
                profile.password || ""
            )
        )
    ) {

        return res.render("auth", {
            mode: "login",
            error:
                "اسم المستخدم أو كلمة المرور غير صحيحة.",
            user: null
        });
    }


    req.session.username =
        username;

    res.redirect("/dashboard");
});


/* =========================
   LOGOUT
========================= */

app.post("/logout", (req, res) => {

    req.session.destroy(() => {

        res.redirect("/");
    });
});


/* =========================
   DASHBOARD
========================= */

app.get(
    "/dashboard",
    requireAuth,
    (req, res) => {

        res.render("dashboard", {

            user: currentUser(req),

            error: null,

            saved:
                req.query.saved === "1"
        });
    }
);


/* =========================
   UPDATE PROFILE
========================= */

app.post(
    "/dashboard/profile",
    requireAuth,

    upload.fields([
        {
            name: "avatar",
            maxCount: 1
        },

        {
            name: "banner",
            maxCount: 1
        },

        {
            name: "music",
            maxCount: 1
        }
    ]),

    async (req, res) => {

        const profiles =
            readProfiles();

        const oldUsername =
            req.session.username;

        const profile =
            profiles[oldUsername];

        if (!profile) {
            return res.redirect("/login");
        }


        const username =
            safeUser(req.body.username);


        if (!validUser(username)) {

            return res.render("dashboard", {

                user: profile,

                error:
                    "اسم الرابط غير صالح.",

                saved: false
            });
        }


        if (
            username !== oldUsername &&
            profiles[username]
        ) {

            return res.render("dashboard", {

                user: profile,

                error:
                    "اسم الرابط الجديد مستخدم بالفعل.",

                saved: false
            });
        }


        const files =
            req.files || {};


        profile.displayName =
            String(
                req.body.displayName || ""
            ).trim() || oldUsername;


        profile.bio =
            String(
                req.body.bio || ""
            ).trim();


        /*
         * ================================
         * COLOR
         * ================================
         *
         * هنا الإصلاح:
         * لا يتم إجبار اللون على الأزرق.
         */

        const submittedAccent =
            String(
                req.body.accent || ""
            ).trim();


        if (validAccent(submittedAccent)) {

            profile.accent =
                submittedAccent.toLowerCase();

        } else if (
            !validAccent(profile.accent)
        ) {

            profile.accent =
                "#1687ff";
        }


        profile.accentRgb =
            hexToRgb(profile.accent);


        profile.blur =
            Math.min(
                35,
                Math.max(
                    0,
                    Number(
                        req.body.blur || 18
                    )
                )
            );


        profile.autoplay =
            req.body.autoplay === "on";


        profile.showViews =
            req.body.showViews === "on";


        profile.background =
            [
                "animated",
                "clean",
                "banner"
            ].includes(
                req.body.background
            )
                ? req.body.background
                : "animated";


        const oldAvatar =
            profile.avatar;

        const oldBanner =
            profile.banner;

        const oldMusic =
            profile.music;


        /* AVATAR */

        if (files.avatar?.[0]) {

            profile.avatar =
                "/uploads/" +
                files.avatar[0].filename;
        }


        /* BANNER */

        if (files.banner?.[0]) {

            profile.banner =
                "/uploads/" +
                files.banner[0].filename;
        }


        /* MUSIC */

        if (files.music?.[0]) {

            profile.music =
                "/uploads/" +
                files.music[0].filename;

            profile.musicTitle =
                files.music[0].originalname;
        }


        /* REMOVE */

        if (
            req.body.removeAvatar === "on"
        ) {

            profile.avatar = "";
        }


        if (
            req.body.removeBanner === "on"
        ) {

            profile.banner = "";
        }


        if (
            req.body.removeMusic === "on"
        ) {

            profile.music = "";

            profile.musicTitle = "";
        }


        /* LINKS */

        const titles =
            Array.isArray(
                req.body.linkTitle
            )
                ? req.body.linkTitle
                : [req.body.linkTitle];


        const urls =
            Array.isArray(
                req.body.linkUrl
            )
                ? req.body.linkUrl
                : [req.body.linkUrl];


        profile.links =
            titles
                .map((title, index) => {

                    return {

                        title:
                            String(
                                title || ""
                            ).trim(),

                        url:
                            String(
                                urls[index] || ""
                            ).trim()
                    };
                })

                .filter(link => {

                    return (
                        link.title &&
                        /^https?:\/\//i.test(
                            link.url
                        )
                    );
                });


        /* USERNAME */

        if (
            username !== oldUsername
        ) {

            delete profiles[
                oldUsername
            ];

            profile.username =
                username;

            profiles[username] =
                profile;

            req.session.username =
                username;

        } else {

            profiles[oldUsername] =
                profile;
        }


        saveProfiles(profiles);


        /* DELETE OLD FILES */

        if (
            files.avatar?.[0] &&
            oldAvatar
        ) {
            deleteUpload(oldAvatar);
        }


        if (
            files.banner?.[0] &&
            oldBanner
        ) {
            deleteUpload(oldBanner);
        }


        if (
            files.music?.[0] &&
            oldMusic
        ) {
            deleteUpload(oldMusic);
        }


        res.redirect(
            "/dashboard?saved=1"
        );
    }
);


/* =========================
   PROFILE VIEW
========================= */

function renderProfile(
    req,
    res,
    username
) {

    const profiles =
        readProfiles();

    const profile =
        profiles[
            safeUser(username)
        ];


    if (!profile) {

        return res
            .status(404)
            .render("404");
    }


    /*
     * إذا كان الملف قديم وما عنده accent
     * نعطيه اللون الافتراضي.
     */

    if (
        !validAccent(profile.accent)
    ) {

        profile.accent =
            "#1687ff";

        profile.accentRgb =
            hexToRgb(
                profile.accent
            );

        saveProfiles(profiles);
    }


    /*
     * VIEW SYSTEM
     *
     * نفس الزائر:
     * مرة واحدة كل ساعة.
     *
     * F5 خلال الساعة:
     * لا يزيد.
     */

    const now =
        Date.now();

    const hour =
        60 * 60 * 1000;


    req.session.profileViews =
        req.session.profileViews ||
        {};


    const key =
        profile.username;


    const lastVisit =
        Number(
            req.session.profileViews[
                key
            ] || 0
        );


    let counted = false;


    if (
        !lastVisit ||
        now - lastVisit >= hour
    ) {

        profile.views =
            (profile.views || 0) + 1;


        req.session.profileViews[
            key
        ] = now;


        saveProfiles(profiles);

        counted = true;
    }


    const isOwner =
        req.session.username ===
        profile.username;


    res.render("profile", {

        profile,

        isOwner,

        counted
    });
}


/* /u/username */

app.get(
    "/u/:username",
    (req, res) => {

        renderProfile(
            req,
            res,
            req.params.username
        );
    }
);


/* /username */

app.get(
    "/:username",
    (req, res, next) => {

        const reserved =
            new Set([
                "login",
                "register",
                "dashboard",
                "uploads",
                "style.css",
                "favicon.ico"
            ]);


        const username =
            safeUser(
                req.params.username
            );


        if (
            reserved.has(username)
        ) {
            return next();
        }


        const profiles =
            readProfiles();


        if (!profiles[username]) {
            return next();
        }


        renderProfile(
            req,
            res,
            username
        );
    }
);


/* =========================
   SERVER
========================= */

app.listen(
    PORT,
    () => {

        console.log(
            `Abu Links running on port ${PORT}`
        );
    }
);