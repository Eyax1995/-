-- ترتيب المشاريع يدوياً وأرشفة المنتهية منها (المساحات فيها sort وarchived منذ البداية)
ALTER TABLE projects ADD COLUMN sort INTEGER NOT NULL DEFAULT 0;
ALTER TABLE projects ADD COLUMN archived INTEGER NOT NULL DEFAULT 0;
