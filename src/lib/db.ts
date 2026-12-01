import { DatabaseSync } from "node:sqlite";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "lab.db");

let dbInstance: DatabaseSync | null = null;

export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(`tvlab_salt_${password}`).digest("hex");
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  initSchema(db);
  seedIfEmpty(db);

  dbInstance = db;
  return db;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('partner', 'lab')),
      organization_name TEXT NOT NULL,
      phone TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS test_catalog (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      test_code TEXT UNIQUE NOT NULL,
      test_name TEXT NOT NULL,
      category TEXT NOT NULL,
      tube_type TEXT NOT NULL DEFAULT 'Ống Serum (Đỏ)',
      base_price INTEGER NOT NULL DEFAULT 0,
      turnaround_hours INTEGER NOT NULL DEFAULT 24
    );

    CREATE TABLE IF NOT EXISTS partner_prices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      partner_id INTEGER NOT NULL,
      test_id INTEGER NOT NULL,
      custom_price INTEGER NOT NULL,
      UNIQUE(partner_id, test_id),
      FOREIGN KEY (partner_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (test_id) REFERENCES test_catalog(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS cases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      case_code TEXT UNIQUE NOT NULL,
      partner_id INTEGER NOT NULL,
      patient_name TEXT NOT NULL,
      patient_dob TEXT DEFAULT '',
      patient_gender TEXT DEFAULT 'Nam',
      sample_type TEXT DEFAULT 'Máu toàn phần',
      sample_condition TEXT DEFAULT NULL,
      rejection_reason TEXT DEFAULT NULL,
      sample_received_at TEXT DEFAULT NULL,
      status TEXT NOT NULL DEFAULT 'SUBMITTED',
      total_price INTEGER NOT NULL DEFAULT 0,
      notes TEXT DEFAULT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (partner_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS case_tests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      case_id INTEGER NOT NULL,
      test_code TEXT NOT NULL,
      test_name TEXT NOT NULL,
      tube_type TEXT NOT NULL DEFAULT 'Ống Serum (Đỏ)',
      unit_price INTEGER NOT NULL DEFAULT 0,
      is_completed INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT DEFAULT NULL,
      FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS case_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      case_id INTEGER NOT NULL,
      event_type TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT DEFAULT NULL,
      actor_name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS result_files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      case_id INTEGER NOT NULL,
      file_name TEXT NOT NULL,
      stored_path TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      uploaded_by TEXT NOT NULL,
      uploaded_at TEXT NOT NULL,
      FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      case_id INTEGER DEFAULT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
    );
  `);
}

function seedIfEmpty(db: DatabaseSync) {
  const userCount = (db.prepare("SELECT COUNT(*) as c FROM users").get() as { c: number }).c;
  if (userCount > 0) return;

  const insertUser = db.prepare(
    `INSERT INTO users (email, password_hash, name, role, organization_name, phone)
     VALUES (?, ?, ?, ?, ?, ?)`
  );

  const labId = insertUser.run(
    "lab@tvlab.vn",
    hashPassword("123456"),
    "BS. Nguyễn Minh Quân",
    "lab",
    "Trung tâm Xét nghiệm Y khoa TV Lab",
    "1900 6868"
  ).lastInsertRowid as number;

  const partner1Id = insertUser.run(
    "pk.antam@partner.vn",
    hashPassword("123456"),
    "BS. Trần Thu Hà",
    "partner",
    "Phòng khám Đa khoa An Tâm",
    "0901 234 567"
  ).lastInsertRowid as number;

  const partner2Id = insertUser.run(
    "bv.khuvuc@partner.vn",
    hashPassword("123456"),
    "KTV. Lê Văn Hùng",
    "partner",
    "Bệnh viện Đa khoa Khu Vực Tây Nam",
    "0912 345 678"
  ).lastInsertRowid as number;

  const insertTest = db.prepare(
    `INSERT INTO test_catalog (test_code, test_name, category, tube_type, base_price, turnaround_hours)
     VALUES (?, ?, ?, ?, ?, ?)`
  );

  const catalogSeed = [
    ["CBC", "Tổng phân tích tế bào máu (Công thức máu)", "Huyết học", "Ống EDTA (Tím)", 90000, 2],
    ["HBA1C", "Định lượng HbA1c", "Huyết học", "Ống EDTA (Tím)", 160000, 4],
    ["GLU", "Định lượng Glucose máu", "Sinh hóa", "Ống NaF (Xám)", 45000, 2],
    ["AST", "Đo hoạt độ AST (GOT)", "Sinh hóa", "Ống Serum (Đỏ)", 55000, 3],
    ["ALT", "Đo hoạt độ ALT (GPT)", "Sinh hóa", "Ống Serum (Đỏ)", 55000, 3],
    ["CREA", "Định lượng Creatinin máu", "Sinh hóa", "Ống Serum (Đỏ)", 55000, 3],
    ["LIPID", "Bộ mỡ máu (Cholesterol, Triglycerid, HDL, LDL)", "Sinh hóa", "Ống Serum (Đỏ)", 180000, 4],
    ["TSH", "Định lượng TSH (Tuyến giáp)", "Miễn dịch", "Ống Serum (Đỏ)", 150000, 6],
    ["FT4", "Định lượng FT4 (Tuyến giáp)", "Miễn dịch", "Ống Serum (Đỏ)", 150000, 6],
    ["HBSAG", "HBsAg miễn dịch tự động (Viêm gan B)", "Miễn dịch", "Ống Serum (Đỏ)", 120000, 4],
    ["PCR-HBV", "Định lượng HBV-DNA (Real-time PCR)", "Sinh học phân tử", "Ống EDTA (Tím)", 950000, 24],
    ["URINE", "Tổng phân tích nước tiểu 10 thông số", "Nước tiểu", "Lọ nước tiểu", 60000, 2],
  ] as const;

  const testIds: Record<string, number> = {};
  for (const t of catalogSeed) {
    const id = insertTest.run(...t).lastInsertRowid as number;
    testIds[t[0]] = id;
  }

  // Partner 1 (Phòng khám An Tâm): giảm ~10% một số xét nghiệm
  const insertPrice = db.prepare(
    `INSERT INTO partner_prices (partner_id, test_id, custom_price) VALUES (?, ?, ?)`
  );
  insertPrice.run(partner1Id, testIds["CBC"], 80000);
  insertPrice.run(partner1Id, testIds["LIPID"], 160000);
  insertPrice.run(partner1Id, testIds["PCR-HBV"], 850000);
  insertPrice.run(partner1Id, testIds["TSH"], 135000);

  // Partner 2 (Bệnh viện Khu Vực - gửi số lượng lớn): giá ưu đãi sâu ~20%
  for (const t of catalogSeed) {
    const discounted = Math.round((t[4] * 0.8) / 1000) * 1000;
    insertPrice.run(partner2Id, testIds[t[0]], discounted);
  }

  // Seed 4 sample cases
  const now = new Date();
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600 * 1000).toISOString();

  const insertCase = db.prepare(
    `INSERT INTO cases (case_code, partner_id, patient_name, patient_dob, patient_gender, sample_type, sample_condition, sample_received_at, status, total_price, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertCaseTest = db.prepare(
    `INSERT INTO case_tests (case_id, test_code, test_name, tube_type, unit_price, is_completed, completed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  const insertEvent = db.prepare(
    `INSERT INTO case_events (case_id, event_type, title, description, actor_name, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  const insertNotif = db.prepare(
    `INSERT INTO notifications (user_id, case_id, title, message, is_read, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  );

  // Case 1: SUBMITTED (waiting for Lab receipt)
  const c1 = insertCase.run(
    "TV261130-001",
    partner1Id,
    "Nguyễn Thị Mai Anh",
    "1988",
    "Nữ",
    "Máu toàn phần",
    null,
    null,
    "SUBMITTED",
    240000,
    "Mẫu gửi xe lạnh chuyến 08:00",
    hoursAgo(2),
    hoursAgo(2)
  ).lastInsertRowid as number;
  insertCaseTest.run(c1, "CBC", "Tổng phân tích tế bào máu (Công thức máu)", "Ống EDTA (Tím)", 80000, 0, null);
  insertCaseTest.run(c1, "LIPID", "Bộ mỡ máu (Cholesterol, Triglycerid, HDL, LDL)", "Ống Serum (Đỏ)", 160000, 0, null);
  insertEvent.run(c1, "SUBMITTED", "Đối tác đã gửi chỉ định mẫu", "Tạo hồ sơ gồm 2 xét nghiệm", "BS. Trần Thu Hà", hoursAgo(2));

  // Case 2: ANALYZING (received & in progress)
  const c2 = insertCase.run(
    "TV261130-002",
    partner1Id,
    "Trần Quốc Bảo",
    "1975",
    "Nam",
    "Huyết thanh + EDTA",
    "ACCEPTABLE",
    hoursAgo(5),
    "ANALYZING",
    985000,
    "Ưu tiên trả sớm trong ngày",
    hoursAgo(7),
    hoursAgo(3)
  ).lastInsertRowid as number;
  insertCaseTest.run(c2, "TSH", "Định lượng TSH (Tuyến giáp)", "Ống Serum (Đỏ)", 135000, 1, hoursAgo(3));
  insertCaseTest.run(c2, "PCR-HBV", "Định lượng HBV-DNA (Real-time PCR)", "Ống EDTA (Tím)", 850000, 0, null);
  insertEvent.run(c2, "SUBMITTED", "Đối tác đã gửi chỉ định mẫu", "Tạo hồ sơ gồm 2 xét nghiệm", "BS. Trần Thu Hà", hoursAgo(7));
  insertEvent.run(c2, "RECEIVED", "Lab xác nhận đã nhận mẫu", "Tình trạng mẫu: Đạt chuẩn", "BS. Nguyễn Minh Quân", hoursAgo(5));
  insertEvent.run(c2, "ANALYZING", "Đang chạy phân tích", "Hoàn thành TSH, đang chạy PCR-HBV", "BS. Nguyễn Minh Quân", hoursAgo(3));
  insertNotif.run(
    partner1Id,
    c2,
    "Lab đã nhận mẫu TV261130-002",
    "Mẫu của bệnh nhân Trần Quốc Bảo đã được TV Lab tiếp nhận (Đạt chuẩn) và đang phân tích.",
    0,
    hoursAgo(5)
  );

  // Case 3: COMPLETED
  const c3 = insertCase.run(
    "TV261129-014",
    partner1Id,
    "Phạm Hoàng Nam",
    "1992",
    "Nam",
    "Máu toàn phần",
    "ACCEPTABLE",
    hoursAgo(20),
    "COMPLETED",
    190000,
    null,
    hoursAgo(24),
    hoursAgo(14)
  ).lastInsertRowid as number;
  insertCaseTest.run(c3, "CBC", "Tổng phân tích tế bào máu (Công thức máu)", "Ống EDTA (Tím)", 80000, 1, hoursAgo(16));
  insertCaseTest.run(c3, "AST", "Đo hoạt độ AST (GOT)", "Ống Serum (Đỏ)", 55000, 1, hoursAgo(15));
  insertCaseTest.run(c3, "ALT", "Đo hoạt độ ALT (GPT)", "Ống Serum (Đỏ)", 55000, 1, hoursAgo(15));
  insertEvent.run(c3, "SUBMITTED", "Đối tác đã gửi chỉ định mẫu", "Tạo hồ sơ gồm 3 xét nghiệm", "BS. Trần Thu Hà", hoursAgo(24));
  insertEvent.run(c3, "RECEIVED", "Lab xác nhận đã nhận mẫu", "Tình trạng mẫu: Đạt chuẩn", "BS. Nguyễn Minh Quân", hoursAgo(20));
  insertEvent.run(c3, "COMPLETED", "Đã hoàn thành & trả kết quả", "Tất cả 3 xét nghiệm đã có kết quả", "BS. Nguyễn Minh Quân", hoursAgo(14));
  insertNotif.run(
    partner1Id,
    c3,
    "Đã có kết quả mẫu TV261129-014",
    "Kết quả xét nghiệm của bệnh nhân Phạm Hoàng Nam đã sẵn sàng.",
    0,
    hoursAgo(14)
  );

  // Case 4: Partner 2 (Bệnh viện Khu Vực) - RECEIVED
  const c4 = insertCase.run(
    "TV261130-003",
    partner2Id,
    "Lê Thị Hồng Nhung",
    "1983",
    "Nữ",
    "Huyết thanh",
    "ACCEPTABLE",
    hoursAgo(1),
    "RECEIVED",
    240000,
    "Lô mẫu sáng 30/11",
    hoursAgo(4),
    hoursAgo(1)
  ).lastInsertRowid as number;
  insertCaseTest.run(c4, "TSH", "Định lượng TSH (Tuyến giáp)", "Ống Serum (Đỏ)", 120000, 0, null);
  insertCaseTest.run(c4, "FT4", "Định lượng FT4 (Tuyến giáp)", "Ống Serum (Đỏ)", 120000, 0, null);
  insertEvent.run(c4, "SUBMITTED", "Đối tác đã gửi chỉ định mẫu", "Upload từ file Excel", "KTV. Lê Văn Hùng", hoursAgo(4));
  insertEvent.run(c4, "RECEIVED", "Lab xác nhận đã nhận mẫu", "Tình trạng mẫu: Đạt chuẩn", "BS. Nguyễn Minh Quân", hoursAgo(1));
  insertNotif.run(
    labId,
    c1,
    "Có mẫu mới từ Phòng khám Đa khoa An Tâm",
    "Case TV261130-001 (Nguyễn Thị Mai Anh - 2 xét nghiệm) đang chờ tiếp nhận.",
    0,
    hoursAgo(2)
  );
}

export function getPartnerCatalog(partnerId: number) {
  const db = getDb();
  return db
    .prepare(
      `SELECT tc.id, tc.test_code, tc.test_name, tc.category, tc.tube_type, tc.base_price, tc.turnaround_hours,
              pp.custom_price,
              COALESCE(pp.custom_price, tc.base_price) AS effective_price
       FROM test_catalog tc
       LEFT JOIN partner_prices pp ON pp.test_id = tc.id AND pp.partner_id = ?
       ORDER BY tc.category, tc.test_code`
    )
    .all(partnerId);
}
