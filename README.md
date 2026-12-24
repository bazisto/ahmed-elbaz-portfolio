# Ahmed El Baz, portfolio

**https://bazisto.github.io/ahmed-elbaz-portfolio/**

The work of Ahmed El Baz, graphic designer and art director, in four sections: Brand Design, Social Media, Video & 3D and Print Design. Arabic and English, with a page and a presentation for every project.

## تعديل الموقع

1. افتح [صفحة الأدمن](https://bazisto.github.io/ahmed-elbaz-portfolio/admin/)، أو دوس «دخول الأدمن» في القائمة أو آخر الصفحة.
2. أول مرة على كل جهاز: دوس «افتح صفحة المفتاح»، وفي جيت هاب اختار **Only select repositories** وبعدها `ahmed-elbaz-portfolio`، ودوس **Generate token**. انسخ المفتاح والصقه في صفحة الأدمن واختار باسورد.
3. بعد كده بتدخل بالباسورد بس. دوس على أي كلمة أو صورة في الصفحة وعدّلها، وبعدها دوس «انشر».

التعديل بيظهر على الموقع بعد دقيقة أو اتنين. لو حاجة مش عاجباك، «النسخ السابقة» بترجّعك لأي نسخة قديمة. المفتاح سر زي الباسورد: متبعتوش لحد ومتكتبوش في أي ملف هنا.

## What is where

| Path | What it is |
|---|---|
| `content/site.json` | All words, projects and their order. The admin writes it. |
| `media/` | Pictures and films. |
| `web/` | The source of the site and of the admin, with tests. [Guide](web/README.md) |
| `index.html`, `en/`, `ar/`, `admin/`, `app/`, `404.html`, `sitemap.xml` | Written from the two above. Do not edit them by hand. |
| `assets/`, `style.css`, `script.js`, `جديد.html` | The first version of the site, kept and no longer linked. |

After a change in `web/src/` run `node web/build.mjs --live`, then `node --test "web/tests/*.test.mjs"`, and commit both. Pull first: the admin publishes to this branch.

Work shown here belongs to Ahmed El Baz and his clients. Fonts are under the SIL Open Font License, see [OFL.txt](web/src/fonts/OFL.txt).
