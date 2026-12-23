CREATE TABLE IF NOT EXISTS members (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  name VARCHAR(20) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS login_sessions (
  token_id CHAR(36) PRIMARY KEY,
  member_id BIGINT NOT NULL,
  expires_at BIGINT NOT NULL,
  FOREIGN KEY(member_id) REFERENCES members(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS schools (
  member_id BIGINT NOT NULL,
  position_no INT NOT NULL,
  school VARCHAR(255) NOT NULL,
  major VARCHAR(255),
  gpa DECIMAL(3,2),
  major_gpa DECIMAL(3,2),
  credits DECIMAL(6,1),
  major_credits DECIMAL(6,1),
  transfer_flag ENUM('Y','N'),
  gpa_scale DECIMAL(2,1),
  major_scale DECIMAL(2,1),
  PRIMARY KEY(member_id,position_no),
  FOREIGN KEY(member_id) REFERENCES members(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS awards (
  member_id BIGINT NOT NULL,
  position_no INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  grade VARCHAR(255) NOT NULL,
  organization VARCHAR(255) NOT NULL,
  received_on DATE NOT NULL,
  PRIMARY KEY(member_id,position_no),
  FOREIGN KEY(member_id) REFERENCES members(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS certificates (
  member_id BIGINT NOT NULL,
  position_no INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  grade VARCHAR(255) NOT NULL,
  organization VARCHAR(255) NOT NULL,
  passed_on DATE NOT NULL,
  PRIMARY KEY(member_id,position_no),
  FOREIGN KEY(member_id) REFERENCES members(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS languages (
  member_id BIGINT NOT NULL,
  position_no INT NOT NULL,
  language_name VARCHAR(255) NOT NULL,
  exam VARCHAR(255) NOT NULL,
  tested_on DATE NOT NULL,
  score VARCHAR(255) NOT NULL,
  PRIMARY KEY(member_id,position_no),
  FOREIGN KEY(member_id) REFERENCES members(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS training (
  member_id BIGINT NOT NULL,
  position_no INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  organization VARCHAR(255) NOT NULL,
  start_on DATE NOT NULL,
  end_on DATE NOT NULL,
  details MEDIUMTEXT NOT NULL,
  PRIMARY KEY(member_id,position_no),
  FOREIGN KEY(member_id) REFERENCES members(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS experience (
  member_id BIGINT NOT NULL,
  position_no INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  job_role VARCHAR(255) NOT NULL,
  start_on DATE NOT NULL,
  end_on DATE NOT NULL,
  details MEDIUMTEXT NOT NULL,
  PRIMARY KEY(member_id,position_no),
  FOREIGN KEY(member_id) REFERENCES members(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS employment (
  member_id BIGINT NOT NULL,
  position_no INT NOT NULL,
  employer VARCHAR(255) NOT NULL,
  employment_type ENUM('정규직','계약직','인턴','아르바이트') NOT NULL,
  start_on DATE NOT NULL,
  end_on DATE NULL COMMENT 'NULL이면 근무 중',
  job_level VARCHAR(255) NOT NULL,
  department VARCHAR(255) NOT NULL,
  job_role VARCHAR(255) NOT NULL,
  details MEDIUMTEXT NOT NULL,
  PRIMARY KEY(member_id,position_no),
  FOREIGN KEY(member_id) REFERENCES members(id) ON DELETE CASCADE,
  CHECK (end_on IS NULL OR end_on >= start_on)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS postings (
  member_id BIGINT PRIMARY KEY,
  company TEXT NOT NULL,
  job_title TEXT NOT NULL,
  job_description MEDIUMTEXT NOT NULL,
  url TEXT NOT NULL,
  FOREIGN KEY(member_id) REFERENCES members(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS questions (
  member_id BIGINT NOT NULL,
  position_no INT NOT NULL,
  prompt TEXT NOT NULL,
  char_limit INT NOT NULL,
  answer MEDIUMTEXT NOT NULL,
  is_generated BOOLEAN NOT NULL,
  PRIMARY KEY(member_id, position_no),
  FOREIGN KEY(member_id) REFERENCES postings(member_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS revisions (
  member_id BIGINT NOT NULL,
  question_no INT NOT NULL,
  turn_no INT NOT NULL,
  feedback TEXT NOT NULL,
  answer MEDIUMTEXT NOT NULL,
  PRIMARY KEY(member_id, question_no, turn_no),
  FOREIGN KEY(member_id,question_no) REFERENCES questions(member_id,position_no) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
