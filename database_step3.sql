-- =============================================
-- School MS — Step 3 Migration
-- Run AFTER database.sql + database_step2.sql
-- =============================================
USE school_ms;

-- PIN lock per admin
ALTER TABLE admins
  ADD COLUMN IF NOT EXISTS pin_hash VARCHAR(255) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS pin_set TINYINT(1) DEFAULT 0;

-- Exams Table
CREATE TABLE IF NOT EXISTS exams (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    type ENUM('Midterm','Final','Monthly Test','Quiz','Annual') NOT NULL,
    class VARCHAR(50) NOT NULL,
    total_marks INT NOT NULL DEFAULT 100,
    exam_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Results Table
CREATE TABLE IF NOT EXISTS results (
    id INT AUTO_INCREMENT PRIMARY KEY,
    exam_id INT NOT NULL,
    student_id INT NOT NULL,
    subject VARCHAR(100) NOT NULL,
    marks_obtained INT NOT NULL DEFAULT 0,
    total_marks INT NOT NULL DEFAULT 100,
    grade VARCHAR(5) DEFAULT NULL,
    percentage DECIMAL(5,2) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    UNIQUE KEY unique_result (exam_id, student_id, subject)
);

-- Timetable Table
CREATE TABLE IF NOT EXISTS timetable (
    id INT AUTO_INCREMENT PRIMARY KEY,
    class VARCHAR(50) NOT NULL,
    day ENUM('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday') NOT NULL,
    period INT NOT NULL COMMENT '1-8 period slots',
    subject VARCHAR(100) NOT NULL,
    teacher_id INT DEFAULT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE SET NULL,
    UNIQUE KEY unique_slot (class, day, period)
);

SELECT 'Step 3 migration complete ✅' AS status;
